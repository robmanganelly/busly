# Angular

Angular uses [`@busly/angular`](/packages/angular): injectable services, RxJS Observables, API close to `@ngrx/signals/events`. SignalStore integration lives in [`@busly/ngrx`](/packages/ngrx).

## Installation

::: code-group

```bash [pnpm]
pnpm add @busly/angular @busly/core @busly/events
```

```bash [npm]
npm install @busly/angular @busly/core @busly/events
```

```bash [bun]
bun add @busly/angular @busly/core @busly/events
```

:::

NgRx projects: add `@busly/ngrx`. NgRx's own creators fit Busly, so `@busly/events` can be skipped (see [Reusing ngrx event creators](#reusing-ngrx-event-creators)):

::: code-group

```bash [pnpm]
pnpm add @busly/angular @busly/core @busly/ngrx
```

```bash [npm]
npm install @busly/angular @busly/core @busly/ngrx
```

```bash [bun]
bun add @busly/angular @busly/core @busly/ngrx
```

:::

Built for Angular 22. No provider setup required.

Examples use the `counterPageEvents` group from [Define events](/documentation/usage#define-events).

## Dispatching events in Angular

### `injectBusDispatch`

Self-dispatching group, like NgRx `injectDispatch`:

```ts
import { Component } from '@angular/core';
import { injectBusDispatch } from '@busly/angular';
import { counterPageEvents } from './counter.events';

@Component({
  selector: 'app-counter-controls',
  template: `
    <button (click)="counter.increment()">+1</button>
    <button (click)="counter.set(0)">Reset</button>
  `,
})
export class CounterControls {
  protected readonly counter = injectBusDispatch(counterPageEvents);
}
```

Call it in an injection context (field initializer, constructor). Elsewhere, pass an injector:

```ts
const counter = injectBusDispatch(counterPageEvents, { injector: this.injector });
```

### `BusDispatcher`

Root service. Dispatches any event object:

```ts
import { inject, Service } from '@angular/core';
import { BusDispatcher } from '@busly/angular';

@Service()
export class CounterFacade {
  readonly #dispatcher = inject(BusDispatcher);

  set(count: number): void {
    this.#dispatcher.dispatch(counterPageEvents.set(count));
  }
}
```

### Source

Default `source`: `'busly-angular'`. Set one per app at bootstrap:

```ts
import { provideBusDispatcher } from '@busly/angular';

bootstrapApplication(App, {
  providers: [provideBusDispatcher({ source: 'shell' })],
});
```

### Dispatch from the browser

Dispatch from code that runs in the browser: template handlers, `afterNextRender`, services reacting to user actions.

```ts
@Component({ /* ... */ })
export class Shell {
  readonly #shell = injectBusDispatch(shellEvents);

  constructor() {
    afterNextRender(() => this.#shell.ready());
  }
}
```

On the server, dispatch does nothing. A constructor dispatch is harmless there, but `afterNextRender` states intent.

## Listening to events in Angular

`BusEvents` is a root service. `on(...)` / `lazy(...)` return a plain `Observable` of the events.

### Subscribe

```ts
import { Component, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { BusEvents } from '@busly/angular';

@Component({ /* ... */ })
export class CounterLog {
  constructor() {
    inject(BusEvents)
      .on(counterPageEvents.set)
      .pipe(takeUntilDestroyed())
      .subscribe(({ payload, source }) => console.log(`${source}: ${payload}`));
  }
}
```

Always tear down: `takeUntilDestroyed`, `async` pipe, `toSignal`, or manual `unsubscribe`.

### As a signal

```ts
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';

@Component({
  template: `<p>Count: {{ count() }}</p>`,
})
export class CounterView {
  protected readonly count = toSignal(
    inject(BusEvents).on(counterPageEvents.set).pipe(map(({ payload }) => payload)),
    { initialValue: 0 },
  );
}
```

### With the `async` pipe

```ts
@Component({
  imports: [AsyncPipe],
  template: `@if (last$ | async; as last) { <p>{{ last.payload }}</p> }`,
})
export class CounterView {
  protected readonly last$ = inject(BusEvents).on(counterPageEvents.set);
}
```

### Several events

Pass several creators. Streams merge, event type narrows to the union:

```ts
inject(BusEvents)
  .on(counterPageEvents.increment, counterPageEvents.set)
  .pipe(takeUntilDestroyed())
  .subscribe((event) => {
    if (event.type === counterPageEvents.set.type) {
      this.count.set(event.payload);
    } else {
      this.count.update((n) => n + 1);
    }
  });
```

`on()` with no creators throws.

### Zone-based apps

Zoneless (Angular 22 default): nothing to do.

With zone.js, events dispatched by code outside Angular (another framework's microfrontend on the page) reach listeners outside the zone, so change detection may not run. Write to signals (they schedule change detection) or wrap the work in `NgZone.run`.

## The on / lazy event handlers in Angular

Concept: [`on` and `lazy`](/documentation/usage#on-and-lazy). In Angular, both are methods on `BusEvents`:

| Concern            | Busly                  | NgRx Signals Events     |
| ------------------ | ---------------------- | ----------------------- |
| Reach              | Same-origin contexts   | This JS context only    |
| Emit               | `BusDispatcher` / `injectBusDispatch` | `Dispatcher` / `injectDispatch` |
| Listen, state      | `BusEvents.on(...)`    | `ReducerEvents.on(...)` |
| Listen, effects    | `BusEvents.lazy(...)`  | `Events.on(...)`        |

```ts
@Component({ /* ... */ })
export class Counter {
  readonly #events = inject(BusEvents);
  readonly #http = inject(HttpClient);
  protected readonly count = signal(0);

  constructor() {
    // effect, subscribed first on purpose
    this.#events
      .lazy(counterPageEvents.set)
      .pipe(
        switchMap(() => this.#http.put('/api/count', this.count())),
        takeUntilDestroyed(),
      )
      .subscribe();

    // state
    this.#events
      .on(counterPageEvents.set)
      .pipe(takeUntilDestroyed())
      .subscribe(({ payload }) => this.count.set(payload));
  }
}
// set(42): count.set(42) → PUT 42
```

Rules:

- Write state synchronously in `on` (`signal.set`, `patchState`). Async writes lose the order.
- Order holds within one `BusEvents` instance. Separate Angular apps on one page each have their own.
- Listeners per event type share one core subscription. Last unsubscribe releases it.
- Listener throwing → other listeners still run.

## Using on NgRx projects

Busly sits next to NgRx; it does not replace NgRx's own bus.

- NgRx events: inside one app.
- Busly events: across apps, tabs, frameworks.

Pick per event which bus it travels on. Same creators work on both.

### Don't use NgRx's features with Busly

- `withReducer` listens to NgRx `ReducerEvents` only. Never sees Busly events.
- `withEventHandlers` dispatches to NgRx every emitted value that looks like an event and lacks NgRx's internal tag. Busly events lack it → a handler passing a Busly event through (`events.on(x).pipe(tap(...))`) re-dispatches it into NgRx. Same types on both buses → reducers run twice; forwarding back to Busly → loop.

Use [`@busly/ngrx`](#using-with-signalstore) instead.

## Reusing ngrx event creators

`@ngrx/signals/events` creators have the shape Busly needs. Keep them, skip `@busly/events`:

```ts
import { type } from '@ngrx/signals';
import { eventGroup } from '@ngrx/signals/events';

export const counterPageEvents = eventGroup({
  source: 'Counter Page',
  events: {
    increment: type<void>(),
    set: type<number>(),
  },
});
```

```ts
// same group, either bus
const local = injectDispatch(counterPageEvents);   // NgRx, this app
const shared = injectBusDispatch(counterPageEvents); // Busly, every context
```

Apps on the other side (React, plain JS) can define the same group with `@busly/events`. Only the type strings must match.

## Using with signalState

`signalState` has no event features. Patch it from an `on` listener:

```ts
import { Component, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { patchState, signalState } from '@ngrx/signals';
import { BusEvents } from '@busly/angular';

@Component({
  template: `<p>{{ state.count() }}</p>`,
})
export class Counter {
  protected readonly state = signalState({ count: 0 });

  constructor() {
    const events = inject(BusEvents);

    events
      .on(counterPageEvents.set)
      .pipe(takeUntilDestroyed())
      .subscribe(({ payload }) => patchState(this.state, { count: payload }));

    events
      .on(counterPageEvents.increment)
      .pipe(takeUntilDestroyed())
      .subscribe(() => patchState(this.state, ({ count }) => ({ count: count + 1 })));
  }
}
```

`patchState` is synchronous, so `lazy` listeners see the patched state.

## Using with signalStore

[`@busly/ngrx`](/packages/ngrx) mirrors NgRx `withReducer` / `on` / `withEventHandlers` on the bus.

::: code-group

```bash [pnpm]
pnpm add @busly/ngrx @busly/angular @busly/core @ngrx/signals
```

```bash [npm]
npm install @busly/ngrx @busly/angular @busly/core @ngrx/signals
```

```bash [bun]
bun add @busly/ngrx @busly/angular @busly/core @ngrx/signals
```

:::

Needs `@ngrx/signals` core only, not `@ngrx/signals/events`.

### Registering reducers

`withBusReducer` + `on`:

```ts
import { signalStore, withState } from '@ngrx/signals';
import { on, withBusReducer } from '@busly/ngrx';

export const CounterStore = signalStore(
  withState({ count: 0, dirty: false }),
  withBusReducer(
    // partial state
    on(counterPageEvents.set, ({ payload }) => ({ count: payload })),
    // updater
    on(counterPageEvents.increment, () => (state) => ({ count: state.count + 1 })),
    // reducer also gets current state
    on(counterPageEvents.loadSuccess, ({ payload }, state) => ({ count: state.count + payload.count })),
    // several events, array of partials / updaters
    on(counterPageEvents.set, counterPageEvents.increment, () => [{ dirty: true }]),
  ),
);
```

- Reducer returns a partial, an updater, or an array of both. Applied with `patchState`.
- `on` needs at least one creator.
- Reducers listen with `BusEvents.on` → run before every `lazy` listener, whatever the feature order.
- Stops when the store's injector is destroyed.

### Registering event handlers

`withBusEventHandlers` mirrors `withEventHandlers`, dispatching on the bus:

```ts
import { inject } from '@angular/core';
import { signalStore, withState } from '@ngrx/signals';
import { BusEvents } from '@busly/angular';
import { on, withBusEventHandlers, withBusReducer } from '@busly/ngrx';
import { map, switchMap, tap } from 'rxjs';

export const CounterStore = signalStore(
  withState({ count: 0 }),
  withBusReducer(on(counterPageEvents.set, ({ payload }) => ({ count: payload }))),
  withBusEventHandlers((store, events = inject(BusEvents), api = inject(CounterApi)) => ({
    // new event → dispatched on the bus, reaches every context
    save$: events.lazy(counterPageEvents.set).pipe(
      switchMap(() => api.save(store.count())), // reads reduced state
      map((count) => counterPageEvents.loadSuccess({ count })),
    ),
    // received event passed through → never re-dispatched
    log$: events.lazy(counterPageEvents.set).pipe(tap((e) => console.log(e.source))),
  })),
);
```

Factory returns a record or an array of Observables. What happens to emitted values:

| Emitted value                                   | Result                       |
| ----------------------------------------------- | ---------------------------- |
| New event (`{ type, payload }` you created)     | Dispatched via `BusDispatcher` |
| Event received from `BusEvents`, passed through | Ignored, no loop             |
| Spread copy of a received event (`{ ...e }`)    | New event → dispatched       |
| Primitive, object without `payload`, tuple      | Ignored                      |

- Use `lazy` for side effects, so handlers read reduced state.
- Spread copy with the **same type** = infinite loop. Don't.
- `[event, { scope }]` tuples are ignored: Busly has no scopes.
- Each handler subscribes on its own. Error ends that handler only (NgRx ends the whole feature).
- Torn down with the store's injector.

## Server-side rendering

On the server:

- `BusDispatcher.dispatch` / `injectBusDispatch` send nothing.
- `BusEvents.on` / `lazy` return an Observable that completes immediately.

Hydration needs nothing special. Server renders initial state, browser hydrates, Busly events update from there. State the server HTML must show: resolvers, initial store state, HTTP during render.
