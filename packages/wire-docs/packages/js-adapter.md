# `@wire/js-adapter`

> Framework-agnostic adapter for the Wire event bus (`@wire/core`).

## Wire Event Bus

Wire lets you share state across same-origin browsing contexts: microfrontends written in different frameworks, the same framework at different versions, or separate tabs. You can also listen inside a single app, so you are not limited to that cross-context case.

It cannot reach another origin. A page on a different origin cannot send or receive these events.

Payloads must be serializable and clonable. Do not pass functions or other values that cannot be cloned. `dispatch` throws a `DataCloneError` for those, and the event is not delivered anywhere.

Same origin is trusted. Any script on your origin can send Wire events, just as it can read your storage or call your APIs. Wire checks that incoming messages are well-formed envelopes so it doesn't pick up other libraries' messages by accident, but that is not a security boundary.

## The adapter

`@wire/js-adapter` is an ergonomic wrapper around `@wire/core` for plain JavaScript and TypeScript. It has no framework dependency, so it works in vanilla code, React, Vue, Svelte, Solid, Web Components, or workers.

It gives you two things on top of core:

- **Self-dispatching event groups**, so sending an event is a typed function call.
- **Receivers with two timing cohorts**, `on` and `lazy`, with a guaranteed order between them and scoped cleanup.

The API mirrors [`@wire/ngx-adapter`](/packages/ngx-adapter), without DI or RxJS. Handlers are plain callbacks, and every subscription returns a function that removes it.

## Install

```bash
pnpm add @wire/js-adapter @wire/core
```

Dependencies: `@wire/core`.

## Event Creators

All the adapter needs is this signature:

```ts
type EventCreator = ((payload: any) => { type: string; payload: unknown }) & {
  type: string;
};
```

`@wire/events` and `@ngrx/signals/events` both produce that shape, so the two are interchangeable. You can also write your own creators, as long as they match the signature.

`@wire/events` has no dependencies. Bringing it in costs about 200 bytes, minified and gzipped.

```bash
pnpm add @wire/events
```

The structural types (`IWireEvent`, `IWireEventCreator`, `IWireEventGroup`, `SelfDispatchingEvents`) and the `isWireEvent` guard come from `@wire/core`.

## Mental model

| Concern                     | Wire js-adapter                     | Wire ngx-adapter                                 |
| --------------------------- | ----------------------------------- | ------------------------------------------------ |
| Emit                        | `createDispatcher` / `dispatch`     | `injectWireDispatch` / `WireDispatcher.dispatch` |
| Listen (state / immediate)  | `receiver.on(...)`                  | `WireEvents.on(...)`                             |
| Listen (effects / deferred) | `receiver.lazy(...)`                | `WireEvents.lazy(...)`                           |
| Listener shape              | Callback, returns an unsubscribe    | `Observable`                                     |
| Cleanup                     | `off()` per listener, or `dispose()` | RxJS teardown / `takeUntilDestroyed`             |

`on` is the immediate listen, for state. `lazy` is the deferred listen, for side effects.

## Define events

```ts
import { eventGroup, type } from '@wire/events';

export const counterPageEvents = eventGroup({
  source: 'Counter Page',
  events: {
    increment: type<void>(),
    set: type<number>(),
    loadSuccess: type<{ count: number }>(),
  },
});
```

Creators return plain values: `{ type, payload }`. Payloads **must** be structured-cloneable, because they are posted across contexts.

## Emit

### `createDispatcher` (self-dispatching group)

Like NgRx `injectDispatch`, without the injector:

```ts
import { createDispatcher } from '@wire/js-adapter';
import { counterPageEvents } from './counter.events';

const dispatch = createDispatcher(counterPageEvents);

dispatch.increment();
dispatch.set(42);
```

Methods are plain closures, not class methods. They are safe to pass around unbound:

```ts
const { increment } = dispatch;
button.addEventListener('click', () => increment());
```

### `dispatch` (single event)

```ts
import { dispatch } from '@wire/js-adapter';

dispatch(counterPageEvents.set(42));
```

### Custom `source` (optional)

Both accept options. `source` labels where the event came from and reaches every receiver as `event.source`.

```ts
const dispatch = createDispatcher(counterPageEvents, { source: 'shell' });

dispatch(counterPageEvents.set(42), { source: 'shell' });
```

When omitted, `source` is `'wire-js-adapter'`.

## Listen

```ts
import { createReceiver } from '@wire/js-adapter';
import { counterPageEvents } from './counter.events';

const receiver = createReceiver();

const off = receiver.on(counterPageEvents.set, ({ payload }) => {
  // immediate cohort — good for applying state
});

receiver.lazy(counterPageEvents.set, ({ payload, source }) => {
  // deferred cohort — good for side effects
});

off();              // removes that one handler
receiver.dispose(); // removes every handler this receiver registered
```

Notes:

- Pass one creator or an array: `on([a, b], handler)` listens to both. Listing the same event type twice delivers each event once.
- An empty array throws: at least one event must be registered.
- Every `on` / `lazy` call returns its own unsubscribe function. Calling it more than once is safe.
- Registering the same handler twice gives two independent subscriptions, each with its own unsubscribe.
- `dispose()` removes only this receiver's handlers. Other receivers are untouched, and the receiver stays usable afterwards.
- One handler throwing does not stop the others. The error is re-thrown asynchronously, so it still reaches `window.onerror` and your error tracking.
- Handlers for this app receive the same event object. Treat it as read-only: a handler that mutates `payload` changes it for the handlers after it.
- If the last handler for an event type unsubscribes and a new one subscribes in the same tick, an event already on its way for that type is dropped.

