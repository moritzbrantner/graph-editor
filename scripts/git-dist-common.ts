// Shared pieces of the Git distribution pipeline (pack -> publish -> verify).
//
// The scripts are repository-agnostic: everything repository-specific lives in
// `git-dist.config.json` at the repository root, so sibling packages copy the scripts
// unchanged and only differ in that file:
//
//   repository  GitHub `owner/name` the distribution branches live in.
//   packages    Package roots, relative to the repository root, to pack and publish.
//   skipImport  Export subpaths the install smoke check resolves but does not import
//               (for example browser-only modules that fail to evaluate in Node).
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const repositoryRoot = fileURLToPath(new URL("../", import.meta.url));
export const packDirectory = resolve(repositoryRoot, "target/npm");
export const packManifestPath = resolve(packDirectory, "manifest.json");
export const gitDistReportPath = resolve(packDirectory, "git-dist.json");

export type GitDistConfig = {
  repository: string;
  packages: string[];
  skipImport: string[];
};

export type PackageManifest = {
  name: string;
  version: string;
  main?: string;
  types?: string;
  exports?: unknown;
  scripts?: Record<string, string>;
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
  optionalDependencies?: Record<string, string>;
  peerDependencies?: Record<string, string>;
};

export type PackedArtifact = {
  name: string;
  version: string;
  file: string;
  bytes: number;
  sha256: string;
  files: string[];
};

export type GitDistEntry = {
  name: string;
  version: string;
  branch: string;
  commit: string;
  parent: string | null;
  changed: boolean;
  pushed: boolean;
  dependency: string;
};

export type GitDistReport = {
  schemaVersion: 1;
  repository: string;
  source: string;
  packages: GitDistEntry[];
};

export function loadGitDistConfig(root = repositoryRoot): GitDistConfig {
  const raw = JSON.parse(readFileSync(resolve(root, "git-dist.config.json"), "utf8"));
  if (typeof raw.repository !== "string" || !/^[\w.-]+\/[\w.-]+$/u.test(raw.repository)) {
    throw new Error("git-dist.config.json: repository must be a GitHub owner/name.");
  }
  if (!Array.isArray(raw.packages) || raw.packages.length === 0) {
    throw new Error("git-dist.config.json: packages must list at least one package root.");
  }
  return {
    repository: raw.repository,
    packages: raw.packages.map(String),
    skipImport: Array.isArray(raw.skipImport) ? raw.skipImport.map(String) : [],
  };
}

export type ExportTarget = { subpath: string; condition: string; target: string };

// Flattens `main`, `types` and the `exports` map into (subpath, condition, target) triples.
export function exportTargets(manifest: PackageManifest): ExportTarget[] {
  const targets: ExportTarget[] = [];
  if (manifest.main) {
    targets.push({ subpath: ".", condition: "main", target: manifest.main });
  }
  if (manifest.types) {
    targets.push({ subpath: ".", condition: "types", target: manifest.types });
  }
  const { exports } = manifest;
  if (exports === undefined || exports === null) {
    return targets;
  }
  const isSubpathMap =
    typeof exports === "object" &&
    !Array.isArray(exports) &&
    Object.keys(exports).every((key) => key.startsWith("."));
  const entries: [string, unknown][] = isSubpathMap
    ? Object.entries(exports as Record<string, unknown>)
    : [[".", exports]];
  for (const [subpath, value] of entries) {
    collectConditions(subpath, "default", value, targets);
  }
  return targets;
}

function collectConditions(
  subpath: string,
  condition: string,
  value: unknown,
  targets: ExportTarget[],
) {
  if (typeof value === "string") {
    targets.push({ subpath, condition, target: value });
  } else if (Array.isArray(value)) {
    for (const nested of value) {
      collectConditions(subpath, condition, nested, targets);
    }
  } else if (value && typeof value === "object") {
    for (const [nestedCondition, nested] of Object.entries(value)) {
      collectConditions(subpath, nestedCondition, nested, targets);
    }
  }
}

// Expands one export target against the package's file list. A pattern target (`*`) matches
// every file with its prefix and suffix, like Node's resolver; a plain target matches itself.
export function matchTarget(target: string, files: Iterable<string>) {
  const normalized = target.replace(/^\.\//u, "");
  const star = normalized.indexOf("*");
  const matches: { file: string; capture: string }[] = [];
  for (const file of files) {
    if (star === -1) {
      if (file === normalized) {
        matches.push({ file, capture: "" });
      }
      continue;
    }
    const prefix = normalized.slice(0, star);
    const suffix = normalized.slice(star + 1);
    if (
      file.length >= prefix.length + suffix.length &&
      file.startsWith(prefix) &&
      file.endsWith(suffix)
    ) {
      matches.push({ file, capture: file.slice(prefix.length, file.length - suffix.length) });
    }
  }
  return matches;
}

// Export targets that have no file in the packed package.
export function missingExportTargets(manifest: PackageManifest, files: Iterable<string>) {
  const fileList = [...files];
  return exportTargets(manifest)
    .filter(({ target }) => matchTarget(target, fileList).length === 0)
    .map(({ subpath, condition, target }) => `${subpath} (${condition}) -> ${target}`);
}

export function git(cwd: string, args: string[], env: NodeJS.ProcessEnv = {}) {
  return run("git", args, cwd, env).trim();
}

export function run(command: string, args: string[], cwd: string, env: NodeJS.ProcessEnv = {}) {
  const result = spawnSync(command, args, {
    cwd,
    timeout: 300_000,
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
    env: { ...process.env, ...env },
  });
  if (result.error) {
    throw result.error;
  }
  if (result.status !== 0) {
    throw new Error(`${command} ${args.join(" ")} failed:\n${result.stdout}\n${result.stderr}`);
  }
  return result.stdout;
}
