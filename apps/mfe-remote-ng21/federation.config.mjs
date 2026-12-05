import { withNativeFederation } from '@angular-architects/native-federation/config';

export default withNativeFederation({
  name: 'mfe-remote-ng21',

  exposes: {
    './web-component': './src/web-component.ts',
  },

  //shareScope: autoShareScope({level: 'minor'}),

  // Only the wire bus is shared: one @wire/core instance (one registry) for the whole page.
  // Everything else (Angular, NgRx, adapters) stays bundled per MFE.
  shared: {
    '@wire/core': { singleton: true, strictVersion: false, requiredVersion: '*' },
  },

  //sharedMappings: mappingsFromWorkspace({ singleton: true }).filter(['@my-org/*']).get(),

  skip: ['rxjs/ajax', 'rxjs/fetch', 'rxjs/testing', 'rxjs/webSocket'],

  // Please read our docs about configuring native federation:
  // https://native-federation.com/docs/v4/angular-adapter/configuration/

  features: {
    denseChunking: true,
    denseExternals: true,
    strictImports: false,
  },
});
