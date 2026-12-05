# `@wire/ngx-adapter`

Angular adapter for the Wire event bus (`@wire/core`). Same-origin microfrontends and multi-tab apps can emit and listen with an API close to `@ngrx/signals/events`, without coupling Wire to SignalStore.

This package is intentionally low-level: **dispatch + listen services only**. It does not ship SignalStore features (`withReducer` / `withEventHandlers` clones). Compose those from `@ngrx/signals` yourself when you want store integration.

## Install

```bash
pnpm add @wire/ngx-adapter @wire/core
```

Peers: `@angular/core`, `@angular/common`, `@wire/core`.

Event creators usually come from `@wire/events` (or any object with the same shape as NgRx Signals event creators: a function plus a `.type` string).

```bash
pnpm add @wire/events
```

## Mental model

| Concern | Wire | NgRx Signals Events |
|--------|------|---------------------|
| Transport | `@wire/core` (BroadcastChannel + local delivery) | In-process Subjects |
| Emit | `WireDispatcher.dispatch` / `injectWireDispatch` | `Dispatcher` / `injectDispatch` |
| Listen (state / immediate) | `WireEvents.on(...)` | `ReducerEvents.on(...)` |
| Listen (effects / deferred) | `WireEvents.lazy(...)` | `Events.on(...)` |
| Timing split | **Two methods on one service** | **Two services** |

NgRx feeds reducers synchronously, then effects on `queueScheduler`. Wire keeps one root `WireEvents` service:

- **`on`** — after core’s delivery microtask, sync fan-out to all `on` subscribers (prefer state updates).
- **`lazy`** — same events, then one `queueScheduler` hop, then fan-out (prefer side effects).

Delivery is owned by core. Remote envelopes never go through `WireDispatcher`; both local and cross-context traffic reach listeners via `subscribe`.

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

Creators are structured-clone friendly values: `{ type, payload }`. Payloads **must** be structured-cloneable — they are posted across contexts.

## Emit

`WireDispatcher` and default options are root-injectable. No provider setup is required for the default `source: 'wire-ngx-adapter'`.

### `WireDispatcher`

```ts
import { inject, Component } from '@angular/core';
import { WireDispatcher } from '@wire/ngx-adapter';
import { counterPageEvents } from './counter.events';

@Component({...})
export class Counter {
  readonly #dispatcher = inject(WireDispatcher);

  increment(): void {
    this.#dispatcher.dispatch(counterPageEvents.increment());
  }

  set(count: number): void {
    this.#dispatcher.dispatch(counterPageEvents.set(count));
  }
}
```

### `injectWireDispatch` (self-dispatching group)

Like NgRx `injectDispatch`:

```ts
import { injectWireDispatch } from '@wire/ngx-adapter';
import { counterPageEvents } from './counter.events';

const dispatch = injectWireDispatch(counterPageEvents);

dispatch.increment();
dispatch.set(42);
```

Optional `{ injector }` when calling outside an injection context.

### Custom `source` (optional)

```ts
import { provideDispatcher } from '@wire/ngx-adapter';

bootstrapApplication(App, {
  providers: [provideDispatcher({ source: 'shell' })],
});
```

`provideDispatcher` also registers `WireDispatcher` with those options. Omit it when defaults are fine.

## Listen

```ts
import { inject, Component } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { WireEvents } from '@wire/ngx-adapter';
import { counterPageEvents } from './counter.events';

@Component({...})
export class CounterListener {
  readonly #events = inject(WireEvents);

  constructor() {
    this.#events
      .on(counterPageEvents.set)
      .pipe(takeUntilDestroyed())
      .subscribe(({ payload }) => {
        // immediate cohort — good for applying state
      });

    this.#events
      .lazy(counterPageEvents.set)
      .pipe(takeUntilDestroyed())
      .subscribe(({ payload }) => {
        // deferred cohort (queueScheduler) — good for side effects
      });
  }
}
```

Notes:

- Pass one or more creators: `on(a, b)` / `lazy(a, b)` merges those streams.
- Empty `on()` / `lazy()` throws (no listen-all in v1).
- Returns a plain `Observable` (not a Subject). Teardown is normal RxJS / `takeUntilDestroyed`.
- Per event type, listeners share one core subscription (ref-counted). `lazy` reuses the `on` stream so there is one deferred schedule per type, not per subscriber.
- A throw in one subscriber does not tear down other listeners or the core bridge.
- Runtime envelopes may include core fields (`v`, `ts`, `source`, …) beyond `{ type, payload }`.

## Optional: SignalStore without Wire store features

Wire does **not** provide `withWireReducer` / `withWireEventHandlers`. NgRx’s `withReducer` is hardcoded to `ReducerEvents`, so it cannot listen to Wire.

Use NgRx `withEventHandlers` and inject `WireEvents`:

```ts
import { signalStore, withState, patchState } from '@ngrx/signals';
import { withEventHandlers } from '@ngrx/signals/events';
import { inject } from '@angular/core';
import { tap, switchMap } from 'rxjs';
import { WireEvents, WireDispatcher } from '@wire/ngx-adapter';
import { counterPageEvents } from './counter.events';

export const CounterStore = signalStore(
  withState({ count: 0 }),
  withEventHandlers((store, events = inject(WireEvents), dispatcher = inject(WireDispatcher)) => [
    // state: immediate Wire cohort
    events.on(counterPageEvents.set).pipe(
      tap(({ payload }) => patchState(store, { count: payload })),
    ),

    // effects: deferred Wire cohort — dispatch follow-ups on Wire yourself
    events.lazy(counterPageEvents.increment).pipe(
      switchMap(() => fetch('/api/count').then((r) => r.json())),
      tap((data) => dispatcher.dispatch(counterPageEvents.loadSuccess(data))),
    ),
  ]),
);
```

### Auto-redispatch footgun

`withEventHandlers` will **NgRx-`dispatch`** values that look like NgRx events when your Observable **emits** them (e.g. `map(() => someEvent())`). That hits the **NgRx** bus, not Wire.

For Wire follow-up events, call `WireDispatcher` / `injectWireDispatch` in a `tap` (as above). Do not rely on NgRx’s auto-redispatch path.

## Public API

| Export | Role |
|--------|------|
| `WireDispatcher` | `dispatch(event)` → `@wire/core` `emit` |
| `injectWireDispatch` | Self-dispatching helpers for an event group |
| `provideDispatcher` | Override envelope `source` (+ provide dispatcher) |
| `WireEvents` | `on(...)` / `lazy(...)` listen Observables |

## Out of scope (this package)

- SignalStore features (`withReducer`, case-reducer `on`, etc.)
- Hierarchical / parent-injector event scopes (Wire transport is process-global per context)
- Listen-all (`on()` with no creators)
- Framework adapters for React/Vue (separate packages)

## Related packages

- `@wire/core` — bus, envelope, `emit` / `subscribe`
- `@wire/events` — `eventGroup` / `type` creators (NgRx-shaped, small bundle)
