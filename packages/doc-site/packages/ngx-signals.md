# `@wire/ngx-signals`

> NgRx SignalStore features for the Wire bus. Mirrors `withReducer` / `on` / `withEventHandlers` from `@ngrx/signals/events`, without depending on it.

## Install

```bash
pnpm add @wire/ngx-signals @wire/ngx-adapter @wire/core @ngrx/signals
```

Peers: `@angular/core`, `@ngrx/signals` (core entry only, not `/events`), [`@wire/ngx-adapter`](/packages/ngx-adapter), `rxjs`.

## Use

```ts
import { inject } from '@angular/core';
import { signalStore, withState } from '@ngrx/signals';
import { WireEvents } from '@wire/ngx-adapter';
import { on, withWireEventHandlers, withWireReducer } from '@wire/ngx-signals';
import { map, switchMap } from 'rxjs';
import { counterEvents } from './counter.events';

export const CounterStore = signalStore(
  withState({ count: 0 }),
  withWireReducer(
    on(counterEvents.set, ({ payload }) => ({ count: payload })),
    on(counterEvents.increment, () => (state) => ({ count: state.count + 1 })),
  ),
  withWireEventHandlers((store, events = inject(WireEvents), api = inject(CounterApi)) => ({
    save$: events.lazy(counterEvents.set).pipe(
      switchMap(() => api.save(store.count())), // reads reduced state
      map((count) => counterEvents.saved(count)), // new event → dispatched on Wire
    ),
  })),
);
```

## Rules

- `withWireReducer` listens with `WireEvents.on`. For each event, reducers run before every `lazy` listener, whatever the feature order.
- In `withWireEventHandlers`, listen with `lazy` for side effects → handlers read reduced state.
- Emitted **new** event (`{ type: string, payload }`, not received from `WireEvents`) → dispatched via `WireDispatcher` → reaches every context.
- Received event passed through (`tap`, `filter`, …) → never re-dispatched. No loop.
- Spread copy of a received event (`{ ...e }`) = new event → dispatched. Same type + spread = loop. Don't.
- Non-events ignored: primitives, objects without `payload`, `[event, config]` tuples (Wire has no scopes).
- Each handler subscribed on its own: error ends only that handler (NgRx: ends all handlers of the feature).
- Handlers torn down when the store's injector is destroyed.

## vs NgRx

| NgRx `@ngrx/signals/events` | `@wire/ngx-signals` |
| --- | --- |
| `withReducer(on(...))` | `withWireReducer(on(...))` |
| `on(...)`, listen-all with no creators | `on(...)`, ≥1 creator required |
| `withEventHandlers` → NgRx `Dispatcher` | `withWireEventHandlers` → `WireDispatcher` |
| `[event, { scope }]` tuples | not supported |

Don't use NgRx `withReducer` / `withEventHandlers` with Wire: `withReducer` only listens to NgRx `ReducerEvents`; `withEventHandlers` re-dispatches every Wire event passed through into the NgRx bus (Wire events lack NgRx's internal source tag).
