# Graph Editor Agent Instructions

This repository contains reusable graph document utilities and React primitives for node graph editors.

## Editor UX authority

- React workbenches and interactive examples apply the current shared `ui` conventions from `moritzbrantner/coding-agent-conventions`, especially `UI-008`, `UI-012`, and `UI-013`.
- `GraphCanvas` and its narrow interaction primitives own generic graph selection, marquee, pan/zoom, node dragging, rewiring, and connection gestures. Consumers may add domain semantics but must not independently reimplement the same physical interaction.
- Keep the graph workspace dominant. Property panels and command surfaces are contextual complements to direct canvas work, not replacements for selecting and manipulating graph objects.
- Fix generic interaction defects in the owning graph primitive and protect browser-dependent hit geometry, selection bounds, pointer capture, and viewport behavior with focused browser evidence.

## Architecture

- `src/core` owns documents, `src/operations` semantic edits, `src/runtime` history and selection. None of them imports React; `src/react` builds on them.
- `src/react/graph-canvas`: `interaction-controller.ts` is the one owner of fast interaction state (viewport, selection, drags, pins). Components subscribe to its domains, so a pointer move does not rerender `GraphCanvas`. `hooks/` holds one hook per concern and `GraphCanvas.tsx` wires them to the markup. Rules without React state stay in the plain modules beside them.
- `useGraphCanvasNodeScene` and `useGraphCanvasEdgeScene` are the only sources of drawn geometry. Hit tests, previews, menus and fitting read it from there; a second computation drifts from what is on screen.
- `src/react/workbench`: `runtime-state.ts` is the only place that commits a change. Actions start from `readLatest()` instead of rendered values, so that several in one event compose.
- The canvas counts its document scans and render plans (`work-counters.ts`), and the baselines in `src/index-tests/__baselines__` fail when a change adds one. Fix the extra scan, not the baseline.

## Domain vocabulary

Use `README.md`'s graph vocabulary for persistent entities versus transient connections, selections and viewport state. Read only the relevant architecture/tests for the affected behavior.

## Conventions

- `conventions.json` selects the applicable modules; read the current rules in `coding-agent-conventions` (`coding-tooling conventions resolve` lists them; no copy is kept here).
- Repair the repository or add a narrow exception below when current policy exposes an incompatibility.

## Repository-local convention exceptions

Each exception is deliberate and narrow; remove it once the repository conforms.

- `TS-003`, `TS-007`, `TS-008` and the other oxlint/oxfmt companion fragments (`TS-005`, `TS-006`, `REACT-004`, `VITEST-002`) are not yet composed into the repository-owned `.oxlintrc.json` or oxfmt configuration. `bun run lint` and `bun run format:check` enforce only the repository configuration. Adopting the fragments is one mechanical whole-repository change (curly braces, nested ternaries, import sorting across most source files) and belongs in its own PR, not mixed into feature work.
- `VITEST-001`: unit and integration tests keep the plain `*.test.ts(x)` suffix and share the single `bun run test` Vitest script. Browser tests are already separated as `*.e2e.spec.ts` (`bun run test:e2e`, Playwright) and benchmarks as `*.bench.ts` (`bun run bench`).
- `REPO-021`: besides the canonical `validate.yml` and `pages.yml` callers, `performance.yml` and `source-validation.yml` remain separate files. Both are `workflow_call` lanes that `validate.yml` invokes, kept as files so the performance and editor-core source lanes can also be dispatched manually.
- Package distribution: consumers pin an exact commit of the `dist/graph-editor` branch (`github:moritzbrantner/graph-editor#<dist commit>`), and the npm registry still serves the last release (`0.2.0`). The `Package distribution` workflow (`.github/workflows/package-dist.yml`, `scripts/publish-git-dist.ts`) publishes the packed package there as a fast-forward commit after every push to `main`, with an install-inert manifest (no lifecycle scripts, no devDependencies), after proving it installs without scripts and every export resolves and imports; pull requests only dry-run (`bun run dist:git` locally). Never push to `dist/*` by hand. The git-dist scripts are copied unchanged from `moritzbrantner/ui`; only `git-dist.config.json` differs. `@moenarch/editor-core` and `@moritzbrantner/ui` are themselves dist pins with Renovate digest updates disabled (moritzbrantner/workflow-editor#291); bump them by hand to `gh api repos/moritzbrantner/<repo>/branches/dist/<package> --jq .commit.sha`. Per `DEP-002`, version bumps, release notes headings and registry publication stay in a dedicated release change; `bun run check:package` keeps package metadata, export map, build entries, smoke coverage and the `RELEASE_NOTES.md` version consistent in the meantime.

## Public delivery

- The GitHub Pages playground is built by `bun run verify:pages` in `validate.yml`'s `pages-artifact` job on every pull request and `main` push. `pages.yml` runs only after `Validate` succeeds on `main`, reuses that exact source-bound artifact through the shared `build-artifact.yml`/`deploy-pages.yml` workflows, and deploys it without rebuilding. Keep the `pages-artifact` inputs identical in both files.
- Package export and metadata changes update `package.json` `exports`, the tsup entry list in `scripts.build`, and `scripts/smoke-package-exports.ts` together.

## Design for reuse from the start

Build reusable solutions by default, even when the request names only one example. Before implementing, identify the underlying problem and a materially different next use case. Design the first implementation so both use the same entry point, core logic and validation. Reuse existing tools and contracts. Keep case-specific choices in data, configuration or small, replaceable strategies. Adding a related case should not require copying the workflow or rebuilding its foundations.

Exercise the shared path on both cases where feasible, document how to extend it and state any unverified limits. Avoid speculative frameworks. Only deliver a one-off, proof of concept or minimal prototype when the owner explicitly requests that scope.
