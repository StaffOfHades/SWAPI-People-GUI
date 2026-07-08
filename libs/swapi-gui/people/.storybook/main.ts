import type { StorybookConfig } from '@storybook/react-webpack5';

// This workspace only has one Storybook-enabled project, so the stories glob
// and addons that used to live in a shared root `.storybook/main.js` (and get
// merged in here) are just declared directly.
const config: StorybookConfig = {
  stories: ['../src/lib/**/*.stories.@(js|jsx|ts|tsx|mdx)'],
  addons: ['@nx/react/plugins/storybook'],
  framework: {
    name: '@storybook/react-webpack5',
    options: {},
  },
  webpackFinal: async (config) => {
    // SCSS module support: @nx/react's storybook addon wires up plain CSS
    // handling but not Sass, so keep the same style/css/sass loader chain the
    // old custom webpack.config.js added (SVG/url-loader handling from that
    // file was dropped -- nothing in this library imports .svg as a
    // component, and PNG/JPEG assets fall back to webpack 5's built-in asset
    // modules instead of url-loader).
    config.module?.rules?.push({
      test: /\.scss$/,
      use: ['style-loader', 'css-loader', 'sass-loader'],
      include: /src\/lib/,
    });
    return config;
  },
};

export default config;
