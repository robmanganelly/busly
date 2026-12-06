# `@busly/ngrx`

[![npm](https://img.shields.io/npm/v/@busly/ngrx)](https://www.npmjs.com/package/@busly/ngrx)
[![weekly downloads](https://img.shields.io/npm/dw/@busly/ngrx)](https://www.npmjs.com/package/@busly/ngrx)
[![monthly downloads](https://img.shields.io/npm/dm/@busly/ngrx)](https://www.npmjs.com/package/@busly/ngrx)
[![types](https://img.shields.io/npm/types/@busly/ngrx)](https://www.npmjs.com/package/@busly/ngrx)
[![bundle size](https://img.shields.io/bundlejs/size/@busly/ngrx)](https://bundlejs.com/?q=@busly/ngrx)

> NgRx SignalStore features for the bus. Mirrors `withReducer` / `on` / `withEventHandlers` from `@ngrx/signals/events`, without depending on it.

## Install

```bash
pnpm add @busly/ngrx @busly/angular @busly/core @ngrx/signals
```

Peers: `@angular/core`, `@ngrx/signals` (core entry only, not `/events`), [`@busly/angular`](/packages/angular), `rxjs`.

## Use

```ts
import { inject } from '@angular/core';
import { signalStore, withState } from '@ngrx/signals';
import { BusEvents } from '@busly/angular';
import { on, withBusEventHandlers, withBusReducer } from '@busly/ngrx';
import { map, switchMap } from 'rxjs';
import { counterEvents } from './counter.events';

export const CounterStore = signalStore(
  withState({ count: 0 }),
  withBusReducer(
    on(counterEvents.set, ({ payload }) => ({ count: payload })),
    on(counterEvents.increment, () => (state) => ({ count: state.count + 1 })),
  ),
  withBusEventHandlers((store, events = inject(BusEvents), api = inject(CounterApi)) => ({
    save$: events.lazy(counterEvents.set).pipe(
      switchMap(() => api.save(store.count())), // reads reduced state
      map((count) => counterEvents.saved(count)), // new event → dispatched on the bus
    ),
  })),
);
```

## Rules

- `withBusReducer` listens with `BusEvents.on`. For each event, reducers run before every `lazy` listener, whatever the feature order.
- In `withBusEventHandlers`, listen with `lazy` for side effects → handlers read reduced state.
- Emitted **new** event (`{ type: string, payload }`, not received from `BusEvents`) → dispatched via `BusDispatcher` → reaches every context.
- Received event passed through (`tap`, `filter`, …) → never re-dispatched. No loop.
- Spread copy of a received event (`{ ...e }`) = new event → dispatched. Same type + spread = loop. Don't.
- Non-events ignored: primitives, objects without `payload`, `[event, config]` tuples (Busly has no scopes).
- Each handler subscribed on its own: error ends only that handler (NgRx: ends all handlers of the feature).
- Handlers torn down when the store's injector is destroyed.

## vs NgRx

| NgRx `@ngrx/signals/events` | `@busly/ngrx` |
| --- | --- |
| `withReducer(on(...))` | `withBusReducer(on(...))` |
| `on(...)`, listen-all with no creators | `on(...)`, ≥1 creator required |
| `withEventHandlers` → NgRx `Dispatcher` | `withBusEventHandlers` → `BusDispatcher` |
| `[event, { scope }]` tuples | not supported |

Don't use NgRx `withReducer` / `withEventHandlers` with Busly: `withReducer` only listens to NgRx `ReducerEvents`; `withEventHandlers` re-dispatches every Busly event passed through into the NgRx bus (Busly events lack NgRx's internal source tag).
