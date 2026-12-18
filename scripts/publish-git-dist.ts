// Publishes the verified tarballs from scripts/pack-packages.ts as installable Git
// distribution commits, one branch per package (`dist/<package>`).
//
// A Git dependency on a source commit has to build during the consumer's install (a
// `prepare` script, devDependencies, a trusted lifecycle script), and a transitive Git
// dependency cannot do that reliably. Each distribution commit instead holds exactly the
// packed package contents at its root with an install-inert manifest: no lifecycle scripts
// and no devDependencies. Internal dependencies (other packages of the same run) are
// rewritten to the exact distribution commits produced in that run, so a consumer pins one
// commit and gets a fully pinned graph.
//
// Distribution branches only fast-forward: every new commit has the previous tip as its
// parent, and an unchanged package keeps its previous commit, so commits that consumers
// have pinned stay reachable. Before anything is pushed, every distribution commit must
// install into a scratch consumer without running scripts and every export must resolve
// (scripts/verify-git-dist-install.ts).
//
// Writes target/npm/git-dist.json: source commit -> distribution commit per package.
//
// Usage: bun scripts/publish-git-dist.ts [--push] [--remote origin]
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

import {
  type GitDistEntry,
  type GitDistReport,
  type PackageManifest,
  type PackedArtifact,
  git,
  gitDistReportPath,
  loadGitDistConfig,
  packDirectory,
  packManifestPath,
  repositoryRoot,
  run,
} from "./git-dist-common.js";
import { verifyGitDistInstall } from "./verify-git-dist-install.js";

const DEPENDENCY_FIELDS = ["dependencies", "optionalDependencies", "peerDependencies"] as const;
// Manifest fields that only matter when developing or building the package from source.
const SOURCE_ONLY_FIELDS = ["scripts", "devDependencies"] as const;
const BOT_IDENTITY = {
  GIT_AUTHOR_NAME: "github-actions[bot]",
  GIT_AUTHOR_EMAIL: "41898282+github-actions[bot]@users.noreply.github.com",
  GIT_COMMITTER_NAME: "github-actions[bot]",
  GIT_COMMITTER_EMAIL: "41898282+github-actions[bot]@users.noreply.github.com",
};

export function distBranch(packageName: string) {
  return `dist/${packageName.replace(/^@[^/]+\//u, "")}`;
}

export function gitDependencySpecifier(commit: string, repository: string) {
  if (!/^[0-9a-f]{40}$/u.test(commit)) {
    throw new Error(`Distribution dependency must be an exact commit, got ${commit}`);
  }
  return `github:${repository}#${commit}`;
}

// The manifest a distribution commit ships: the packed manifest without lifecycle scripts
// (installing must never build or run code) and without devDependencies (a Git install
// would otherwise resolve them). exports, types, sideEffects, dependencies and
// peerDependencies stay as packed.
export function distManifest<T extends object>(manifest: T): T {
  const stripped = structuredClone(manifest) as Record<string, unknown>;
  for (const field of SOURCE_ONLY_FIELDS) {
    delete stripped[field];
  }
  return stripped as T;
}

// Orders packages so that every internal dependency is published before its dependents.
export function publicationOrder<T extends PackageManifest>(manifests: T[]) {
  const byName = new Map(manifests.map((manifest) => [manifest.name, manifest]));
  const ordered: T[] = [];
  const state = new Map<string, "visiting" | "done">();

  const visit = (name: string, path: string[]) => {
    if (state.get(name) === "done") {
      return;
    }
    if (state.get(name) === "visiting") {
      throw new Error(`Internal package dependency cycle: ${[...path, name].join(" -> ")}`);
    }
    const manifest = byName.get(name);
    if (!manifest) {
      throw new Error(`Unknown internal package: ${name}`);
    }
    state.set(name, "visiting");
    for (const dependency of internalDependencies(manifest, byName).sort()) {
      visit(dependency, [...path, name]);
    }
    state.set(name, "done");
    ordered.push(manifest);
  };

  for (const name of [...byName.keys()].sort()) {
    visit(name, []);
  }
  return ordered;
}

// Returns a copy of the manifest whose internal dependencies point at distribution commits.
export function rewriteInternalDependencies<T extends PackageManifest>(
  manifest: T,
  internalNames: ReadonlySet<string>,
  commits: ReadonlyMap<string, string>,
  repository: string,
) {
  const rewritten = structuredClone(manifest);
  for (const field of DEPENDENCY_FIELDS) {
    const dependencies = rewritten[field];
    for (const name of Object.keys(dependencies ?? {})) {
      if (!internalNames.has(name) || !dependencies) {
        continue;
      }
      const commit = commits.get(name);
      if (!commit) {
        throw new Error(
          `${manifest.name} depends on ${name}, which has no distribution commit yet`,
        );
      }
      dependencies[name] = gitDependencySpecifier(commit, repository);
    }
  }
  return rewritten;
}

function internalDependencies(
  manifest: PackageManifest,
  byName: ReadonlyMap<string, PackageManifest>,
) {
  const names = new Set<string>();
  for (const field of DEPENDENCY_FIELDS) {
    for (const name of Object.keys(manifest[field] ?? {})) {
      if (byName.has(name)) {
        names.add(name);
      }
    }
  }
  return [...names];
}

