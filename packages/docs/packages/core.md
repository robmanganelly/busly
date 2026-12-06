# `@busly/core`

[![npm](https://img.shields.io/npm/v/@busly/core)](https://www.npmjs.com/package/@busly/core)
[![weekly downloads](https://img.shields.io/npm/dw/@busly/core)](https://www.npmjs.com/package/@busly/core)
[![monthly downloads](https://img.shields.io/npm/dm/@busly/core)](https://www.npmjs.com/package/@busly/core)
[![types](https://img.shields.io/npm/types/@busly/core)](https://www.npmjs.com/package/@busly/core)
[![bundle size](https://img.shields.io/bundlejs/size/@busly/core)](https://bundlejs.com/?q=@busly/core)

> Framework-agnostic event bus for same-origin browsing contexts: microfrontends on one page and separate tabs.

Low-level bus. Most apps use an adapter instead: [`@busly/js`](/packages/js), [`@busly/angular`](/packages/angular), [`@busly/react`](/packages/react). Use core directly to [build an adapter](/documentation/usage/adapters).

## Install

```bash
pnpm add @busly/core
```

Install once per page. Every microfrontend and adapter shares it.

## `emit`

```ts
function emit<K = unknown>(type: string, payload: K, options?: EventOptions): void;
```

Sends an event to every listener of `type`, in this context and in other same-origin contexts.

| Param            | Type     | Notes                                  |
| ---------------- | -------- | -------------------------------------- |
| `type`           | `string` | Event type                             |
| `payload`        | `K`      | Must be structured-cloneable           |
| `options.source` | `string` | Sender label. Default `'default'`      |

- Builds an envelope `{ v, type, payload, ts: Date.now(), source }`.
- Clones it first. Not cloneable → throws `DataCloneError`, nothing delivered.
- Posts to the `BroadcastChannel` named `@busly/core` (other contexts), then queues local handlers.
- Never synchronous: returns before any handler runs.

```ts
emit('[Counter] set', 42, { source: 'counter-mfe' });
```

## `subscribe`

```ts
function subscribe<K = unknown>(type: string, handler: SubscriptionHandler<K>): () => void;
```

Registers `handler` for `type`. Returns a function that removes it.

- Each handler runs in its own microtask. A throwing handler doesn't affect others.
- Handler removed before its turn → skipped.
- Every handler in this context receives the same envelope object.
- First call opens the channel. Incoming messages that aren't well-formed envelopes of the current version are ignored. Payload never validated.

```ts
const off = subscribe<number>('[Counter] set', (envelope) => {
  console.log(envelope.payload, envelope.source, envelope.ts);
});

off();
```

## `isBusEvent`

```ts
function isBusEvent(value: unknown): value is IBusEvent;
```

True for objects with a string `type` and a `payload` key. Soft guard against accidental collisions. Not a security check.

## `detectServer`

```ts
function detectServer(): boolean;
```

True when there is no `window` and the code is not in a worker. Adapters call it to disable themselves on the server. Core never calls it.

## Types

```ts
interface Envelope<K = unknown> {
  v: number;       // envelope version
  type: string;
  payload: K;
  ts: number;      // Date.now() on the sender
  source: string;
}

type SubscriptionHandler<K = unknown> = (event: Envelope<K>) => void;

interface EventOptions {
  source?: string;
}

interface EnvOptions {
  /** Override server detection. Default: no `window` and not a worker. */
  server?: boolean;
}

interface IBusEvent<T = unknown> {
  type: string;
  payload: T;
}

type IBusEventCreator = ((payload: any) => IBusEvent) & { type: string };

type IBusEventGroup = Record<string, IBusEventCreator>;

/** One method per creator: calling it creates and dispatches the event. */
type SelfDispatchingEvents<G extends IBusEventGroup> = {
  readonly [K in keyof G]: Parameters<G[K]> extends [infer P] ? (payload: P) => void : () => void;
};
```

Structural types match creators from `@busly/events` and `@ngrx/signals/events` by shape.

## Server

**Do not emit or subscribe on the server.** One registry per JavaScript process: on Node, events would cross concurrent requests, and Node's `BroadcastChannel` would reach other worker threads. Official adapters disable themselves; custom ones must too. See [Server-side rendering](/documentation/usage#server-side-rendering).

SSR support is on the roadmap, in triage.

## Security

Same origin is trusted. Any script on the origin can post to the channel. The envelope check prevents collisions with other libraries, not attacks. See [Scope](/documentation/scope-and-limitations).
