# `@wire/react`

> React hooks for the Wire event bus (`@wire/core`).

Two hooks and an optional provider. Built directly on `@wire/core`, nothing else.

## Install

```bash
pnpm add @wire/react @wire/core
```

Peer dependency: `react` 18 or newer. Event creators: [`@wire/events`](/packages/events), `@ngrx/signals/events`, or your own. Any `((payload) => { type, payload }) & { type }` works.

## Define events

```ts
import { eventGroup, type } from '@wire/events';

export const counterEvents = eventGroup({
  source: 'Counter',
  events: {
    increment: type<void>(),
    set: type<number>(),
  },
});
```

Define groups at module level. Payloads must be structured-cloneable.

## Emit: `useWireDispatch`

```tsx
import { useWireDispatch } from '@wire/react';

function Controls() {
  const counter = useWireDispatch(counterEvents);
  return <button onClick={() => counter.set(42)}>Set</button>;
}
```

- The result is stable while the group and `source` stay the same, so it's safe in deps and `memo` props.
- Methods are plain closures, so it's safe to destructure them: `const { increment } = counter`.
- An inline group literal is a new group on every render, which gives a new dispatcher. Keep groups at module level.

## Listen: `useWireEvent`

```tsx
import { useWireEvent } from '@wire/react';

function Count() {
  const [count, setCount] = useState(0);
  useWireEvent(counterEvents.set, ({ payload }) => setCount(payload));
  useWireEvent([counterEvents.increment, counterEvents.set], (e) => log(e.type, e.source));
  return <span>{count}</span>;
}
```

- Subscribes on mount and unsubscribes on unmount.
- The latest handler is always the one called. Passing a new handler or a new array on each render does **not** resubscribe; only a change in the set of event types does.
- Listing the same type twice delivers each event once. An empty list throws.
- The handler receives the event plus envelope metadata: `type`, `payload`, `source`, `ts`, `v`.
- A throwing handler doesn't stop the others (core runs each handler in its own microtask).
- StrictMode's double mount is safe.

## `source`: `WireProvider`

`source` labels the sender. Set it once for a subtree:

```tsx
import { WireProvider } from '@wire/react';

<WireProvider source="checkout-mfe">
  <App />
</WireProvider>
```

The `source` used is, in order: `useWireDispatch(group, { source })`, then the nearest `WireProvider`, then `'wire-react'`. The provider is optional.

Cost: one `useContext` per `useWireDispatch`. The provider value is memoized on `source`, so consumers only re-render when `source` changes, which in practice is never.

## Why no `on` / `lazy`

`@wire/js` and `@wire/angular` split listeners into `on` (state) and `lazy` (effects): every `on` runs before any `lazy`, so effects see the state `on` wrote. That relies on state writes that take effect right away.

`setState` in React only queues an update, and the new value appears on the next render, after all handlers for the event have run. A `lazy` handler would still read the old state. The order would hold, but the reason for it wouldn't.

React already has the ordering you need:

- **Do side effects from the payload** in the same handler. The event carries the data, so you don't need to read state.
- **Do effects that depend on state** in `useEffect`. It runs after React has applied the update.

```tsx
useWireEvent(cartEvents.added, ({ payload }) => {
  setItems((items) => [...items, payload]); // state
  track('cart_add', payload.id);            // effect, from payload
});
```

For state outside React (Zustand and similar), synchronous writes make `on` / `lazy` useful again. That will be a separate package, `@wire/zustand`.

## Server-side rendering

The package is marked `'use client'`.

- `useWireEvent` registers nothing on the server, because effects don't run there.
- `useWireDispatch` methods do nothing on the server (render bodies, server actions). They use `detectServer` from `@wire/core`.

State that comes from Wire events is not in the server HTML. Load the state the server needs the usual way.

## Public API

| Export              | Role                                              |
| ------------------- | ------------------------------------------------- |
| `useWireDispatch`   | Self-dispatching functions for an event group     |
| `useWireEvent`      | Listen to one or more event types while mounted   |
| `WireProvider`      | Sets the default `source` for its subtree         |
| `WireProviderProps` | Provider props type                               |
| `EventHandler`      | Handler type for a creator                        |
| `ReceivedEvent`     | Event type a handler receives                     |

## Related packages

- [`@wire/core`](/packages/core): the event bus
- [`@wire/events`](/packages/events): event creators
- [`@wire/js`](/packages/js): vanilla adapter, with `on` / `lazy`
