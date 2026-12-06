# `@busly/core`

[![npm](https://img.shields.io/npm/v/@busly/core)](https://www.npmjs.com/package/@busly/core)
[![weekly downloads](https://img.shields.io/npm/dw/@busly/core)](https://www.npmjs.com/package/@busly/core)
[![monthly downloads](https://img.shields.io/npm/dm/@busly/core)](https://www.npmjs.com/package/@busly/core)
[![types](https://img.shields.io/npm/types/@busly/core)](https://www.npmjs.com/package/@busly/core)
[![bundle size](https://img.shields.io/bundlejs/size/@busly/core)](https://bundlejs.com/?q=@busly/core)

> Framework-agnostic event bus for same-origin browsing contexts: microfrontends on one page and separate tabs.

## API

```ts
import { emit, subscribe } from '@busly/core';

const off = subscribe<number>('[Counter] set', (envelope) => {
  console.log(envelope.payload);
});

emit('[Counter] set', 42, { source: 'counter-mfe' });

off();
```

- `emit(type, payload, options?)` sends an event to every listener of `type`, in this context and in other contexts.
- `subscribe(type, handler)` registers a handler and returns a function that removes it.

## Delivery

- `emit` clones the payload first. If it can't be structured-cloned, `emit` throws a `DataCloneError` and the event goes nowhere.
- Handlers in the same context get the clone, each in its own microtask. Other contexts get it through the BroadcastChannel `@busly/core`.
- Every receiver gets a copy taken at the moment of `emit`.
- Incoming channel messages that aren't well-formed envelopes are ignored. The payload is never validated.

## Server

**Do not emit or subscribe on the server.**

Core keeps one listener registry per JavaScript process. A Node server renders many requests in one process, so an event emitted while rendering one request would reach listeners of the others. Node also has `BroadcastChannel`, so events would also reach other worker threads.

[`@busly/angular`](/packages/angular), [`@busly/react`](/packages/react) and [`@busly/js`](/packages/js) already disable themselves on the server, and every framework adapter must do the same. If you use core directly, only call `emit` and `subscribe` from code that runs in the browser.

`detectServer()` is the shared check adapters use: true when there is no `window` and the code is not in a worker. Core never calls it itself. `EnvOptions` (`{ server?: boolean }`) is the matching override option.

SSR support is on the roadmap, in triage.

## Security

Same origin is trusted. Any script on the origin can post to the channel. The envelope check prevents accidental collisions with other libraries, not attacks.
