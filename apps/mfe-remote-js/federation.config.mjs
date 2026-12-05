import { withNativeFederation } from '@softarc/native-federation/config';

export default withNativeFederation({
  name: 'mfe-remote-js',

  exposes: {
    './web-component': './src/web-component.js',
  },

  // Share nothing: every MFE bundles its own deps. Only wire will be shared later.
  shared: {},
});
