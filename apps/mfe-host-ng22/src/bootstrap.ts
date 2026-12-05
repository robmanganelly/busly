import { bootstrapApplication } from '@angular/platform-browser';
import type { NativeFederationResult } from '@angular-architects/native-federation';
import { appConfig } from './app/app.config';
import { App } from './app/app';
import { FEDERATION } from './app/federation';

export function bootstrap(federation: NativeFederationResult) {
  return bootstrapApplication(App, {
    ...appConfig,
    providers: [...appConfig.providers, { provide: FEDERATION, useValue: federation }],
  }).catch((err) => console.error(err));
}
