# `@busly/js`

[![npm](https://img.shields.io/npm/v/@busly/js)](https://www.npmjs.com/package/@busly/js)
[![weekly downloads](https://img.shields.io/npm/dw/@busly/js)](https://www.npmjs.com/package/@busly/js)
[![monthly downloads](https://img.shields.io/npm/dm/@busly/js)](https://www.npmjs.com/package/@busly/js)
[![types](https://img.shields.io/npm/types/@busly/js)](https://www.npmjs.com/package/@busly/js)
[![bundle size](https://img.shields.io/bundlejs/size/@busly/js)](https://bundlejs.com/?q=@busly/js)

> Framework-agnostic adapter for the Busly event bus (`@busly/core`).

Guide: [TypeScript](/documentation/usage/typescript), [Web Components and other frameworks](/documentation/usage/web-components).

## Install

```bash
pnpm add @busly/js @busly/core
```

Peer dependency: `@busly/core`, one copy per page. No framework dependency: vanilla, Vue, Svelte, Solid, Web Components, workers.

## `createDispatcher`

```ts
function createDispatcher<G extends IBusEventGroup>(
  events: G,
  options?: DispatchOptions,
): SelfDispatchingEvents<G>;
```

One function per creator of the group. Calling it creates the event and dispatches it.

| Option   | Type      | Default      | Notes                                       |
| -------- | --------- | ------------ | ------------------------------------------- |
| `source` | `string`  | `'busly-js'` | Sender label                                |
| `server` | `boolean` | detected     | Overrides server detection. Resolved once   |

- Methods are plain closures, safe unbound.
- Payload typed from the creator; events with `void` payload take no argument.
- Non-cloneable payload → `DataCloneError`, thrown synchronously.
- Server → no-op.

```ts
const counter = createDispatcher(counterPageEvents, { source: 'shell' });
counter.set(42);
```

## `dispatch`

```ts
function dispatch(event: IBusEvent, options?: DispatchOptions): void;
```

Sends one event. Same options as `createDispatcher`; without `server`, detection runs on each call.

```ts
dispatch(counterPageEvents.set(42), { source: 'shell' });
```

## `createReceiver`

```ts
function createReceiver(options?: EnvOptions): Receiver;

interface Receiver {
  on<C extends IBusEventCreator>(events: C | readonly C[], handler: EventHandler<C>): () => void;
  lazy<C extends IBusEventCreator>(events: C | readonly C[], handler: EventHandler<C>): () => void;
  dispose(): void;
}
```

| Option   | Type      | Default  | Notes                                     |
| -------- | --------- | -------- | ----------------------------------------- |
| `server` | `boolean` | detected | Overrides server detection. Resolved once |

### `receiver.on` / `receiver.lazy`

Register `handler` for one creator or an array. Return an unsubscribe.

- `on`: first cohort, for state. `lazy`: second cohort, for side effects.
- Per event, every `on` handler runs before any `lazy` handler, across **all receivers** of this copy of the package, whatever the subscription order.
- Empty array → throws.
- Duplicate types → each event delivered once.
- Same handler registered twice → two independent subscriptions.
- Unsubscribe is idempotent.
- Handler added during delivery → next event. Removed during delivery → skipped.
- Handler throws → others still run; error re-thrown in a microtask.
- Server → registers nothing, returns a no-op.

### `receiver.dispose`

Removes every handler this receiver registered. Other receivers untouched. Receiver stays usable.

## Received event

```ts
type ReceivedEvent<C extends IBusEventCreator> = Envelope<ReturnType<C>['payload']> & ReturnType<C>;
type EventHandler<C extends IBusEventCreator> = (event: ReceivedEvent<C>) => void;
```

| Property  | Meaning                                |
| --------- | -------------------------------------- |
| `type`    | Event type, typed from the creator     |
| `payload` | Payload, typed from the creator        |
| `source`  | Sender's `source`                      |
| `ts`      | Dispatch time on the sender            |
| `v`       | Envelope version                       |

Handlers in one app share the event object. Treat it as read-only.

## Internals worth knowing

- One core subscription per event type, shared by every receiver, released when its last handler leaves.
- Order spans one module instance. Microfrontends bundling their own `@busly/js` order independently; share one copy for cross-app order.
- If the last handler of a type unsubscribes and a new one subscribes in the same tick, an event already in flight for that type is dropped.

## Server detection

Server = no `window` and not a worker. Electron renderers and workers count as browser contexts.

## Public API

| Export             | Kind     | Role                                              |
| ------------------ | -------- | ------------------------------------------------- |
| `createDispatcher` | function | Self-dispatching functions for an event group     |
| `dispatch`         | function | Sends one event                                   |
| `createReceiver`   | function | Creates a receiver: `on`, `lazy`, `dispose`       |
| `Receiver`         | type     | Receiver interface                                |
| `EventHandler`     | type     | Handler for a creator                             |
| `ReceivedEvent`    | type     | Event a handler receives                          |
| `DispatchOptions`  | type     | `EventOptions & EnvOptions` (`source`, `server`)  |

Event types, `isBusEvent` and `EnvOptions` come from [`@busly/core`](/packages/core).

## Out of scope

- No state storage.
- No framework bindings. Wrap in a few lines, see [Web Components and other frameworks](/documentation/usage/web-components).
- No listen-all form.

## Related packages

- [`@busly/core`](/packages/core): the bus
- [`@busly/events`](/packages/events): event creators
- [`@busly/zustand`](/packages/zustand): Zustand reducers, built on this package
- [`@busly/angular`](/packages/angular): same `on` / `lazy` model, with DI and RxJS
