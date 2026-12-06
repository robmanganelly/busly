# Creating your own adapters

An adapter maps `@busly/core` onto a framework's own patterns: hooks, signals, stores, DI. Official adapters are built this way; yours can be too.

Two starting points:

- **Wrap [`@busly/js`](/packages/js).** Few lines, keeps `on` / `lazy` ordering, server detection, error isolation. Right choice most of the time.
- **Build on [`@busly/core`](/packages/core).** Full control. You own the rules below.

## What core gives you

```ts
import {
  emit,          // (type, payload, { source }?) => void
  subscribe,     // (type, handler) => unsubscribe
  detectServer,  // () => boolean
  isBusEvent,    // value is { type: string; payload }
} from '@busly/core';

import type {
  Envelope,              // { v, type, payload, ts, source }
  EventOptions,          // { source?: string }
  EnvOptions,            // { server?: boolean }
  IBusEvent,             // { type: string; payload: T }
  IBusEventCreator,      // ((payload) => IBusEvent) & { type: string }
  IBusEventGroup,        // Record<string, IBusEventCreator>
  SelfDispatchingEvents, // group → one typed function per event
  SubscriptionHandler,   // (envelope: Envelope<K>) => void
} from '@busly/core';
```

Use the structural types. Adapters never need to import an event library: any creator with the right shape works.

## Rules every adapter must follow

1. **Do nothing on the server.** Core's registry is per process; on Node, events would leak between requests. Skip `emit` and `subscribe` when `detectServer()` is true (or the framework's own check, e.g. Angular `isPlatformServer`). Accept `EnvOptions` to let users override.
2. **Require at least one event.** No listen-all. Throw on an empty list.
3. **Dedupe types.** Listening to `[a, a]`, or two creators with one type string, delivers each event once.
4. **Isolate errors.** One handler throwing must not stop the others. Report it (re-throw in a microtask, framework error handler) instead of swallowing.
5. **Always return cleanup.** Every listen returns an unsubscribe, or binds to the framework's lifecycle.
6. **Default `source`.** Pick a recognizable default (`'busly-vue'`) and let users override it.
7. **Treat core as a peer dependency.** One copy per page, shared by every microfrontend.

## Wrapping `@busly/js`

A Vue composable set, mirroring `@busly/react`:

```ts
// busly-vue.ts
import { onScopeDispose } from 'vue';
import { createDispatcher, createReceiver, type EventHandler } from '@busly/js';
import type { IBusEventCreator, IBusEventGroup } from '@busly/core';

export function useBusDispatch<G extends IBusEventGroup>(group: G, source = 'busly-vue') {
  return createDispatcher(group, { source });
}

export function useBusOn<C extends IBusEventCreator>(events: C | readonly C[], handler: EventHandler<C>) {
  const receiver = createReceiver();
  receiver.on(events, handler);
  onScopeDispose(() => receiver.dispose());
}

export function useBusLazy<C extends IBusEventCreator>(events: C | readonly C[], handler: EventHandler<C>) {
  const receiver = createReceiver();
  receiver.lazy(events, handler);
  onScopeDispose(() => receiver.dispose());
}
```

Rules 1–5 come from `@busly/js`. Ordering spans every receiver in the app.

## Building on `@busly/core`

### Dispatching

```ts
import { detectServer, emit, type EnvOptions, type EventOptions, type IBusEventGroup, type SelfDispatchingEvents } from '@busly/core';

export function createDispatcher<G extends IBusEventGroup>(
  group: G,
  options?: EventOptions & EnvOptions,
): SelfDispatchingEvents<G> {
  const server = options?.server ?? detectServer();
  const source = options?.source ?? 'busly-solid';
  const out: Record<string, (payload?: unknown) => void> = {};

  for (const [name, creator] of Object.entries(group)) {
    out[name] = (payload) => {
      if (server) return;
      const event = creator(payload);
      emit(event.type, event.payload, { source });
    };
  }
  return out as SelfDispatchingEvents<G>;
}
```

`emit` clones the payload first and throws `DataCloneError` if it can't. Let it propagate: the caller passed a bad payload.

