# `@busly/react`

[![npm](https://img.shields.io/npm/v/@busly/react)](https://www.npmjs.com/package/@busly/react)
[![weekly downloads](https://img.shields.io/npm/dw/@busly/react)](https://www.npmjs.com/package/@busly/react)
[![monthly downloads](https://img.shields.io/npm/dm/@busly/react)](https://www.npmjs.com/package/@busly/react)
[![types](https://img.shields.io/npm/types/@busly/react)](https://www.npmjs.com/package/@busly/react)
[![bundle size](https://img.shields.io/bundlejs/size/@busly/react)](https://bundlejs.com/?q=@busly/react)

> React hooks for the Busly event bus (`@busly/core`).

Guide: [React](/documentation/usage/react).

## Install

```bash
pnpm add @busly/react @busly/core
```

Peers: `@busly/core` (one copy per page) and `react` 18+. Built on core only. Marked `'use client'`.

## `useBusDispatch`

```ts
function useBusDispatch<G extends IBusEventGroup>(events: G, options?: EventOptions): SelfDispatchingEvents<G>;
```

One function per creator of the group. Calling it creates the event and dispatches it.

- Memoized on `events` and resolved `source`: stable across renders, safe in deps and `memo` props.
- Methods are plain closures, safe to destructure.
- `source`: `options.source` → nearest `BusProvider` → `'busly-react'`.
- Non-cloneable payload → `DataCloneError`, thrown synchronously.
- Server (render bodies, server actions) → no-op.

Keep groups at module level: an inline literal is a new group, and a new dispatcher, each render.

## `useBusEvent`

```ts
function useBusEvent<C extends IBusEventCreator>(events: C | readonly C[], handler: EventHandler<C>): void;
```

Listens while the component is mounted.

- Subscribes in `useEffect`, unsubscribes on unmount. StrictMode double mount is safe.
- One core subscription per type. Resubscribes only when the **set of types** changes; a new handler or array each render costs nothing.
- Always calls the latest handler.
- Duplicate types → each event delivered once. Empty array → throws.
- Throwing handler doesn't stop others (core runs each in its own microtask).
- Server → registers nothing (effects don't run).

No `on` / `lazy` split: `setState` is async, so cohort order can't make state visible to later handlers. See [One single event handler](/documentation/usage/react#one-single-event-handler-in-pure-react-contexts).

## `BusProvider`

```ts
function BusProvider(props: BusProviderProps): JSX.Element;

interface BusProviderProps extends EventOptions {
  children?: ReactNode;
}
```

Optional. Sets the default `source` for every `useBusDispatch` below it. Value memoized on `source`: consumers re-render only when it changes. Without a provider, `source` is `'busly-react'`.

```tsx
<BusProvider source="checkout-mfe">
  <App />
</BusProvider>
```

## Received event

```ts
type ReceivedEvent<C extends IBusEventCreator> = Envelope<ReturnType<C>['payload']> & ReturnType<C>;
type EventHandler<C extends IBusEventCreator> = (event: ReceivedEvent<C>) => void;
```

Properties: `type`, `payload`, `source`, `ts`, `v`. See [What a receiver gets](/documentation/usage#what-a-receiver-gets).

## Public API

| Export             | Kind      | Role                                          |
| ------------------ | --------- | --------------------------------------------- |
| `useBusDispatch`   | hook      | Self-dispatching functions for an event group |
| `useBusEvent`      | hook      | Listen to event types while mounted           |
| `BusProvider`      | component | Default `source` for its subtree              |
| `BusProviderProps` | type      | Provider props                                |
| `EventHandler`     | type      | Handler for a creator                         |
| `ReceivedEvent`    | type      | Event a handler receives                      |

## Related packages

- [`@busly/core`](/packages/core): the bus
- [`@busly/events`](/packages/events): event creators
- [`@busly/zustand`](/packages/zustand): Zustand reducers
- [`@busly/js`](/packages/js): vanilla adapter, with `on` / `lazy`
