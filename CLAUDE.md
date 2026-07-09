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
(`pnpm run affected:test`, etc.) wrap the common ones. Runtime target is **Node 22**
(`.nvmrc`/`package.json#engines`); there is no OpenSSL legacy-provider workaround needed anymore
(that was specific to the old Nx 12/webpack 4 toolchain — see below).

- `pnpm exec nx serve swapi-gui` — run the dev server at http://localhost:4200
- `pnpm exec nx test <project>` — run Jest unit tests for one project, e.g.
  `pnpm exec nx test swapi-gui-people`
- `pnpm exec nx test <project> --testFile=<pattern>` — run a single spec file
- `pnpm exec nx build swapi-gui` — builds via **rspack** (`apps/swapi-gui/rspack.config.js`,
  `NxAppRspackPlugin` + `NxReactRspackPlugin`), not webpack. The build target is already a
  production build by default (Nx sets `NODE_ENV=production` for the inferred `build` target
  regardless of flags, which is what `rspack.config.js`'s `isProduction` check keys off to enable
  `environment.prod.ts` file-replacement, content hashing, and minification/optimization — see
  Architecture below). There is no separate `--prod`/`--configuration=production` to opt into: the
  inferred target has no named `configurations` block (unlike the old `workspace.json`), so passing
  `--configuration=production` is a silent no-op, not an error. Note `rspack.config.js` has no
  `compiler: 'babel'`-equivalent option: rspack always transforms `.ts(x)`/`.js(x)` via its builtin
  SWC loader, so `apps/swapi-gui/.babelrc` no longer affects the app bundle — it's still needed
  separately for Jest's `babel-jest` transform.

**`.npmrc` sets `shamefully-hoist=true` — don't remove it.** Several packages in this toolchain
(observed with Nx/Jest's own internals, e.g. `jest-circus`, `jest-runtime`, `@jest/core`,
`@jest/environment`) do bare `require()`s of their own transitive dependencies without declaring
them as direct dependencies themselves, assuming a classic hoisted `node_modules`. Under pnpm's
default strict (non-hoisted) linking, those bare requires fail to resolve — or worse, silently
resolve to an unrelated package elsewhere up the directory tree if one happens to exist there.
`shamefully-hoist` flattens all transitive deps into this project's own top-level `node_modules`,
matching what npm/yarn classic would do, which is what this dependency chain actually expects.

`pnpm-workspace.yaml`'s `allowBuilds` list (cypress, core-js, nx, esbuild, less, unrs-resolver,
etc.) allowlists lifecycle scripts pnpm blocks by default — notably Cypress's postinstall, which
downloads its binary. If a fresh clone's Cypress commands fail, or `pnpm install` prints
`ERR_PNPM_IGNORED_BUILDS`, check that this ran (`pnpm approve-builds --all` regenerates it after
adding a new dependency with a build script).

- `pnpm exec nx lint <project>` — ESLint for one project
- `pnpm exec nx e2e swapi-gui-e2e` — Cypress e2e tests against the served app
- `pnpm exec nx e2e swapi-gui-people-e2e` — Cypress e2e tests against the library's Storybook instance
- `pnpm exec nx storybook swapi-gui-people` — run Storybook for the people library, built via
  **Vite** (`@storybook/react-vite`, not webpack5 — see `.storybook/main.ts`), on port 4400 —
  pinned via a `storybook`/`static-storybook` target override in
  `libs/swapi-gui/people/project.json`, since Nx's inferred Storybook targets don't set a port and
  would otherwise default to 6006)
- `pnpm run affected:test` / `pnpm run affected:lint` / `pnpm run affected:e2e` — used in CI,
  scoped to what changed relative to `master` (`defaultBase` in `nx.json`)
- `pnpm exec nx graph` — visualize project dependencies

Projects: `swapi-gui` (app), `swapi-gui-e2e`, `swapi-gui-people` (lib), `swapi-gui-people-e2e`.
Each project has its own `project.json` (name/root/sourceRoot/projectType/tags only — no
`workspace.json` anymore). Targets (`build`, `serve`, `test`, `lint`, `e2e`, `storybook`,
`build-storybook`, etc.) are **not** declared explicitly in `project.json`; they're inferred by
the `@nx/rspack`, `@nx/jest`, `@nx/eslint`, `@nx/cypress` and `@nx/storybook` plugins registered
in `nx.json`, based on the presence of `rspack.config.js` / `jest.config.js` /
`eslint.config.mjs` / `cypress.config.ts` / `.storybook/main.ts` in each project. To see a
project's fully-resolved targets: `pnpm exec nx show project <name> --json`. `project.json` is
still the place to override an inferred target's options (see the Storybook port override above).