### One receiver per scope

Create as many receivers as you like. A receiver is a lightweight scope for cleanup, so a natural fit is one per component, tied to its lifecycle.

React:

```ts
useEffect(() => {
  const receiver = createReceiver();
  receiver.on(counterPageEvents.set, ({ payload }) => setCount(payload));
  return () => receiver.dispose();
}, []);
```

Vue:

```ts
const receiver = createReceiver();
receiver.on(counterPageEvents.set, ({ payload }) => (count.value = payload));
onUnmounted(() => receiver.dispose());
```

Web Component:

```ts
class CounterView extends HTMLElement {
  #receiver = createReceiver();

  connectedCallback() {
    this.#receiver.on(counterPageEvents.set, ({ payload }) => this.render(payload));
  }

  disconnectedCallback() {
    this.#receiver.dispose();
  }
}
```

### What a handler receives

The creator's event, plus the envelope metadata core attaches:

| Property  | Meaning                                       |
| --------- | --------------------------------------------- |
| `type`    | The event type, typed from the creator        |
| `payload` | The payload, typed from the creator           |
| `source`  | The sender's `source` label                   |
| `ts`      | Dispatch time, `Date.now()` on the sender     |
| `v`       | Envelope version                              |

The handler type is exported as `EventHandler<C>`, and the event as `ReceivedEvent<C>`.

## Delivery and timing

### `on` before `lazy`

For each event, every `on` handler runs before any `lazy` handler, whatever order they subscribed in, **across all receivers**. State written synchronously in an `on` handler is already there when the `lazy` handlers run, even when the two live in different receivers.

```ts
const a = createReceiver();
const b = createReceiver();

a.lazy(saved, () => toast(`count: ${state.count}`)); // subscribed first
b.on(saved, ({ payload }) => (state.count = payload));

// the toast shows the new count: every `on` runs before any `lazy`
```

No scheduler is involved. All receivers share one core subscription per event type, which pushes each event to the `on` handlers, then to the `lazy` handlers, in one go. Wire never delivers synchronously from `dispatch`: an event dispatched from inside a handler arrives after the current event has reached all its `on` and `lazy` handlers, so events never interleave.

A handler added while an event is being delivered waits for the next event. A handler removed during delivery is skipped.

The guarantee does not cover asynchronous work. If an `on` handler writes state after a `fetch` or a `setTimeout`, `lazy` handlers run first. Keep `on` for synchronous state updates.

The order holds within one copy of this package. Microfrontends that each bundle their own `@wire/js-adapter` order their handlers independently. Share one copy (for example through import maps or module federation) when the order must hold across them.

### What a receiver sees

A receiver only sees what the sender put in the payload, copied at the moment of dispatch. Another microfrontend cannot read your state, and later changes to your state do not reach copies already sent. Put everything a receiver needs in the payload, and dispatch after your own state is updated.

## Server-side rendering

On the server, the adapter does nothing:

- `createDispatcher` methods and `dispatch` send nothing.
- `on` / `lazy` register nothing and return a no-op unsubscribe.

`@wire/core` keeps its listeners in one registry per JavaScript process. On a Node server, that process renders many requests at once, so an event dispatched while rendering one request would reach listeners of the others.

The adapter treats the environment as a server when there is no `window` and it is not running in a worker. Workers are real Wire contexts, so they work normally. To override detection, pass `server`:

```ts
createReceiver({ server: false });
createDispatcher(counterPageEvents, { server: true });
dispatch(counterPageEvents.increment(), { server: false });
```

Electron renderers have a `window`, so they count as browser contexts.

Dispatch from code that runs in the browser: event handlers, effects (`useEffect`, `onMounted`), or `connectedCallback`. Dispatching during server rendering is harmless, since it does nothing, but it never reaches anyone.

State that comes from Wire events is not in the server-rendered HTML. If the server HTML must show some state, load it the usual way.

## Public API

| Export             | Role                                                         |
| ------------------ | ------------------------------------------------------------ |
| `createDispatcher` | Self-dispatching functions for an event group                |
| `dispatch`         | Sends one event                                              |
| `createReceiver`   | Creates a receiver: `on(...)`, `lazy(...)`, `dispose()`      |
| `Receiver`         | Type of a receiver                                           |
| `EventHandler`     | Type of an `on` / `lazy` handler for a creator               |
| `ReceivedEvent`    | Type of the event a handler receives                         |
| `DispatchOptions`  | `source` and `server` options for emitting                   |
| `EnvOptions`       | `server` option for receivers                                |

Event types (`IWireEvent`, `IWireEventCreator`, `IWireEventGroup`, `SelfDispatchingEvents`) and `isWireEvent` come from `@wire/core`.

## Out of scope

This package sends and receives events. It does not store state.

There are no framework bindings (hooks, composables, stores). The callback API is meant to be wrapped in a few lines where you need it.

`on` and `lazy` will not grow a listen-all form. You always name the events you want to hear.

## Related packages

- [`@wire/core`](/packages/core) — the event bus
- [`@wire/events`](/packages/events) — `eventGroup` / `type` creators (NgRx-shaped, small bundle)
- [`@wire/ngx-adapter`](/packages/ngx-adapter) — the Angular adapter, with the same `on` / `lazy` model
