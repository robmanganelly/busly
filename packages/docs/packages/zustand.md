# `@busly/zustand`

[![npm](https://img.shields.io/npm/v/@busly/zustand)](https://www.npmjs.com/package/@busly/zustand)
[![weekly downloads](https://img.shields.io/npm/dw/@busly/zustand)](https://www.npmjs.com/package/@busly/zustand)
[![monthly downloads](https://img.shields.io/npm/dm/@busly/zustand)](https://www.npmjs.com/package/@busly/zustand)
[![types](https://img.shields.io/npm/types/@busly/zustand)](https://www.npmjs.com/package/@busly/zustand)
[![bundle size](https://img.shields.io/bundlejs/size/@busly/zustand)](https://bundlejs.com/?q=@busly/zustand)

> Reduce Busly events into a Zustand store, as a middleware (`busly`) or on an existing store (`busReducer`). Mirrors `withBusReducer` / `on` from [`@busly/ngrx`](/packages/ngrx).

Guide: [React → Using on Zustand projects](/documentation/usage/react#using-on-zustand-projects).

## Install

```bash
pnpm add @busly/zustand @busly/js @busly/core zustand
```

Peers: [`@busly/js`](/packages/js), `@busly/core` (one copy per page), `zustand` 4+ (types only, nothing bundled). Works with vanilla stores too, no React needed.

## `on`

```ts
function on<State, C extends IBusEventCreator[]>(
  ...args: [...events: C, reducer: CaseReducer<State, C>]
): CaseReducerResult<State, C>;
```

Creates a case reducer: one or more creators, then the reducer. Mirrors `on` from [`@busly/ngrx`](/packages/ngrx).

- At least one creator, otherwise throws.
- Reducer gets `(event, state)` and returns a partial, merged by `setState`.
- Event is a `ReceivedEvent` from `@busly/js`: creator's event plus `source`, `ts`, `v`.

## `busly`

```ts
const busly: <State, Mps, Mcs>(
  initializer: StateCreator<State, Mps, Mcs>,
  ...cases: CaseReducerResult<State, IBusEventCreator[]>[]
) => StateCreator<State, Mps, Mcs>;
```

Middleware. Wires cases at store creation.

```ts
const useCounter = create<{ count: number }>()(
  busly(() => ({ count: 0 }), on(counterEvents.set, ({ payload }) => ({ count: payload }))),
);
```

- Composes with other middleware (`devtools`, `persist`, `subscribeWithSelector`, …).
- Lives as long as the store. No dispose; use `busReducer` for removable wiring.

## `busReducer`

```ts
function busReducer<State>(store: StoreApi<State>, ...cases: CaseReducerResult<State, IBusEventCreator[]>[]): () => void;
```

Applies cases to an existing store (vanilla `createStore` or a `create` hook). Returns a dispose that removes every case it registered.

```ts
const off = busReducer(useCounter, on(counterEvents.set, ({ payload }) => ({ count: payload })));
off();
```

## Behavior

Both `busly` and `busReducer`:

- Listen in the `@busly/js` `on` cohort. `setState` is synchronous → every `@busly/js` `lazy` handler, in any receiver, reads reduced state.
- Run cases in order. Two cases on one type: second sees first's result.
- Order holds within one copy of `@busly/js`. Share it across microfrontends for cross-app order.
- Server → no-op (same detection as `createReceiver`).

## Types

```ts
type CaseReducer<State, C extends IBusEventCreator[]> = (
  event: ReceivedEvent<C[number]>,
  state: State,
) => Partial<State>;

interface CaseReducerResult<State, C extends IBusEventCreator[]> {
  reducer: CaseReducer<State, C>;
  events: C;
}
```

## vs `@busly/ngrx`

| `@busly/ngrx`                              | `@busly/zustand`                                         |
| ------------------------------------------ | -------------------------------------------------------- |
| `withBusReducer(on(...))`                  | `busly(init, on(...))` / `busReducer(store, on(...))`    |
| Reducer returns partial, updater, or array | Reducer returns a partial (gets the state)               |
| `withBusEventHandlers`                     | `@busly/js` `createReceiver().lazy` + `createDispatcher` |
| Torn down with the injector                | Store lifetime (`busly`) / dispose (`busReducer`)        |

## Public API

| Export              | Kind       | Role                                          |
| ------------------- | ---------- | --------------------------------------------- |
| `busly`             | middleware | Case reducers wired at store creation         |
| `busReducer`        | function   | Case reducers on an existing store; dispose   |
| `on`                | function   | Case reducer: creators plus reducer           |
| `CaseReducer`       | type       | Reducer type                                  |
| `CaseReducerResult` | type       | `on(...)` result type                         |
