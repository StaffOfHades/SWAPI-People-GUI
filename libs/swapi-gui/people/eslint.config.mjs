import nx from '@nx/eslint-plugin';
import baseConfig from '../../../eslint.config.mjs';

export default [
  ...nx.configs['flat/react'],
  ...baseConfig,
  {
    files: ['**/*.ts', '**/*.tsx', '**/*.js', '**/*.jsx'],
    // Override or add rules here
    rules: {},
  },
  {
    // storybook-static is this project's build-storybook/static-storybook output --
    // it lands inside the project root under Nx 23's inferred targets (unlike the old
    // workspace.json setup, which wrote outside /libs into /dist), so it must be
    // excluded explicitly or ESLint lints the minified Vite bundle as source.
    ignores: ['**/out-tsc', '**/storybook-static'],
  },
];
