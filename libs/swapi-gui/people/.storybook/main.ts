import type { StorybookConfig } from '@storybook/react-vite';
import { mergeConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tsconfigPaths from 'vite-tsconfig-paths';

// This workspace only has one Storybook-enabled project, so the stories glob
// and addons that used to live in a shared root `.storybook/main.js` (and get
// merged in here) are just declared directly.
//
// No custom SCSS wiring needed here either: Vite has native SCSS support (it
// just needs a Sass implementation -- the `sass` package -- present in
// node_modules, which it picks up automatically for any `.scss`/`.module.scss`
// import). This replaces the old webpack5 setup's reliance on
// `@nx/react/plugins/storybook`'s SCSS-module + asset-module wiring, which
// only applies under `@storybook/react-webpack5`.
//
// `@vitejs/plugin-react` is NOT pulled in automatically by
// `@storybook/react-vite` (verified by reading its package.json -- it only
// depends on `@storybook/builder-vite` plus docgen/tsconfig-paths helpers,
// not the actual React JSX transform). Without it, Vite's default esbuild
// JSX transform assumes the classic runtime and every story throws
// `ReferenceError: React is not defined` the moment it renders JSX.
//
// `vite` itself is pinned to the 7.x line (not 8.x) in package.json: Vite 8
// defaults to the new Rolldown-based bundler, and this
// Storybook/builder-vite combo's `storybook:inject-export-order-plugin`
// fails to parse every `.stories.tsx` file under it (garbled parse-error
// positions, unrelated to any real syntax issue -- reproduced and confirmed
// by downgrading to Vite 7's classic Rollup/esbuild pipeline, which builds
// clean). `@vitejs/plugin-react` is pinned to its 5.x line to match, since
// its 6.x line requires `vite@^8`.
//
// `vite-tsconfig-paths` resolves the `@teachable/swapi-gui/people` tsconfig
// path alias (declared in the root `tsconfig.base.json`) the same way Jest's
// resolver and rspack's `useTsconfigPaths` handle it for their own pipelines
// -- Vite doesn't read `tsconfig.json` `paths` on its own.
const config: StorybookConfig = {
  stories: ['../src/lib/**/*.stories.@(js|jsx|ts|tsx|mdx)'],
  addons: [],
  framework: {
    name: '@storybook/react-vite',
    options: {},
  },
  viteFinal: async (viteConfig) =>
    mergeConfig(viteConfig, {
      plugins: [react(), tsconfigPaths()],
    }),
};

export default config;
