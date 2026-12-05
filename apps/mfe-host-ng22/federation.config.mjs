import { withNativeFederation } from '@angular-architects/native-federation/config';

export default withNativeFederation({
  name: 'mfe-host-ng22',

  //shareScope: autoShareScope({level: 'minor'}),

  // Share nothing: host and remotes each ship their own deps. Only wire will be shared later.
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
