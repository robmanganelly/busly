# `@busly/zustand`

[![npm](https://img.shields.io/npm/v/@busly/zustand)](https://www.npmjs.com/package/@busly/zustand)
[![weekly downloads](https://img.shields.io/npm/dw/@busly/zustand)](https://www.npmjs.com/package/@busly/zustand)
[![monthly downloads](https://img.shields.io/npm/dm/@busly/zustand)](https://www.npmjs.com/package/@busly/zustand)
[![types](https://img.shields.io/npm/types/@busly/zustand)](https://www.npmjs.com/package/@busly/zustand)
[![bundle size](https://img.shields.io/bundlejs/size/@busly/zustand)](https://bundlejs.com/?q=@busly/zustand)

> Reduce Busly events into a Zustand store, as a middleware (`busly`) or on an existing store (`busReducer`). Mirrors `withBusReducer` / `on` from [`@busly/ngrx`](/packages/ngrx).

## Install

```bash
pnpm add @busly/zustand @busly/js @busly/core zustand
```

Peer dependencies: [`@busly/js`](/packages/js), `@busly/core` (one copy per page, shared by every microfrontend), and `zustand` 4 or newer (types only, nothing from it is bundled).

## Use

```ts
import { create } from 'zustand';
import { createDispatcher, createReceiver } from '@busly/js';
import { on, busly, busReducer } from '@busly/zustand';
import { counterEvents } from './counter.events';

const counter = createDispatcher(counterEvents);

// state: reducers run in the `on` cohort
export const useCounter = create<{ count: number; set: (n: number) => void }>()(
  busly(
    () => ({
      count: 0,
      set: (n) => counter.set(n), // no set(): the event updates every context, this one too
    }),
    on(counterEvents.set, ({ payload }) => ({ count: payload })),
    on(counterEvents.increment, (_event, state) => ({ count: state.count + 1 })),
  ),
);

// effects: `lazy` cohort, reads reduced state
createReceiver().lazy(counterEvents.set, async () => {
  await api.save(useCounter.getState().count);
  counter.saved();
});
```

`busly` composes with other middleware (`devtools`, `persist`, `subscribeWithSelector`, …) like any Zustand middleware.

### Existing store: `busReducer`

Same cases, applied to a store that already exists (vanilla `createStore` or a hook from `create`). It returns a dispose function:

```ts
const off = busReducer(useCounter, on(counterEvents.set, ({ payload }) => ({ count: payload })));
off(); // removes every case it registered
```

In components, read the store as usual: `useCounter((s) => s.count)`. To dispatch from components, use [`@busly/react`](/packages/react) `useBusDispatch` or `@busly/js` `createDispatcher`.

## Rules

- **The reducer** gets `(event, state)` and returns a partial. `setState` merges it in.
- **The event** is the creator's event plus envelope metadata (`source`, `ts`, `v`). It is typed from the creators.
- **Cases run in order.** Two cases for the same event type each see the result of the previous one.
- **Reducers run in the `@busly/js` `on` cohort, and Zustand's `setState` is synchronous.** So every `lazy` handler, in any receiver and whatever order it subscribed in, reads the reduced state. Unlike React `useState`, this is where `on` / `lazy` pays off.
- **The order only holds within one copy of `@busly/js`.** Microfrontends must share that copy, through module federation or import maps, for the order to hold across them.
- **`on` requires at least one creator.** Busly has no listen-all.
- **Actions that dispatch instead of calling `set`** keep every context in sync through one path. Local state changes one microtask later.
- **`busly` lives as long as the store** and has no dispose. Use `busReducer` when you need to remove the wiring.
- **On the server it does nothing**, using the same detection as `createReceiver`. Store state from Busly events isn't in the server HTML.

## Public API

| Export              | Role                                                     |
| ------------------- | -------------------------------------------------------- |
| `busly`              | Middleware: case reducers wired at store creation        |
| `busReducer`       | Applies case reducers to an existing store; returns dispose |
| `on`                | Creates a case reducer: events plus reducer              |
| `CaseReducer`       | Reducer type                                             |
| `CaseReducerResult` | `on(...)` result type                                    |

## vs `@busly/ngrx`

| `@busly/ngrx`                                 | `@busly/zustand`                                 |
| -------------------------------------------- | ----------------------------------------------- |
| `withBusReducer(on(...))`                   | `busly(init, on(...))` / `busReducer(store, on(...))` |
| Reducer returns partial, updater, or array   | Reducer returns a partial (it gets the state)   |
| `withBusEventHandlers`                      | `@busly/js` `createReceiver().lazy` + `createDispatcher` |
| Torn down with the injector                  | Store lifetime (`busly`) / returns dispose (`busReducer`) |
