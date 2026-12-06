# `@busly/ngrx`

[![npm](https://img.shields.io/npm/v/@busly/ngrx)](https://www.npmjs.com/package/@busly/ngrx)
[![weekly downloads](https://img.shields.io/npm/dw/@busly/ngrx)](https://www.npmjs.com/package/@busly/ngrx)
[![monthly downloads](https://img.shields.io/npm/dm/@busly/ngrx)](https://www.npmjs.com/package/@busly/ngrx)
[![types](https://img.shields.io/npm/types/@busly/ngrx)](https://www.npmjs.com/package/@busly/ngrx)
[![bundle size](https://img.shields.io/bundlejs/size/@busly/ngrx)](https://bundlejs.com/?q=@busly/ngrx)

> NgRx SignalStore features for the bus. Mirrors `withReducer` / `on` / `withEventHandlers` from `@ngrx/signals/events`, without depending on it.

Guide: [Angular → Using with signalStore](/documentation/usage/angular#using-with-signalstore).

## Install

```bash
pnpm add @busly/ngrx @busly/angular @busly/core @ngrx/signals
```

Peers: `@angular/core`, `@ngrx/signals` (core entry only, not `/events`), [`@busly/angular`](/packages/angular), `rxjs`.

## `on`

```ts
function on<State extends object, C extends IBusEventCreator[]>(
  ...args: [...events: C, reducer: CaseReducer<State, C>]
): CaseReducerResult<State, C>;
```

Creates a case reducer for `withBusReducer`: one or more creators, then the reducer. Mirrors NgRx `on`.

- At least one creator, otherwise throws. No listen-all.
- Reducer gets `(event, state)`, event typed as the union of the creators' events.
- Returns a partial state, a `PartialStateUpdater`, or an array of both.

```ts
on(counterEvents.set, ({ payload }) => ({ count: payload }));
on(counterEvents.increment, () => (state) => ({ count: state.count + 1 }));
on(counterEvents.set, counterEvents.increment, () => [{ dirty: true }]);
```

## `withBusReducer`

```ts
function withBusReducer<State extends object>(
  ...caseReducers: CaseReducerResult<State, IBusEventCreator[]>[]
): SignalStoreFeature<{ state: State; props: {}; methods: {} }, EmptyFeatureResult>;
```

SignalStore feature applying case reducers to Busly events. Mirrors NgRx `withReducer`, listening on the bus instead of `ReducerEvents`.

- Listens with `BusEvents.on` → runs before every `lazy` listener, whatever the feature order.
- Results applied with `patchState`; state read with `getState`, untracked.
- Several case reducers for one type → run in declaration order.
- Never re-dispatches the events it reduces.
- Stops when the store's injector is destroyed.

## `withBusEventHandlers`

```ts
function withBusEventHandlers<Input extends SignalStoreFeatureResult>(
  handlersFactory: (store: HandlersStore<Input>) => Record<string, Observable<unknown>> | Observable<unknown>[],
): SignalStoreFeature<Input, EmptyFeatureResult>;
```

SignalStore feature for side effects. Mirrors NgRx `withEventHandlers`, dispatching on the bus. `store` exposes state signals, props, methods, and is writable with `patchState`. Factory runs in `onInit`, in an injection context (`inject` as default parameters works).

What happens to each emitted value:

| Value                                                | Result                         |
| ---------------------------------------------------- | ------------------------------ |
| New event (`isBusEvent` and not `isBusDelivered`)    | Dispatched via `BusDispatcher` |
| Event received from `BusEvents`, passed through      | Ignored                        |
| Spread copy of a received event                      | New event → dispatched         |
| Primitive, object without `payload`, `[event, config]` tuple | Ignored                |

- Never touches the NgRx `Dispatcher`.
- Spread copy with the same type → loop. Don't.
- Each handler subscribed separately: an error ends that handler only (NgRx ends the whole feature). Error reported through RxJS.
- Handlers torn down with the store's injector.

## Types

```ts
type CaseReducer<State extends object, C extends IBusEventCreator[]> = (
  event: ReturnType<C[number]>,
  state: State,
) => Partial<State> | PartialStateUpdater<State> | Array<Partial<State> | PartialStateUpdater<State>>;

type CaseReducerResult<State extends object, C extends IBusEventCreator[]> = {
  reducer: CaseReducer<State, C>;
  events: C;
};
```

Same shape as NgRx `CaseReducerResult`.

## vs NgRx

| `@ngrx/signals/events`                   | `@busly/ngrx`                             |
| ---------------------------------------- | ----------------------------------------- |
| `withReducer(on(...))`                   | `withBusReducer(on(...))`                 |
| `on(...)`, listen-all without creators   | `on(...)`, ≥1 creator required            |
| `withEventHandlers` → NgRx `Dispatcher`  | `withBusEventHandlers` → `BusDispatcher`  |
| `[event, { scope }]` tuples              | Not supported                             |
| Handler error ends every handler         | Handler error ends that handler           |

Don't use NgRx `withReducer` / `withEventHandlers` with Busly events. `withReducer` never sees them; `withEventHandlers` re-dispatches passed-through Busly events into NgRx (they lack NgRx's internal tag).

## Public API

| Export                 | Kind     | Role                                      |
| ---------------------- | -------- | ----------------------------------------- |
| `on`                   | function | Case reducer: creators plus reducer       |
| `withBusReducer`       | feature  | Applies case reducers to bus events       |
| `withBusEventHandlers` | feature  | Side effects; new events go on the bus    |
| `CaseReducer`          | type     | Reducer type                              |
| `CaseReducerResult`    | type     | `on(...)` result type                     |
