import { nxE2EPreset } from '@nx/cypress/plugins/cypress-preset';
import { defineConfig } from 'cypress';

export default defineConfig({
  e2e: {
    ...nxE2EPreset(__filename, {
      cypressDir: 'src',
      webServerCommands: {
        default: 'pnpm exec nx run swapi-gui-people:storybook',
        production: 'pnpm exec nx run swapi-gui-people:static-storybook',
      },
      ciWebServerCommand: 'pnpm exec nx run swapi-gui-people:static-storybook',
      ciBaseUrl: 'http://localhost:4400',
    }),
    baseUrl: 'http://localhost:4400',
    fixturesFolder: 'src/fixtures',
    video: true,
    videosFolder: '../../dist/cypress/apps/swapi-gui-people-e2e/videos',
    screenshotsFolder: '../../dist/cypress/apps/swapi-gui-people-e2e/screenshots',
    chromeWebSecurity: false,
  },
});
