const nxPreset = require('@nx/jest/preset').default;

module.exports = {
  ...nxPreset,
  // jest-config's own module-option validation (jest-resolve's
  // `findNodeModule`) can't follow this package's subpath `exports` map when
  // given the bare specifier under this repo's pnpm layout, so resolve it
  // ourselves eagerly. This resolver is also what maps
  // `@teachable/swapi-gui/people` (a tsconfig path, not a real package) to
  // the library's source via a TypeScript-compiler-API fallback, and it maps
  // `*.module.scss` imports to `identity-obj-proxy` -- both needed for
  // apps/swapi-gui's tests and for class-name assertions in the library's
  // component specs.
  resolver: require.resolve('@nx/jest/plugins/resolver'),
};