## Architecture

**App vs. library split.** `apps/swapi-gui` is only a router shell (`App.tsx`) with a single route
to `PeoplePage`. All actual UI, state, and API logic lives in
`libs/swapi-gui/people` (imported as `@teachable/swapi-gui/people`, path-mapped in
`tsconfig.base.json`). New features for the people domain belong in the library, not the app.

**Component tree** (`libs/swapi-gui/people/src/lib/`):
`PeoplePage` → `PeopleSearchbar` + `PeopleList` (→ `PeopleListItem`) + `PeoplePaginator`
(→ `PeoplePaginatorLink`). Each component directory follows the same pattern: `Component.tsx`,
`.module.scss`, `.spec.tsx` (Jest + Testing Library), `.stories.tsx` (Storybook CSF3 — `Meta`/
`StoryObj` exports, not the older `Meta`/`Story.bind({})` CSF2 pattern), `index.ts`.

**State management: Redux Toolkit, single feature slice.** `people.slice.ts` is the source of
truth for everything: pagination, search term, loading state, and the people entities themselves
(via `createEntityAdapter<Person, string>` — the explicit `string` ID type argument is required
under RTK v2 since `Person` isn't keyed by an `id` field, it's keyed by SWAPI `url` via a custom
`selectId`, sorted by URL length then lexically to keep numeric page order correct despite `url`
being a string).

- The app (`apps/swapi-gui/src/store.ts`) wires `peopleReducer` into the real Redux store under
  `PeopleFeatureKey`, with typed `useAppDispatch`/`useAppSelector` in `apps/swapi-gui/src/hooks.ts`.
- The library also ships its own standalone store and typed hooks
  (`libs/swapi-gui/people/src/lib/hooks.ts`) used by Storybook/component tests so components can
  run in isolation without depending on the app's store.
- Data fetching goes through one thunk, `fetchPeoplePage({ pageUrl, search })`, which fetches a
  SWAPI page URL directly and upserts results into the entity adapter. There is no API client
  abstraction — the full page URL (base + query string) is constructed and passed by the caller.
  The initial page URL (`https://swapi.dev/api/people/?page=1`) is duplicated as a literal in
  several call sites (`main.tsx`, `PeopleSearchbar.tsx`) and across most `.stories.tsx`/`.spec.tsx`
  fixtures rather than centralized in one constant — keep this in mind when changing the API base.
  `swapi.dev` 301-redirects plain `http://` to `https://`; all source, fixtures, and mocks use
  `https://` directly now so tests intercept the exact URL the app actually requests.
- `perPage` in Redux state (default 4) is a client-side slice size over already-fetched results
  (`selectPeoplePage`), separate from `APIPageSize` (10), which is unused server-side paging
  metadata — the two are not currently kept in sync with actual SWAPI page fetches.
- Selectors (`selectPeople`, `selectPeoplePage`, `selectMaxPage`, etc.) are exported from the slice
  file directly; there are no separate selector files.

