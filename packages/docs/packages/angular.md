# `@busly/angular`

[![npm](https://img.shields.io/npm/v/@busly/angular)](https://www.npmjs.com/package/@busly/angular)
[![weekly downloads](https://img.shields.io/npm/dw/@busly/angular)](https://www.npmjs.com/package/@busly/angular)
[![monthly downloads](https://img.shields.io/npm/dm/@busly/angular)](https://www.npmjs.com/package/@busly/angular)
[![types](https://img.shields.io/npm/types/@busly/angular)](https://www.npmjs.com/package/@busly/angular)
[![bundle size](https://img.shields.io/bundlejs/size/@busly/angular)](https://bundlejs.com/?q=@busly/angular)

> Angular adapter for the Busly event bus (`@busly/core`).

Guide: [Angular](/documentation/usage/angular). SignalStore features: [`@busly/ngrx`](/packages/ngrx).

## Install

```bash
pnpm add @busly/angular @busly/core
```

Peers: `@angular/core`, `@angular/common` (22), `@busly/core`, `rxjs`. Does not depend on NgRx.

## `BusDispatcher`

```ts
@Service() // root
class BusDispatcher {
  dispatch(event: IBusEvent): void;
}
```

Sends `event` with the configured options (`source`). Root-injectable, no provider needed.

- Non-cloneable payload → `DataCloneError`, thrown synchronously.
- Server platform → no-op.

## `injectBusDispatch`

```ts
function injectBusDispatch<G extends IBusEventGroup>(
  events: G,
  config?: { injector?: Injector },
): SelfDispatchingEvents<G>;
```

One function per creator of the group, dispatching through `BusDispatcher`. Mirrors NgRx `injectDispatch`.

- Needs an injection context unless `config.injector` is given.
- Uses the `BusDispatcher` (and so the `source`) of that injector.

## `provideBusDispatcher`

```ts
function provideBusDispatcher(options?: EventOptions): Provider[];
```

Sets the options of `BusDispatcher` for an injector. Default `source`: `'busly-angular'`. Also provides `BusDispatcher` itself, so a route or component can get its own `source`.

```ts
bootstrapApplication(App, {
  providers: [provideBusDispatcher({ source: 'shell' })],
});
```

## `BusEvents`

```ts
@Service() // root
class BusEvents {
  on<C extends IBusEventCreator[]>(...events: C): Observable<ReturnType<C[number]>>;
  lazy<C extends IBusEventCreator[]>(...events: C): Observable<ReturnType<C[number]>>;
}
```

Listen to one or more creators. Returns a plain `Observable` (not a Subject); several creators merge.

| Method | Cohort | NgRx equivalent         | Use for      |
| ------ | ------ | ----------------------- | ------------ |
| `on`   | first  | `ReducerEvents.on(...)` | State        |
| `lazy` | second | `Events.on(...)`        | Side effects |

Behavior:

- Per event, every `on` subscriber runs before any `lazy` subscriber, whatever the subscription order. Holds within one `BusEvents` instance.
- No arguments → throws.
- Duplicate types → each event delivered once.
- Per type, `on` and `lazy` share one core subscription, ref-counted. Last unsubscribe releases it; resubscribing a held Observable reconnects.
- Subscriber throws → reported through RxJS, other subscribers still run. Operator error ends only that stream.
- Emitted objects are marked as delivered (see `isBusDelivered`). Read `type`, `payload`, `source`, `ts`, `v`; don't rely on other properties.
- Subscribers share the event object. Treat it as read-only.
- If the last subscriber of a type unsubscribes and a new one subscribes in the same tick, an event already in flight for that type is dropped.
- Server platform → Observable completes immediately.

Teardown is regular RxJS: `takeUntilDestroyed`, `async` pipe, `toSignal`, `unsubscribe`.

## `isBusDelivered`

```ts
function isBusDelivered(value: unknown): boolean;
```

True for event objects handed out by `BusEvents.on` / `lazy`. Lets integrations tell a passed-through event from a new one, to avoid re-dispatch loops. A spread copy (`{ ...e }`) loses the mark. Local only: the mark doesn't cross contexts.

## Zone.js

Zoneless (default in Angular 22): nothing needed. With zone.js, events dispatched by non-Angular code on the page arrive outside the zone. Write signals or use `NgZone.run`.

## Public API

| Export                 | Kind     | Role                                                  |
| ---------------------- | -------- | ----------------------------------------------------- |
| `BusDispatcher`        | service  | `dispatch(event)`                                     |
| `injectBusDispatch`    | function | Self-dispatching functions for an event group         |
| `provideBusDispatcher` | function | Sets `source`, provides `BusDispatcher`               |
| `BusEvents`            | service  | `on(...)` / `lazy(...)` Observables                   |
| `isBusDelivered`       | function | `true` for event objects handed out by `BusEvents`    |

Event types (`IBusEvent`, `IBusEventCreator`, `IBusEventGroup`, `SelfDispatchingEvents`), `isBusEvent` and `EventOptions` come from [`@busly/core`](/packages/core).

## Out of scope

- No state storage. SignalStore features live in [`@busly/ngrx`](/packages/ngrx).
- No listen-all form.
- No parent scopes: main use case is cross-context, and in-app boundaries are covered by existing libraries.

## Related packages

- [`@busly/core`](/packages/core): the bus
- [`@busly/events`](/packages/events): event creators
- [`@busly/ngrx`](/packages/ngrx): `withBusReducer`, `on`, `withBusEventHandlers`
