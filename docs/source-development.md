# Source development

Graph Editor pins `editor-core` in `package.json` to a commit of its built distribution branch. Coordinated editor-family development should use sibling source checkouts instead of waiting for a new distribution commit.

By default, source mode expects this layout:

```text
workspace/
  editor-core/
  graph-editor/
```

Use `EDITOR_CORE_SOURCE=/absolute/path/to/editor-core` when the repositories are elsewhere.

## Commands

```sh
bun run source:prepare
bun run source:status
bun run source:smoke
bun run verify:source
```

`source:prepare` installs the frozen dependency sets, recursively prepares upstream source dependencies when supported, builds the sibling checkout, and materializes that build into `node_modules/@moenarch/editor-core` under the package identity this consumer expects. It records the sibling Git revision under `node_modules/.editor-source-deps/` so the active source can be inspected without changing committed package metadata or the lockfile.

`source:smoke` proves the materialized package is active and importable. `verify:source` goes further and runs Graph Editor against that exact source build; it intentionally fails when Graph Editor still depends on an API that has changed on the selected editor-core revision. That compatibility work belongs in a coordinated migration, not in the source-mode plumbing itself.

To switch back to the commit-pinned dependencies:

```sh
bun run source:restore
bun run verify
```

`verify` is intentionally release-oriented and restores the frozen commit-pinned install first. Source mode must fail when the expected checkout is absent or is not an editor-core package; it must not silently claim source verification while testing the commit-pinned package.

## Test settings

The unit and browser tests read these optional environment variables. A value that is not a whole number in range stops the run with an error.

| Variable                          | Default | Effect                                                                                                                                                          |
| --------------------------------- | ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GRAPH_EDITOR_PLAYWRIGHT_PORT`    | `4174`  | Port of the workbench server that `bun run test:e2e` starts. The run fails if the port is taken, so two checkouts tested at the same time need different ports. |
| `GRAPH_EDITOR_PLAYWRIGHT_WORKERS` | `1`     | Playwright workers.                                                                                                                                             |
| `GRAPH_EDITOR_TEST_WORKERS`       | `1`     | Vitest workers, and Playwright workers when the variable above is unset.                                                                                        |
| `GRAPH_EDITOR_WORKERS`            | `1`     | Fallback for both.                                                                                                                                              |
