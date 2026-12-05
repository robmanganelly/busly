# `@wire/ngx-adapter`

> Angular adapter for the Wire event bus (`@wire/core`).

## Wire Event Bus

Wire lets you share state across same-origin browsing contexts: microfrontends written in different frameworks, the same framework at different versions, or separate tabs. You can also listen inside a single app, so you are not limited to that cross-context case.

It cannot reach another origin. A page on a different origin cannot send or receive these events.

Payloads must be serializable and clonable. Do not pass functions or other values that cannot be cloned.

## The adapter

`@wire/ngx-adapter` is an ergonomic Angular wrapper around `@wire/core`, for Angular 22. It exposes the bus as injectable services so components and other Angular code can send and receive events without talking to the bus directly.

It is designed to sit comfortably next to NgRx, including NgRx Signals, but it does not depend on NgRx. You can use the adapter on its own.

## Install

```bash
pnpm add @wire/ngx-adapter @wire/core
```

Peers: `@angular/core`, `@angular/common`, `@wire/core`.

## Event Creators

All the adapter needs is this signature:

```ts
type EventCreator = ((payload: any) => { type: string; payload: unknown }) & {
  type: string;
};
```

`@wire/events` and `@ngrx/signals/events` both produce that shape, so the two are interchangeable. If the app already uses NgRx Signals events, keep those creators. Use `@wire/events` when NgRx is not part of the app. You can also write your own creators, as long as they match the signature.

`@wire/events` has no dependencies. Bringing it in costs about 200 bytes, minified and gzipped.

```bash
pnpm add @wire/events
```

## Mental model

The API stays close to `@ngrx/signals` so the two can be used together with little translation. The table is the map.

| Concern                     | Wire                                             | NgRx Signals Events             |
| --------------------------- | ------------------------------------------------ | ------------------------------- |
| Reach                       | Same-origin contexts (microfrontends, tabs)      | This JavaScript context only    |
| Emit                        | `WireDispatcher.dispatch` / `injectWireDispatch` | `Dispatcher` / `injectDispatch` |
| Listen (state / immediate)  | `WireEvents.on(...)`                             | `ReducerEvents.on(...)`         |
| Listen (effects / deferred) | `WireEvents.lazy(...)`                           | `Events.on(...)`                |
| Timing split                | **Two methods on one service**                   | **Two services**                |

NgRx listens through two services: `ReducerEvents` for immediate updates and `Events` for effects. `WireEvents` is one service with the same two jobs as methods. `on` is the immediate listen. `lazy` is the effects listen.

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
import { provideWireDispatcher } from '@wire/ngx-adapter';

bootstrapApplication(App, {
  providers: [provideWireDispatcher({ source: 'shell' })],
});
```

`provideWireDispatcher` also registers `WireDispatcher` with those options. Omit it when defaults are fine.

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
        // deferred cohort — good for side effects
      });
  }
}
```

Notes:

- Pass one or more creators: `on(a, b)` / `lazy(a, b)` merges those streams.
- Empty `on()` / `lazy()` throws , at least one event must be registered.
- Returns a plain `Observable` (not a Subject). Teardown is normal RxJS / `takeUntilDestroyed`.
- For each event, every `on` listener runs before any `lazy` listener, whatever order they subscribed in.
- Listeners for the same event type share one subscription. Unsubscribing the last listener stops it; one listener throwing does not stop the others.
- Read `type` and `payload`. Do not depend on any other properties on the object.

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
    events
      .on(counterPageEvents.set)
      .pipe(tap(({ payload }) => patchState(store, { count: payload }))),

    // effects: deferred Wire cohort — dispatch follow-ups on Wire yourself
    events.lazy(counterPageEvents.increment).pipe(
      switchMap(() => fetch('/api/count').then((r) => r.json())),
      tap((data) => dispatcher.dispatch(counterPageEvents.loadSuccess(data))),
    ),
  ]),
);
```

### Auto-redispatch footgun

`withEventHandlers` will **NgRx-**`dispatch` values that look like NgRx events when your Observable **emits** them (e.g. `map(() => someEvent())`). That hits the **NgRx** bus, not Wire.

For Wire follow-up events, call `WireDispatcher` / `injectWireDispatch` in a `tap` (as above). Do not rely on NgRx’s auto-redispatch path.

## Public API

| Export               | Role                                                |
| -------------------- | --------------------------------------------------- |
| `WireDispatcher`     | `dispatch(event)` sends the event                   |
| `injectWireDispatch` | Self-dispatching helpers for an event group         |
| `provideWireDispatcher`  | Set the `source` label (and provide the dispatcher) |
| `WireEvents`         | `on(...)` / `lazy(...)` listen Observables          |

## Out of scope

This package sends and receives events. It does not store state.

NgRx Signals features are not included. A separate package may add them later.

`on` and `lazy` will not grow a listen-all form. You always name the events you want to hear.

Parent scopes are left out too. The main use case is events that arrive from other browsing contexts, and scoped dispatch would overlap with libraries that already handle boundaries inside one app.

## Related packages

- `@wire/core` — the event bus (peer dependency)
- `@wire/events` — `eventGroup` / `type` creators (NgRx-shaped, small bundle)
