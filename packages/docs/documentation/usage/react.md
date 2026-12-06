# React

React uses [`@busly/react`](/packages/react): two hooks and an optional provider. Zustand integration lives in [`@busly/zustand`](/packages/zustand).

## Installation

::: code-group

```bash [pnpm]
pnpm add @busly/react @busly/core @busly/events
```

```bash [npm]
npm install @busly/react @busly/core @busly/events
```

```bash [bun]
bun add @busly/react @busly/core @busly/events
```

:::

Zustand projects: add `@busly/zustand` and `@busly/js` (see [Using on Zustand projects](#using-on-zustand-projects)):

::: code-group

```bash [pnpm]
pnpm add @busly/react @busly/core @busly/events @busly/zustand @busly/js
```

```bash [npm]
npm install @busly/react @busly/core @busly/events @busly/zustand @busly/js
```

```bash [bun]
bun add @busly/react @busly/core @busly/events @busly/zustand @busly/js
```

:::

React 18 or newer. Examples use a `counterEvents` group defined at module level:

```ts
import { eventGroup, type } from '@busly/events';

export const counterEvents = eventGroup({
  source: 'Counter',
  events: {
    increment: type<void>(),
    set: type<number>(),
    saved: type<number>(),
  },
});
```

## Dispatching events in React

`useBusDispatch` returns one function per event of the group:

```tsx
import { useBusDispatch } from '@busly/react';
import { counterEvents } from './counter.events';

export function Controls() {
  const counter = useBusDispatch(counterEvents);

  return (
    <>
      <button onClick={() => counter.increment()}>+1</button>
      <button onClick={() => counter.set(0)}>Reset</button>
    </>
  );
}
```

- Stable while group and `source` stay the same: safe in deps arrays and `memo` props.
- Methods are closures, safe to destructure: `const { increment } = counter`.
- Wrap in an arrow for `onClick`: passed directly, the React event becomes the payload and fails to clone.
- Inline group literal = new group each render = new dispatcher. Keep groups at module level.

### Source

Default `source`: `'busly-react'`. Set it for a subtree with `BusProvider`:

```tsx
import { BusProvider } from '@busly/react';

createRoot(el).render(
  <BusProvider source="checkout-mfe">
    <App />
  </BusProvider>,
);
```

Or per hook: `useBusDispatch(counterEvents, { source: 'cart-widget' })`.

Precedence: hook option → nearest `BusProvider` → `'busly-react'`.

## Listening to events in React

`useBusEvent` subscribes while the component is mounted:

```tsx
import { useState } from 'react';
import { useBusEvent } from '@busly/react';

export function Count() {
  const [count, setCount] = useState(0);

  useBusEvent(counterEvents.set, ({ payload }) => setCount(payload));
  useBusEvent(counterEvents.increment, () => setCount((n) => n + 1));

  return <span>{count}</span>;
}
```

### Several events

```tsx
useBusEvent([counterEvents.increment, counterEvents.set], (event) => {
  log(event.type, event.source, event.ts);
});
```

Empty array throws. Same type twice → delivered once.

### Behavior

- Subscribes on mount, unsubscribes on unmount. StrictMode double mount is safe.
- Latest handler is always called. New handler or new array each render → no resubscribe. Only a change in the set of event types resubscribes.
- Handler closes over fresh props and state, no `useCallback` needed.
- Throwing handler doesn't stop others.

## One single event handler in pure React contexts

`@busly/react` has no `on` / `lazy`. `setState` only queues an update; new state shows on the next render, after every handler for the event ran. A `lazy` handler would still read old state. The order would hold, its purpose wouldn't.

React already gives the ordering you need. One handler per event:

- **Side effects from the payload**: same handler. Event carries the data.
- **Side effects that depend on state**: `useEffect` on that state. Runs after React applied the update.

```tsx
function Cart() {
  const [items, setItems] = useState<Item[]>([]);

  useBusEvent(cartEvents.added, ({ payload }) => {
    setItems((list) => [...list, payload]); // state
    track('cart_add', payload.id);           // effect, from payload
  });

  useEffect(() => {
    localStorage.setItem('cart-size', String(items.length)); // effect, from state
  }, [items.length]);

  return <CartList items={items} />;
}
```

State outside React with synchronous writes (Zustand, signals, plain objects) makes `on` / `lazy` useful again → next section.

## Using on Zustand projects

[`@busly/zustand`](/packages/zustand) reduces Busly events into a Zustand store.

::: code-group

```bash [pnpm]
pnpm add @busly/zustand @busly/js @busly/core zustand
```

```bash [npm]
npm install @busly/zustand @busly/js @busly/core zustand
```

```bash [bun]
bun add @busly/zustand @busly/js @busly/core zustand
```

:::

### Middleware: `busly`

Store and event wiring in one expression:

```ts
import { create } from 'zustand';
import { createDispatcher } from '@busly/js';
import { busly, on } from '@busly/zustand';
import { counterEvents } from './counter.events';

const counter = createDispatcher(counterEvents);

interface CounterState {
  count: number;
  set: (n: number) => void;
  increment: () => void;
}

export const useCounter = create<CounterState>()(
  busly(
    () => ({
      count: 0,
      // actions dispatch instead of calling set(): one path updates every context, this one too
      set: (n) => counter.set(n),
      increment: () => counter.increment(),
    }),
    on(counterEvents.set, ({ payload }) => ({ count: payload })),
    on(counterEvents.increment, (_event, state) => ({ count: state.count + 1 })),
  ),
);
```

Components read the store as usual:

```tsx
function Count() {
  const count = useCounter((s) => s.count);
  const increment = useCounter((s) => s.increment);
  return <button onClick={increment}>{count}</button>;
}
```

- Reducer gets `(event, state)`, returns a partial. `setState` merges it.
- Cases run in order. Two cases on one type: second sees first's result.
- Composes with `devtools`, `persist`, `subscribeWithSelector`, like any middleware.
- Lives as long as the store. No dispose.
- Dispatching actions update local state one microtask later.

### Existing store: `busReducer`

Apply cases to a store you already have (`create` hook or vanilla `createStore`). Returns a dispose:

```ts
import { busReducer, on } from '@busly/zustand';

const off = busReducer(
  useCounter,
  on(counterEvents.set, ({ payload }) => ({ count: payload })),
);

off(); // removes every case it registered
```

Use it when the wiring must be removable, or the store comes from code you don't own.

## The on / lazy event handlers in React with Zustand

Zustand reducers run in the `@busly/js` `on` cohort and `setState` is synchronous. So any `@busly/js` `lazy` handler reads the reduced store, whatever order it subscribed in:

```ts
import { createDispatcher, createReceiver } from '@busly/js';

const counter = createDispatcher(counterEvents);

// effects: lazy cohort, module level or in a component effect
createReceiver().lazy(counterEvents.set, async () => {
  const count = useCounter.getState().count; // already reduced
  await api.save(count);
  counter.saved(count);
});
```

Inside a component, tie the receiver to the effect:

```tsx
useEffect(() => {
  const receiver = createReceiver();
  receiver.lazy(counterEvents.set, () => toast(`Count: ${useCounter.getState().count}`));
  return () => receiver.dispose();
}, []);
```

Summary:

| Need                                  | Use                                              |
| ------------------------------------- | ------------------------------------------------ |
| State in a Zustand store              | `busly` / `busReducer` + `on`                    |
| Effects reading reduced store state   | `@busly/js` `createReceiver().lazy`              |
| Dispatch from components              | `useBusDispatch` or `@busly/js` `createDispatcher` |
| Component-local state                 | `useBusEvent` + `useState`                       |

Order holds within one copy of `@busly/js`. Microfrontends must share it (module federation, import maps) for the order to hold across them.

## Server-side rendering

The package is marked `'use client'`.

- `useBusEvent` registers nothing on the server: effects don't run there.
- `useBusDispatch` functions do nothing on the server (render bodies, server actions).
- `busly` / `busReducer` do nothing on the server.

Store state from Busly events is not in server HTML. Load server-rendered state the usual way.
