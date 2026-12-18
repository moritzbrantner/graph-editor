// Packs every package root listed in `git-dist.config.json` with `bun pm pack` (lifecycle
// scripts off; build first) into target/npm and verifies each tarball: it holds a
// package.json, and every `main`/`types`/`exports` target (pattern targets included) has a
// file in it. Writes target/npm/manifest.json, the input of scripts/publish-git-dist.ts.
//
// Usage: bun scripts/pack-packages.ts
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { basename, resolve } from "node:path";

import {
  type PackageManifest,
  type PackedArtifact,
  loadGitDistConfig,
  missingExportTargets,
  packDirectory,
  packManifestPath,
  repositoryRoot,
  run,
} from "./git-dist-common.js";

const config = loadGitDistConfig();
rmSync(packDirectory, { recursive: true, force: true });
mkdirSync(packDirectory, { recursive: true });

const artifacts: PackedArtifact[] = [];
for (const packagePath of config.packages) {
  const packageRoot = resolve(repositoryRoot, packagePath);
  const source: PackageManifest = JSON.parse(
    readFileSync(resolve(packageRoot, "package.json"), "utf8"),
  );
  const output = run(
    "bun",
    ["pm", "pack", "--quiet", "--ignore-scripts", "--destination", packDirectory],
    packageRoot,
  );
  const filename = basename(output.trim().split("\n").at(-1) ?? "");
  if (!filename.endsWith(".tgz")) {
    throw new Error(`No tarball filename for ${source.name}:\n${output}`);
  }
  const tarball = resolve(packDirectory, filename);
  const files = run("tar", ["-tzf", tarball], repositoryRoot)
    .split("\n")
    .filter((path) => path && !path.endsWith("/"))
    .map((path) => path.replace(/^package\//u, ""))
    .sort((left, right) => left.localeCompare(right, "en"));

  if (!files.includes("package.json")) {
    throw new Error(`${source.name} package is missing package.json.`);
  }
  const packed: PackageManifest = JSON.parse(
    run("tar", ["-xzOf", tarball, "package/package.json"], repositoryRoot),
  );
  const missing = missingExportTargets(packed, files);
  if (missing.length > 0) {
    throw new Error(
      `${packed.name} package is missing export targets (build first):\n- ${missing.join("\n- ")}`,
    );
  }

  artifacts.push({
    name: packed.name,
    version: packed.version,
    file: filename,
    bytes: statSync(tarball).size,
    sha256: createHash("sha256").update(readFileSync(tarball)).digest("hex"),
    files,
  });
}

artifacts.sort((left, right) => left.name.localeCompare(right.name, "en"));
writeFileSync(packManifestPath, `${JSON.stringify({ schemaVersion: 1, artifacts }, null, 2)}\n`);
console.log(`Packed and verified ${artifacts.length} package(s) in ${packDirectory}`);
