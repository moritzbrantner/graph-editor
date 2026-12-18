import assert from "node:assert/strict";
import test from "node:test";

import { exportTargets, matchTarget, missingExportTargets } from "./git-dist-common.js";
import {
  distBranch,
  distManifest,
  gitDependencySpecifier,
  publicationOrder,
  rewriteInternalDependencies,
} from "./publish-git-dist.js";
import { exportSpecifiers } from "./verify-git-dist-install.js";

const repository = "moritzbrantner/example";
const core = { name: "@moritzbrantner/core", version: "0.1.0" };
const web = {
  name: "@moritzbrantner/web",
  version: "0.1.0",
  dependencies: { "@moritzbrantner/core": "0.1.0", clsx: "^2.1.1" },
  peerDependencies: { react: "^19.0.0" },
};
const coreCommit = "1".repeat(40);
const internal = new Set([core.name, web.name]);

const packed = {
  name: "@moritzbrantner/ui",
  version: "1.1.0",
  type: "module",
  sideEffects: ["*.css"],
  main: "./dist/index.js",
  types: "./dist/index.d.ts",
  exports: {
    ".": { types: "./dist/index.d.ts", import: "./dist/index.js" },
    "./components/stable/*": {
      types: "./dist/components/stable/*.d.ts",
      import: "./dist/components/stable/*.js",
    },
    "./styles.css": "./styles.css",
  },
  scripts: { build: "tsup", prepare: "bun ./scripts/prepare-git-install.ts", prepack: "build" },
  dependencies: { clsx: "^2.1.1" },
  devDependencies: { tsup: "8.5.1" },
  peerDependencies: { react: "^19.0.0" },
};
const packedFiles = [
  "package.json",
  "dist/index.js",
  "dist/index.d.ts",
  "dist/components/stable/button.js",
  "dist/components/stable/button.d.ts",
  "dist/components/stable/dialog.js",
  "dist/components/stable/dialog.d.ts",
  "styles.css",
];

await test("ships an install-inert manifest that keeps the package contract", () => {
  const manifest = distManifest(packed);
  assert.equal("scripts" in manifest, false);
  assert.equal("devDependencies" in manifest, false);
  for (const field of [
    "exports",
    "types",
    "main",
    "sideEffects",
    "dependencies",
    "peerDependencies",
  ] as const) {
    assert.deepEqual(manifest[field], packed[field], `${field} is kept`);
  }
  assert.equal(packed.scripts.prepare, "bun ./scripts/prepare-git-install.ts", "input unchanged");
});

await test("publishes every internal dependency before its dependents", () => {
  assert.deepEqual(
    publicationOrder([web, core]).map((manifest) => manifest.name),
    [core.name, web.name],
  );
  const cyclicCore = { ...core, dependencies: { [web.name]: "0.1.0" } };
  assert.throws(() => publicationOrder([cyclicCore, web]), /cycle/u);
});

await test("pins internal dependencies to exact distribution commits only", () => {
  const rewritten = rewriteInternalDependencies(
    web,
    internal,
    new Map([[core.name, coreCommit]]),
    repository,
  );
  assert.deepEqual(rewritten.dependencies, {
    "@moritzbrantner/core": `github:${repository}#${coreCommit}`,
    clsx: "^2.1.1",
  });
  assert.deepEqual(rewritten.peerDependencies, { react: "^19.0.0" });
  assert.equal(web.dependencies["@moritzbrantner/core"], "0.1.0", "input unchanged");
  assert.throws(
    () => rewriteInternalDependencies(web, internal, new Map(), repository),
    /no distribution commit/u,
  );
});

await test("accepts only exact commits and derives one branch per package", () => {
  assert.throws(() => gitDependencySpecifier("main", repository), /exact commit/u);
  assert.equal(distBranch("@moritzbrantner/ui"), "dist/ui");
  assert.equal(distBranch("editor-core"), "dist/editor-core");
});

await test("checks every export target, pattern targets included, against the packed files", () => {
  assert.deepEqual(missingExportTargets(packed, packedFiles), []);
  assert.deepEqual(
    missingExportTargets(
      packed,
      packedFiles.filter((file) => !file.startsWith("dist/components/")),
    ),
    [
      "./components/stable/* (types) -> ./dist/components/stable/*.d.ts",
      "./components/stable/* (import) -> ./dist/components/stable/*.js",
    ],
  );
  assert.deepEqual(
    matchTarget("./dist/components/stable/*.js", packedFiles).map(({ capture }) => capture),
    ["button", "dialog"],
  );
  assert.deepEqual(exportTargets({ name: "plain", version: "1.0.0", exports: "./index.js" }), [
    { subpath: ".", condition: "default", target: "./index.js" },
  ]);
});

await test("expands export subpaths into the specifiers a consumer imports", () => {
  assert.deepEqual(exportSpecifiers(packed, packedFiles, new Set(["./styles.css"])), [
    { specifier: "@moritzbrantner/ui", load: true },
    { specifier: "@moritzbrantner/ui/components/stable/button", load: true },
    { specifier: "@moritzbrantner/ui/components/stable/dialog", load: true },
    { specifier: "@moritzbrantner/ui/styles.css", load: false },
  ]);
});