### Listening

`subscribe(type, handler)` registers one handler per type. Core runs each handler in its own microtask, so a throwing handler never stops the others.

```ts
import { detectServer, subscribe, type Envelope, type IBusEventCreator } from '@busly/core';

export function listen(events: readonly IBusEventCreator[], handler: (event: Envelope) => void): () => void {
  if (events.length === 0) throw new Error('listen() requires at least one event creator');
  if (detectServer()) return () => {};

  const types = [...new Set(events.map((e) => e.type))];
  const offs = types.map((type) => subscribe(type, handler));
  return () => offs.forEach((off) => off());
}
```

Enough for a single-cohort adapter, like `@busly/react`.

### Adding `on` / `lazy`

Ordering can't come from subscription order: core delivers to handlers in microtasks of their own. It comes from **one core subscription per event type** that pushes to `on` handlers, then `lazy` handlers, in one go. Official adapters call it a bridge.

```ts
import { subscribe, type Envelope } from '@busly/core';

type Handler = (event: Envelope) => void;

interface Bridge {
  on: Set<Handler>;
  lazy: Set<Handler>;
  off: () => void;
}

// module level: ONE bridge per type for the whole adapter
const bridges = new Map<string, Bridge>();

function run(handlers: Set<Handler>, event: Envelope) {
  for (const handler of [...handlers]) {   // snapshot: added mid-delivery → next event
    if (!handlers.has(handler)) continue;  // removed mid-delivery → skip
    try {
      handler(event);
    } catch (err) {
      queueMicrotask(() => { throw err; }); // isolate, still report
    }
  }
}

function bridgeFor(type: string): Bridge {
  let bridge = bridges.get(type);
  if (!bridge) {
    const on = new Set<Handler>();
    const lazy = new Set<Handler>();
    const off = subscribe(type, (event) => {
      run(on, event);
      run(lazy, event);
    });
    bridge = { on, lazy, off };
    bridges.set(type, bridge);
  }
  return bridge;
}

export function listen(cohort: 'on' | 'lazy', type: string, handler: Handler): () => void {
  const bridge = bridgeFor(type);
  const own: Handler = (event) => handler(event); // same handler twice → two subscriptions
  bridge[cohort].add(own);

  return () => {
    bridge[cohort].delete(own);
    if (bridge.on.size + bridge.lazy.size === 0 && bridges.get(type) === bridge) {
      bridge.off(); // last handler gone → release core subscription
      bridges.delete(type);
    }
  };
}
```

Key points:

- **One bridge per type, shared.** Two bridges for one type = two independent pushers = no order between them.
- **Push synchronously.** No scheduler between `on` and `lazy`; otherwise async work can slip in.
- **Snapshot handler sets** before running.
- Order holds within one copy of your adapter. Document it.

`@busly/angular` does the same with two RxJS `Subject`s per type and a ref-count across both cohorts.

### Passing events back to the bus

Store integrations that dispatch handler results (like `withBusEventHandlers` in `@busly/ngrx`) must not re-dispatch events they received, or they loop. Mark delivered events and check the mark before dispatching:

```ts
const delivered = new WeakSet<object>();

// in the bridge: one marked object per event, shared by both cohorts
const off = subscribe(type, (envelope) => {
  delivered.add(envelope);
  run(on, envelope);
  run(lazy, envelope);
});

// when a handler emits a value
if (isBusEvent(value) && !delivered.has(value)) {
  dispatch(value);
}
```

`@busly/angular` exports its mark as `isBusDelivered`.

## Checklist

- [ ] No-op on the server, `EnvOptions` override.
- [ ] Empty event list throws.
- [ ] Types deduped.
- [ ] Handler errors isolated and reported.
- [ ] Every listen has cleanup, tied to the framework's lifecycle where possible.
- [ ] Default `source`, overridable.
- [ ] `@busly/core` as peer dependency.
- [ ] If `on` / `lazy`: one bridge per type, synchronous push, snapshot sets.
- [ ] If dispatching handler results: delivered events never re-dispatched.