**Testing setup.** Jest config is split per-project (`apps/swapi-gui/jest.config.js`,
`libs/swapi-gui/people/jest.config.js`) with a shared root `jest.preset.js` built on
`@nx/jest/preset`. `testEnvironment: 'jsdom'` comes from that preset (jest 30 no longer bundles
`jest-environment-jsdom` by default, so it's an explicit dependency). `*.module.scss` imports are
identity-mocked to their class-name keys (so `styles['people-list'] === 'people-list'` in tests)
via `@nx/jest/plugins/resolver`, wired up as the shared preset's `resolver` — that same resolver
is also what makes the `@teachable/swapi-gui/people` tsconfig path alias resolve inside Jest
(falls back to the TypeScript compiler API when Node resolution can't find it). Note both
`jest.config.js` files reference `@nx/react/plugins/jest` and `@nx/jest/plugins/resolver` via
`require.resolve(...)` rather than bare strings — jest-config's own module-option validation
can't follow those packages' subpath `exports` maps otherwise. Component tests use
`@testing-library/react` and `redux-mock-store`/the library's own store; API mocking uses
`fetch-mock-jest`. Two separate Cypress e2e projects exist: one drives the built app directly, the
other drives the library's Storybook build (`cypress.config.ts` in each, using
`@nx/cypress`'s `nxE2EPreset`) — check which one is relevant when adding e2e coverage for a
people-library component vs. app-level routing. Cypress specs target `[data-testid="..."]`
selectors (`people-list`, `people-paginator`, `people-searchbar`, one per top-level component
element) rather than CSS-module class names — those hashes shift whenever css-loader's hashing
input changes (e.g. an unrelated style edit), which previously broke e2e selectors that had
nothing to do with the change. Add a `data-testid` to any new top-level element a Cypress spec
needs to target instead of reaching for its module-scoped class name.

**Styling.** SCSS modules per component (`*.module.scss`), classnames joined via the `classnames`
package rather than template literals.

## Toolchain notes / known deviations

- **ESLint is pinned to 9.x, not 10.x**, despite Node 22/Nx 23 otherwise being fully current.
  ESLint 10 crashes outright with this project's plugin set: `eslint-plugin-react` (latest is
  7.35.0/7.37.5, no newer release exists) calls the pre-ESLint-10 `context.getFilename()` API,
  and `eslint-plugin-cypress`'s `/flat` entry point isn't in ESLint-10-compatible releases' export
  map either. Nx 23.0.1's own generators still resolve ESLint 9.39.4 by default for the same
  reason. Flat config itself (`eslint.config.mjs`, `@nx/eslint-plugin`'s `nx.configs['flat/*']`)
  is unaffected either way.
- **Babel stays on the latest 7.x line (7.29.7), not 8.x**, even though 8.x is now `npm view`'s
  "latest". `babel-jest@30` supports both, but the wider chain (svgr, babel-loader, jest) hasn't
  been verified against Babel 8 in this repo and the risk/benefit didn't justify it during the
  Node-22 migration.
- `ts-jest` is an installed (but unused-for-transforms) devDependency: `@nx/jest`'s shared preset
  declares a `ts-jest`-based `transform` by default, and Nx's target-inference caching reads that
  preset statically to compute `externalDependencies` — it errors if `ts-jest` isn't resolvable at
  all, even though both projects' own `jest.config.js` override `transform` to use `babel-jest`
  and never actually invoke it.
- **`vite` is pinned to the 7.x line, not the latest 8.x**, even though `@storybook/react-vite`'s
  peer range allows `^8.0.0`. Vite 8 defaults to the new Rolldown-based bundler, and under it
  `@storybook/builder-vite`'s `storybook:inject-export-order-plugin` fails to parse every
  `.stories.tsx` file in this repo (nonsensical parse-error positions, not a real syntax problem —
  confirmed by downgrading to Vite 7's classic Rollup/esbuild pipeline, which builds clean).
  `@vitejs/plugin-react` is pinned to its 5.x line to match (its 6.x line requires `vite@^8`).
- **`@nx/rspack`'s app plugin needs two extra explicit devDependencies rspack's own CLI doesn't
  declare as regular deps**: `@rspack/cli` and `@rspack/plugin-react-refresh`, both pinned to the
  1.x line to match `@nx/rspack@23.0.1`'s own `^1.0.0` peerDependency range on `@rspack/core`
  (2.x requires `@rspack/core@^2.0.0-0`, which would conflict with the 1.6.8 that `@nx/rspack`
  itself pulls in transitively).
- **`@storybook/react-vite` does not pull in `@vitejs/plugin-react`** — it's wired in manually via
  `viteFinal` in `libs/swapi-gui/people/.storybook/main.ts`. Without it, Vite's default JSX
  transform doesn't inject the automatic-runtime import and every story throws `ReferenceError:
  React is not defined` on render. `vite-tsconfig-paths` is similarly wired in manually there to
  resolve the `@teachable/swapi-gui/people` tsconfig path alias (Vite doesn't read tsconfig `paths`
  on its own; `@nx/vite`'s `nxViteTsPaths` helper is deprecated in favor of this package).

## CI

`.github/workflows/testing.yml` runs on self-hosted runners for pushes to `master` and PRs into
`development`/`master`: sets up Node 22, `corepack enable` (activates the pnpm version pinned in
`package.json`), `pnpm install --frozen-lockfile`, then `pnpm run affected:test` and
`pnpm run affected:e2e` (no `NODE_OPTIONS` needed anymore; base comparison is `master`, per
`nx.json`'s `defaultBase`).
