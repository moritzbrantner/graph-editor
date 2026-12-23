# Installing and publishing from git

Consumers pin an exact commit of the `dist/graph-editor` branch, which holds the built package:

```sh
bun add "@moritzbrantner/graph-editor@github:moritzbrantner/graph-editor#<dist commit>"
```

A distribution commit installs without building anything: it carries the packed `dist/` output
and an install-inert manifest (no lifecycle scripts, no devDependencies), so no
`trustedDependencies` entry is needed. Its own dependencies are distribution pins too
(`@moenarch/editor-core` on `dist/editor-core`, `@moritzbrantner/ui` on `dist/ui`), so one pin
gets a fully built, fully pinned graph. Provide the `react` and `react-dom` peers.

## Updating a pin

Disable Renovate digest updates for dist-pinned packages; a digest update would follow the
unbuilt default branch instead of the dist branch:

```json
{
  "packageRules": [
    {
      "matchPackageNames": ["@moritzbrantner/graph-editor"],
      "matchUpdateTypes": ["digest"],
      "enabled": false
    }
  ]
}
```

To bump a dist pin, read the latest distribution commit and pin it:

```sh
gh api repos/moritzbrantner/graph-editor/branches/dist/graph-editor --jq .commit.sha
```

The same works for this repository's own pins (`gh api repos/moritzbrantner/editor-core/branches/dist/editor-core …`,
`gh api repos/moritzbrantner/ui/branches/dist/ui …`). Distribution branches only fast-forward,
so a pinned commit stays reachable.

## Publishing

The `Package distribution` workflow (`.github/workflows/package-dist.yml`) publishes a new
distribution commit after every push to `main`, once it installs into a scratch consumer with
scripts disabled and every export resolves and imports. Pull requests run the same steps without
pushing. To prepare and verify the distribution commit locally without pushing, run
`bun run dist:git`; the result is in `target/npm/git-dist.json`. The scripts
(`scripts/pack-packages.ts`, `scripts/publish-git-dist.ts`, `scripts/verify-git-dist-install.ts`)
are copied unchanged from `moritzbrantner/ui`; only `git-dist.config.json` is repository-specific.

## Source-commit pins

Legacy source-commit pins (`git+https://github.com/moritzbrantner/graph-editor.git#<main commit>`
plus `trustedDependencies`) still build through `prepare` (`scripts/prepare-git-install.ts`), and
`bun run verify:git-install` checks that path, but they need a toolchain at install time and fail
as transitive dependencies; new pins use `dist/graph-editor`.