function main(argv: string[]) {
  const push = argv.includes("--push");
  const remoteIndex = argv.indexOf("--remote");
  const remote = remoteIndex === -1 ? "origin" : argv[remoteIndex + 1];
  if (!remote) {
    throw new Error("--remote requires a value.");
  }
  const { repository } = loadGitDistConfig();
  const packManifest: { artifacts: PackedArtifact[] } = JSON.parse(
    readFileSync(packManifestPath, "utf8"),
  );
  const gitDir = git(repositoryRoot, ["rev-parse", "--absolute-git-dir"]);
  const sourceCommit = git(repositoryRoot, ["rev-parse", "HEAD"]);
  const scratch = mkdtempSync(join(tmpdir(), "git-dist-"));

  try {
    const packages = packManifest.artifacts.map((artifact) => {
      const directory = resolve(scratch, artifact.name.replace(/[@/]/gu, "_"));
      mkdirSync(directory, { recursive: true });
      run("tar", ["-xzf", resolve(packDirectory, artifact.file), "-C", directory], repositoryRoot);
      const packageRoot = resolve(directory, "package");
      const manifest: PackageManifest = JSON.parse(
        readFileSync(resolve(packageRoot, "package.json"), "utf8"),
      );
      return { manifest, packageRoot };
    });
    const byName = new Map(packages.map((entry) => [entry.manifest.name, entry]));
    const internalNames = new Set(byName.keys());

    const commits = new Map<string, string>();
    const entries: GitDistEntry[] = [];
    for (const manifest of publicationOrder(packages.map((entry) => entry.manifest))) {
      const entry = byName.get(manifest.name);
      if (!entry) {
        throw new Error(`Missing packed package: ${manifest.name}`);
      }
      const published = distManifest(
        rewriteInternalDependencies(manifest, internalNames, commits, repository),
      );
      writeFileSync(
        resolve(entry.packageRoot, "package.json"),
        `${JSON.stringify(published, null, 2)}\n`,
      );

      const branch = distBranch(manifest.name);
      const parent = fetchBranchTip(remote, branch);
      const index = resolve(scratch, `${branch.replace(/\//gu, "_")}.index`);
      const env = { GIT_DIR: gitDir, GIT_INDEX_FILE: index, GIT_WORK_TREE: entry.packageRoot };
      git(entry.packageRoot, ["add", "--all", "--force", "."], env);
      const tree = git(entry.packageRoot, ["write-tree"], env);

      let commit = parent;
      const changed = !parent || git(repositoryRoot, ["rev-parse", `${parent}^{tree}`]) !== tree;
      if (changed) {
        const message = [
          `Publish ${manifest.name} ${manifest.version} from ${sourceCommit}`,
          "",
          `Source: https://github.com/${repository}/commit/${sourceCommit}`,
        ].join("\n");
        commit = git(
          repositoryRoot,
          ["commit-tree", tree, ...(parent ? ["-p", parent] : []), "-m", message],
          BOT_IDENTITY,
        );
      }
      if (!commit) {
        throw new Error(`No distribution commit for ${manifest.name}`);
      }
      commits.set(manifest.name, commit);
      entries.push({
        name: manifest.name,
        version: manifest.version,
        branch,
        commit,
        parent,
        changed,
        pushed: false,
        dependency: gitDependencySpecifier(commit, repository),
      });
    }

    const report: GitDistReport = {
      schemaVersion: 1,
      repository,
      source: sourceCommit,
      packages: entries,
    };
    writeReport(report);
    verifyGitDistInstall(report);

    if (push) {
      for (const entry of entries.filter(({ changed }) => changed)) {
        // A plain push only fast-forwards; it fails if the branch moved since it was fetched.
        git(repositoryRoot, ["push", remote, `${entry.commit}:refs/heads/${entry.branch}`]);
        entry.pushed = true;
        writeReport(report);
      }
    }

    for (const entry of entries) {
      let state = "unchanged";
      if (entry.changed) {
        state = entry.pushed ? "published" : "prepared";
      }
      console.log(`${state.padEnd(10)} ${entry.name} -> ${entry.dependency}`);
    }
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}

function writeReport(report: GitDistReport) {
  writeFileSync(gitDistReportPath, `${JSON.stringify(report, null, 2)}\n`);
}

function fetchBranchTip(remote: string, branch: string) {
  const listing = git(repositoryRoot, ["ls-remote", "--heads", remote, `refs/heads/${branch}`]);
  if (!listing) {
    return null;
  }
  const [tip] = listing.split(/\s+/u);
  if (!tip) {
    throw new Error(`Missing remote tip for ${branch}`);
  }
  git(repositoryRoot, ["fetch", "--no-tags", "--quiet", remote, `refs/heads/${branch}`]);
  if (git(repositoryRoot, ["rev-parse", "FETCH_HEAD"]) !== tip) {
    throw new Error(`${branch} moved while it was being fetched`);
  }
  return tip;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2));
}
