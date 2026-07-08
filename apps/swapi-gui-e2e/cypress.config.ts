import { nxE2EPreset } from '@nx/cypress/plugins/cypress-preset';
import { defineConfig } from 'cypress';

export default defineConfig({
  e2e: {
    ...nxE2EPreset(__filename, {
      cypressDir: 'src',
      webServerCommands: {
        default: 'pnpm exec nx run swapi-gui:serve',
        production: 'pnpm exec nx run swapi-gui:serve-static',
      },
      ciWebServerCommand: 'pnpm exec nx run swapi-gui:serve-static',
      ciBaseUrl: 'http://localhost:4200',
    }),
    baseUrl: 'http://localhost:4200',
    fixturesFolder: 'src/fixtures',
    video: true,
    videosFolder: '../../dist/cypress/apps/swapi-gui-e2e/videos',
    screenshotsFolder: '../../dist/cypress/apps/swapi-gui-e2e/screenshots',
    chromeWebSecurity: false,
  },
});
