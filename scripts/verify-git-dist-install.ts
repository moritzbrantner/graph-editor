// Proves that distribution commits install like a consumer's pinned Git dependency would,
// without building anything: the commits from target/npm/git-dist.json (local objects; they
// need not be pushed) go into a scratch bare repository, a scratch consumer depends on each
// one as `git+file://<bare>#<commit>` and installs with lifecycle scripts disabled and no
// `trustedDependencies`. Then, for every installed package:
//
// - the manifest carries no lifecycle scripts and no devDependencies,
// - every main/types/exports target has a file (pattern targets match at least one), and
// - every export subpath, pattern subpaths expanded against the installed files, resolves
//   through Node's resolver to an existing file; JavaScript entries are also imported, which
//   proves their runtime dependencies were installed. CSS and other assets resolve only.
//
// Limit: internal dependencies between packages of one run point at GitHub commits, so in a
// multi-package repository a dependent can only be verified once its dependencies are pushed.
//
// Usage: bun scripts/verify-git-dist-install.ts   (after scripts/publish-git-dist.ts)
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative, resolve } from "node:path";
import { pathToFileURL } from "node:url";

import {
  type GitDistReport,
  type PackageManifest,
  exportTargets,
  git,
  gitDistReportPath,
  loadGitDistConfig,
  matchTarget,
  repositoryRoot,
  run,
} from "./git-dist-common.js";

const LIFECYCLE_SCRIPTS = [
  "preinstall",
  "install",
  "postinstall",
  "prepublish",
  "preprepare",
  "prepare",
  "postprepare",
  "prepack",
  "postpack",
];

type ResolveCheck = { specifier: string; load: boolean };

// The export specifiers a consumer can import, pattern subpaths expanded against the files.
export function exportSpecifiers(
  manifest: PackageManifest,
  files: string[],
  skipImport: ReadonlySet<string> = new Set(),
): ResolveCheck[] {
  const bySubpath = new Map<string, string>();
  for (const { subpath, condition, target } of exportTargets(manifest)) {
    if (condition !== "types" && !bySubpath.has(subpath)) {
      bySubpath.set(subpath, target);
    }
  }
  const checks = new Map<string, ResolveCheck>();
  for (const [subpath, target] of bySubpath) {
    const subpaths = subpath.includes("*")
      ? matchTarget(target, files).map(({ capture }) => subpath.replace("*", capture))
      : [subpath];
    for (const expanded of subpaths) {
      const specifier = expanded === "." ? manifest.name : `${manifest.name}${expanded.slice(1)}`;
      checks.set(specifier, { specifier, load: !skipImport.has(expanded) });
    }
  }
  return [...checks.values()];
}

// Runs inside the consumer with Node, so resolution follows Node's `exports` semantics.
const RESOLVER = `
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
const checks = JSON.parse(readFileSync(process.argv[2], "utf8"));
const failures = [];
let imported = 0;
for (const { specifier, load } of checks) {
  try {
    const url = import.meta.resolve(specifier);
    if (!existsSync(fileURLToPath(url))) throw new Error("resolves to missing " + url);
    if (load && /\\.(?:m|c)?js$/u.test(url)) { await import(specifier); imported += 1; }
  } catch (error) {
    failures.push(specifier + ": " + String(error?.message ?? error).split("\\n")[0]);
  }
}
console.log(JSON.stringify({ resolved: checks.length - failures.length, imported, failures }));
`;

export function verifyGitDistInstall(report: GitDistReport) {
  const skipImport = new Set(loadGitDistConfig().skipImport);
  const scratch = mkdtempSync(join(tmpdir(), "git-dist-install-"));
  try {
    const bare = resolve(scratch, "dist.git");
    git(scratch, ["init", "--quiet", "--bare", bare]);
    for (const entry of report.packages) {
      git(repositoryRoot, ["push", "--quiet", bare, `${entry.commit}:refs/heads/${entry.branch}`]);
    }

    const consumer = resolve(scratch, "consumer");
    run("mkdir", ["-p", consumer], scratch);
    const dependencies = Object.fromEntries(
      report.packages.map((entry) => [
        entry.name,
        `git+${pathToFileURL(bare).href}#${entry.commit}`,
      ]),
    );
    writeFileSync(
      resolve(consumer, "package.json"),
      `${JSON.stringify({ name: "git-dist-consumer", private: true, type: "module", dependencies }, null, 2)}\n`,
    );
    run("bun", ["install", "--ignore-scripts"], consumer);

    const problems: string[] = [];
    const checks: ResolveCheck[] = [];
    for (const entry of report.packages) {
      const installed = resolve(consumer, "node_modules", entry.name);
      const manifest: PackageManifest = JSON.parse(
        readFileSync(resolve(installed, "package.json"), "utf8"),
      );
      for (const script of LIFECYCLE_SCRIPTS) {
        if (manifest.scripts?.[script]) {
          problems.push(`${entry.name} ships lifecycle script "${script}"`);
        }
      }
      if (manifest.devDependencies) {
        problems.push(`${entry.name} ships devDependencies`);
      }
      const files = listFiles(installed);
      for (const { subpath, condition, target } of exportTargets(manifest)) {
        if (matchTarget(target, files).length === 0) {
          problems.push(`${entry.name}: ${subpath} (${condition}) -> ${target} has no file`);
        }
      }
      checks.push(...exportSpecifiers(manifest, files, skipImport));
    }

    writeFileSync(resolve(consumer, "resolve-exports.mjs"), RESOLVER);
    writeFileSync(resolve(consumer, "checks.json"), JSON.stringify(checks));
    const result: { resolved: number; imported: number; failures: string[] } = JSON.parse(
      run("node", ["resolve-exports.mjs", "checks.json"], consumer).trim().split("\n").at(-1) ??
        "{}",
    );
    problems.push(...result.failures);
    if (problems.length > 0) {
      throw new Error(`Distribution install verification failed:\n- ${problems.join("\n- ")}`);
    }
    console.log(
      `Distribution commits install without scripts: ${result.resolved} export specifiers resolve, ${result.imported} JavaScript entries import`,
    );
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}

function listFiles(root: string) {
  const files: string[] = [];
  const walk = (directory: string) => {
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
      const path = resolve(directory, entry.name);
      if (entry.isDirectory()) {
        if (entry.name !== "node_modules") {
          walk(path);
        }
      } else {
        files.push(relative(root, path).split("\\").join("/"));
      }
    }
  };
  walk(root);
  return files;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (!existsSync(gitDistReportPath)) {
    throw new Error(`${gitDistReportPath} is missing; run \`bun run dist:git\` first.`);
  }
  verifyGitDistInstall(JSON.parse(readFileSync(gitDistReportPath, "utf8")));
}
