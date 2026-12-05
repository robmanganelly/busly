// Exposed entry ('./web-component'): registers <mfe-remote-ng21> backed by RemoteWrapper.
// It runs its own Angular 21 platform, independent of app-root and of the host's Angular.
import { provideBrowserGlobalErrorListeners } from '@angular/core';
import { createApplication } from '@angular/platform-browser';
import { createCustomElement } from '@angular/elements';
import { RemoteWrapper } from './app/remote-wrapper/remote-wrapper';

const TAG = 'mfe-remote-ng21';

if (!customElements.get(TAG)) {
  createApplication({ providers: [provideBrowserGlobalErrorListeners()] })
    .then(({ injector }) => {
      if (!customElements.get(TAG)) {
        customElements.define(TAG, createCustomElement(RemoteWrapper, { injector }));
      }
    })
    .catch((err) => console.error(err));
}
