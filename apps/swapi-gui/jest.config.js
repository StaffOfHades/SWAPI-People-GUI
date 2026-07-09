module.exports = {
  displayName: 'swapi-gui',
  preset: '../../jest.preset.js',
  transform: {
    // Resolved eagerly (instead of passing the bare specifier) because
    // jest-config's own module-option resolution can't follow this
    // package's subpath `exports` map reliably; see jest.preset.js.
    '^(?!.*\\.(js|jsx|ts|tsx|css|json)$)': require.resolve('@nx/react/plugins/jest'),
    '^.+\\.[tj]sx?$': ['babel-jest', { presets: ['@nx/react/babel'] }],
  },
  moduleFileExtensions: ['ts', 'tsx', 'js', 'jsx'],
  coverageDirectory: '../../coverage/apps/swapi-gui',
  setupFilesAfterEnv: ['./src/setupTests.ts'],
};
