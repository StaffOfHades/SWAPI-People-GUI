# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

An Nx monorepo (workspace name `teachable`, npm scope `@teachable`) containing a React app that
browses Star Wars characters via the public SWAPI (`https://swapi.dev/api/people/`). The app is
a thin shell; virtually all functionality lives in the `swapi-gui-people` library.

## Commands

Package manager is **pnpm** (pinned via the `packageManager` field in `package.json`; run
`corepack enable` once per machine so Corepack picks up the pinned version automatically — plain
`npm`/`yarn` will drift from `pnpm-lock.yaml` and shouldn't be used). All commands run through Nx
(`pnpm exec nx <target> <project>`), not ad-hoc scripts, though the `package.json` scripts
(`pnpm run affected:test`, etc.) wrap the common ones.

- `pnpm exec nx serve swapi-gui` — run the dev server at http://localhost:4200
- `pnpm exec nx test <project>` — run Jest unit tests for one project, e.g.
  `pnpm exec nx test swapi-gui-people`
- `pnpm exec nx test <project> --testFile=<pattern>` — run a single spec file
- `pnpm exec nx build swapi-gui` — production build (add `--prod` for the production config)

**Node 18+ requires `NODE_OPTIONS=--openssl-legacy-provider` for `build`/`serve`/`e2e`.** These
targets go through the webpack 4 pipeline bundled in `@nrwl/web@12.3.3`, which hashes with an
algorithm OpenSSL 3 (default since Node 17) rejects (`ERR_OSSL_EVP_UNSUPPORTED`). `test`/`lint`
don't touch webpack and need no flag.

**`package.json`'s `pnpm.overrides` pins two transitive deps — don't remove without re-testing:**
- `postcss: ^8.4.31` — the versions locked by `@nrwl/web`'s transitive deps (postcss 7.x/8.2.4)
  lack a `./package.json` export subpath that `postcss-loader@4.2.0` requires, which breaks under
  Node's package-exports enforcement (independent of the OpenSSL issue above). Breaks
  `build`/`serve` without it.
- `babel-preset-current-node-syntax: 1.0.1` — later versions pull in
  `@babel/plugin-syntax-import-attributes`, which asserts `@babel/core >=7.22`; this project's
  `@babel/core` is exact-pinned at `7.12.13`. pnpm's strict linking resolves this transitive dep
  fresh (unlike npm's looser hoisting, which was silently masking it with an older cached
  resolution), so it surfaces as a hard Jest failure (`[BABEL] ... Requires Babel "^7.22.0"`)
  without the pin. Breaks `test` without it.

`pnpm-workspace.yaml`'s `allowBuilds` list (cypress, core-js, msw, etc.) allowlists lifecycle
scripts pnpm blocks by default — notably Cypress's postinstall, which downloads its binary. If a
fresh clone's Cypress commands fail, check that this ran (`pnpm approve-builds --all` regenerates
it after adding a new dependency with a build script).

- `pnpm exec nx lint <project>` — ESLint for one project
- `pnpm exec nx e2e swapi-gui-e2e` — Cypress e2e tests against the served app
- `pnpm exec nx e2e swapi-gui-people-e2e` — Cypress e2e tests against the library's Storybook instance
- `pnpm exec nx storybook swapi-gui-people` — run Storybook for the people library (port 4400)
- `pnpm run affected:test` / `pnpm run affected:lint` / `pnpm run affected:e2e` — used in CI,
  scoped to what changed relative to `master` (see `.github/workflows/testing.yml`)
- `pnpm exec nx dep-graph` — visualize project dependencies

Projects: `swapi-gui` (app), `swapi-gui-e2e`, `swapi-gui-people` (lib), `swapi-gui-people-e2e`.
Project targets/options are defined in `workspace.json`; project graph metadata is in `nx.json`.

## Architecture

**App vs. library split.** `apps/swapi-gui` is only a router shell (`App.tsx`) with a single route
to `PeoplePage`. All actual UI, state, and API logic lives in
`libs/swapi-gui/people` (imported as `@teachable/swapi-gui/people`, path-mapped in
`tsconfig.base.json`). New features for the people domain belong in the library, not the app.

**Component tree** (`libs/swapi-gui/people/src/lib/`):
`PeoplePage` → `PeopleSearchbar` + `PeopleList` (→ `PeopleListItem`) + `PeoplePaginator`
(→ `PeoplePaginatorLink`). Each component directory follows the same pattern: `Component.tsx`,
`.module.scss`, `.spec.tsx` (Jest + Testing Library), `.stories.tsx` (Storybook), `index.ts`.

**State management: Redux Toolkit, single feature slice.** `people.slice.ts` is the source of
truth for everything: pagination, search term, loading state, and the people entities themselves
(via `createEntityAdapter`, keyed by SWAPI `url` and sorted by URL length then lexically, which
keeps numeric page order correct despite `url` being a string).

- The app (`apps/swapi-gui/src/store.ts`) wires `peopleReducer` into the real Redux store under
  `PeopleFeatureKey`, with typed `useAppDispatch`/`useAppSelector` in `apps/swapi-gui/src/hooks.ts`.
- The library also ships its own standalone store and typed hooks
  (`libs/swapi-gui/people/src/lib/hooks.ts`) used by Storybook/component tests so components can
  run in isolation without depending on the app's store.
- Data fetching goes through one thunk, `fetchPeoplePage({ pageUrl, search })`, which fetches a
  SWAPI page URL directly and upserts results into the entity adapter. There is no API client
  abstraction — the full page URL (base + query string) is constructed and passed by the caller.
  The initial page URL (`http://swapi.dev/api/people/?page=1`) is duplicated as a literal in
  several call sites (`main.tsx`, `PeopleSearchbar.tsx`) and across most `.stories.tsx`/`.spec.tsx`
  fixtures rather than centralized in one constant — keep this in mind when changing the API base.
  Note the fixtures use `http://swapi.dev/...` (not the current `https://` SWAPI endpoint).
- `perPage` in Redux state (default 4) is a client-side slice size over already-fetched results
  (`selectPeoplePage`), separate from `APIPageSize` (10), which is unused server-side paging
  metadata — the two are not currently kept in sync with actual SWAPI page fetches.
- Selectors (`selectPeople`, `selectPeoplePage`, `selectMaxPage`, etc.) are exported from the slice
  file directly; there are no separate selector files.

**Testing setup.** Jest config is split per-project (`apps/swapi-gui/jest.config.js`,
`libs/swapi-gui/people/jest.config.js`) with a shared root `jest.preset.js`. Component tests use
`@testing-library/react` and `redux-mock-store`/the library's own store; API mocking uses
`fetch-mock-jest` and `msw`. Two separate Cypress e2e projects exist: one drives the built app
directly, the other drives the library's Storybook build — check which one is relevant when
adding e2e coverage for a people-library component vs. app-level routing.

**Styling.** SCSS modules per component (`*.module.scss`), classnames joined via the `classnames`
package rather than template literals.

## CI

`.github/workflows/testing.yml` runs on self-hosted runners for pushes to `master` and PRs into
`development`/`master`: sets up Node 18, `corepack enable` (activates the pnpm version pinned in
`package.json`), `pnpm install --frozen-lockfile`, then `pnpm run affected:test` and
`pnpm run affected:e2e` (with `NODE_OPTIONS=--openssl-legacy-provider` on the e2e step; base
comparison is `master`, per `nx.json`).
