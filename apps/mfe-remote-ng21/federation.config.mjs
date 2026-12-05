import { withNativeFederation } from '@angular-architects/native-federation-v4/config';

export default withNativeFederation({
  name: 'mfe-remote-ng21',

  exposes: {
    './web-component': './src/web-component.ts',
  },

  //shareScope: autoShareScope({level: 'minor'}),

  // Share nothing: this remote ships its own Angular 21. Only wire will be shared later.
  shared: {},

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
