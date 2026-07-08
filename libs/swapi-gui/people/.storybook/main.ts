import type { StorybookConfig } from '@storybook/react-webpack5';

// This workspace only has one Storybook-enabled project, so the stories glob
// and addons that used to live in a shared root `.storybook/main.js` (and get
// merged in here) are just declared directly.
//
// No custom `webpackFinal` needed for SCSS/SVG handling: the
// `@nx/react/plugins/storybook` addon already wires up SCSS module and
// webpack 5 asset-module support (the old custom `.storybook/webpack.config.js`
// added its own style-loader/css-loader/sass-loader chain on top of that,
// which double-processed every .scss file and broke the build -- see git
// history if that chain is ever needed again).
const config: StorybookConfig = {
  stories: ['../src/lib/**/*.stories.@(js|jsx|ts|tsx|mdx)'],
  addons: ['@nx/react/plugins/storybook'],
  framework: {
    name: '@storybook/react-webpack5',
    options: {},
  },
};

export default config;
