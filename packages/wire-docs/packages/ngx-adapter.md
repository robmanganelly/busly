# `@wire/ngx-adapter`

> Angular adapter for the Wire event bus (`@wire/core`).

## Wire Event Bus

Wire lets you share state across same-origin browsing contexts: microfrontends written in different frameworks, the same framework at different versions, or separate tabs. You can also listen inside a single app, so you are not limited to that cross-context case.

It cannot reach another origin. A page on a different origin cannot send or receive these events.

Payloads must be serializable and clonable. Do not pass functions or other values that cannot be cloned. `dispatch` throws a `DataCloneError` for those, and the event is not delivered anywhere.

Same origin is trusted. Any script on your origin can send Wire events, just as it can read your storage or call your APIs. Wire checks that incoming messages are well-formed envelopes so it doesn't pick up other libraries' messages by accident, but that is not a security boundary.

## The adapter

`@wire/ngx-adapter` is an ergonomic Angular wrapper around `@wire/core`, for Angular 22. It exposes the bus as injectable services so components and other Angular code can send and receive events without talking to the bus directly.

It is designed to sit comfortably next to NgRx, including NgRx Signals, but it does not depend on NgRx. You can use the adapter on its own. For SignalStore integration, use [`@wire/ngx-signals`](#signalstore-integration).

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
- Listeners in this app receive the same event object. Treat it as read-only: a listener that mutates `payload` changes it for the listeners after it.
- If the last listener for an event type unsubscribes and a new one subscribes in the same tick, an event already on its way for that type is dropped.

## Delivery and timing

### `on` before `lazy`

For each event, every `on` listener runs before any `lazy` listener, whatever order they subscribed in. State written synchronously in an `on` listener (`patchState`, `signal.set`) is already there when the `lazy` listeners run.

No scheduler is involved. The adapter pushes each event to the `on` listeners, then to the `lazy` listeners, in one go. Wire never delivers synchronously from `dispatch`: an event dispatched from inside a listener arrives after the current event has reached all its `on` and `lazy` listeners, so events never interleave.

The guarantee does not cover asynchronous work. If an `on` listener writes state after an HTTP call or a `delay`, `lazy` listeners run first. Keep `on` for synchronous state updates, as with NgRx reducers.

The order holds within one `WireEvents` instance. Separate Angular apps on the same page each have their own.

### What a receiver sees

A receiver only sees what the sender put in the payload, copied at the moment of dispatch. Another microfrontend cannot read your store, and later changes to your state do not reach copies already sent. Put everything a receiver needs in the payload, and dispatch after your own state is updated.

## SignalStore integration

Use [`@wire/ngx-signals`](/packages/ngx-signals). It mirrors NgRx's `withReducer`, `on` and `withEventHandlers` on the Wire bus, without depending on `@ngrx/signals/events`:

```ts
import { inject } from '@angular/core';
import { signalStore, withState } from '@ngrx/signals';
import { WireEvents } from '@wire/ngx-adapter';
import { on, withWireEventHandlers, withWireReducer } from '@wire/ngx-signals';
import { map, switchMap } from 'rxjs';
import { counterPageEvents } from './counter.events';

export const CounterStore = signalStore(
  withState({ count: 0 }),
  withWireReducer(on(counterPageEvents.set, ({ payload }) => ({ count: payload }))),
  withWireEventHandlers((store, events = inject(WireEvents)) => ({
    load$: events.lazy(counterPageEvents.increment).pipe(
      switchMap(() => fetch('/api/count').then((r) => r.json())),
      map((data) => counterPageEvents.loadSuccess(data)), // dispatched on Wire
    ),
  })),
);
```

### Don't use NgRx's own features with Wire

- `withReducer` only listens to NgRx `ReducerEvents`. It never sees Wire events.
- `withEventHandlers` dispatches to the NgRx bus every value your handler emits that looks like an event, unless it carries an internal NgRx tag. Wire events don't carry that tag, so a handler that passes a Wire event through (`events.on(x).pipe(tap(...))`) re-dispatches every Wire event into NgRx. If both buses use the same event types, NgRx reducers run twice, and a handler that forwards NgRx events to Wire can loop.

`@wire/ngx-signals` uses its own delivery mark (`isWireDelivered`) to tell a passed-through event from a new one, and dispatches new events on Wire only.

## Server-side rendering

On the server, the adapter does nothing:

- `WireDispatcher.dispatch` and `injectWireDispatch` send nothing.
- `WireEvents.on` / `lazy` return an Observable that completes immediately.

`@wire/core` keeps its listeners in one registry per JavaScript process. On a Node server, that process renders many requests at once, so an event dispatched while rendering one request would reach listeners of the others.

### Dispatch from the browser

Wire events are for live communication in the browser. Dispatch them from code that runs there:

- `afterNextRender` / `afterEveryRender` callbacks, which never run on the server.
- Template event handlers, such as `(click)`.

```ts
@Component({...})
export class Shell {
  readonly #dispatch = injectWireDispatch(shellEvents);

  constructor() {
    afterNextRender(() => this.#dispatch.ready());
  }
}
```

A `dispatch` in a constructor also works, since it does nothing on the server and runs normally in the browser, but `afterNextRender` makes the intent clear.

### Hydration needs nothing special

State that comes from Wire events is not in the server-rendered HTML. The server renders the initial state, the browser hydrates, and Wire events update the state from there.

If the server HTML must show some state, don't get it from Wire events. Load it the usual way: resolvers, initial store state, or an HTTP call during rendering.

## Zone-based apps

Zoneless apps, the Angular 22 default, need nothing.

With zone.js, an event dispatched on the same page by code outside Angular, such as a microfrontend in another framework sharing `@wire/core`, reaches your listeners outside the Angular zone, so change detection may not run. Wrap the work in `NgZone.run` there, or update signals, which schedule change detection themselves.

## Public API

| Export               | Role                                                |
| -------------------- | --------------------------------------------------- |
| `WireDispatcher`     | `dispatch(event)` sends the event                   |
| `injectWireDispatch` | Self-dispatching helpers for an event group         |
| `provideWireDispatcher` | Set the `source` label (and provide the dispatcher) |
| `WireEvents`         | `on(...)` / `lazy(...)` listen Observables          |
| `isWireDelivered`    | `true` for event objects handed out by `WireEvents` |

Event types (`IWireEvent`, `IWireEventCreator`, `IWireEventGroup`, `SelfDispatchingEvents`) and `isWireEvent` come from `@wire/core`.

## Out of scope

This package sends and receives events. It does not store state.

NgRx Signals features are not included here. They live in [`@wire/ngx-signals`](/packages/ngx-signals).

`on` and `lazy` will not grow a listen-all form. You always name the events you want to hear.

Parent scopes are left out too. The main use case is events that arrive from other browsing contexts, and scoped dispatch would overlap with libraries that already handle boundaries inside one app.

## Related packages

- [`@wire/core`](/packages/core) — the event bus (peer dependency)
- [`@wire/events`](/packages/events) — `eventGroup` / `type` creators (NgRx-shaped, small bundle)
- [`@wire/ngx-signals`](/packages/ngx-signals) — SignalStore features: `withWireReducer`, `on`, `withWireEventHandlers`
