import { withNativeFederation } from '@softarc/native-federation/config';

export default withNativeFederation({
  name: 'mfe-remote-js',

  exposes: {
    './web-component': './src/web-component.js',
  },

  // Only the wire bus is shared: one @wire/core instance (one registry) for the whole page.
  // Everything else (Angular, NgRx, adapters) stays bundled per MFE.
  shared: {
    '@wire/core': { singleton: true, strictVersion: false, requiredVersion: '*' },
  },

  features: {
    // The used-deps scan needs a tsconfig.json; with one explicit shared dep it adds nothing.
    ignoreUnusedDeps: false,
  },
});
