# Usage

**Busly** carries events between parts of your app that can't otherwise talk.
Busly runs in the browser only. See [Scope](/documentation/scope-and-limitations).
On the server, adapters do nothing (see [Server-side rendering](#server-side-rendering)).

This page covers concepts shared by every adapter. Each framework guide starts with what to install:

- [TypeScript](/documentation/usage/typescript)
- [Angular](/documentation/usage/angular)
- [React](/documentation/usage/react)
- [Web Components, Lit, and other frameworks](/documentation/usage/web-components)
- [Creating your own adapters](/documentation/usage/adapters)

Full API per package: [API Reference](/packages/core).

## Define events

Events are the contract between apps. Define them once, in a module every app can import (shared lib, shared package, or copy-pasted file: only the `type` strings must match).

```ts
// counter.events.ts
import { eventGroup, type } from '@busly/events';

export const counterPageEvents = eventGroup({
  source: 'Counter Page',
  events: {
    increment: type<void>(),
    set: type<number>(),
    loadSuccess: type<{ count: number }>(),
  },
});
```

- Event type = `[source] eventName`. Here: `'[Counter Page] set'`.
- `counterPageEvents.set(42)` → `{ type: '[Counter Page] set', payload: 42 }`.
- `counterPageEvents.set.type` → `'[Counter Page] set'`.
- `type<T>()` only carries the payload type. Nothing at runtime.

Define groups at module level, never inline in a component.

### Event creators

Adapters need only this shape:

```ts
type EventCreator = ((payload: any) => { type: string; payload: unknown }) & {
  type: string;
};
```

`@busly/events`, `@ngrx/signals/events`, or hand-written creators all fit. Mix freely: matching is by `type` string, not by creator identity.

```ts
// hand-written creator, no library
const set = Object.assign((payload: number) => ({ type: '[Counter Page] set', payload }), {
  type: '[Counter Page] set',
});
```

## Payload rules

- **Structured-cloneable only.** Payloads cross contexts through `BroadcastChannel`. Functions, DOM nodes, class instances with methods → `dispatch` throws `DataCloneError`, event goes nowhere.
- **Copy at dispatch time.** Every receiver, same app included, gets a clone. Later changes on the sender don't reach it.
- **Payload is all receiver sees.** Other apps can't read your state. Put everything needed in the payload. Dispatch after updating your own state.
- **Never validated.** Busly checks the envelope shape, not the payload. See [Scope](/documentation/scope-and-limitations#don-t-making-the-event-processing-logic-responsible-for-validating-payloads).

## What a receiver gets

The creator's `{ type, payload }`, plus envelope metadata:

| Property  | Meaning                                    |
| --------- | ------------------------------------------ |
| `type`    | Event type                                 |
| `payload` | Payload clone                              |
| `source`  | Sender's `source` label                    |
| `ts`      | Dispatch time, `Date.now()` on the sender  |
| `v`       | Envelope version                           |

Rely on `type` and `payload`. Use `source` / `ts` for logging and debugging.

Listeners in one app share the same event object. Treat it as read-only.

## Source

`source` labels the sender. Every adapter has a default (`'busly-js'`, `'busly-angular'`, `'busly-react'`) and a way to override it. Set one per app, e.g. `'shell'`, `'checkout-mfe'`, so logs tell who sent what.

## `on` and `lazy`

`@busly/js` and `@busly/angular` (and the store integrations built on them) split listeners in two cohorts:

| Cohort | Use for          | Runs                                   |
| ------ | ---------------- | -------------------------------------- |
| `on`   | State updates    | First                                  |
| `lazy` | Side effects     | After every `on` listener of the event |

For each event, every `on` listener runs before any `lazy` listener, whatever order they subscribed in. So a `lazy` listener reads state the `on` listeners just wrote.

```ts
receiver.lazy(counterPageEvents.set, () => save(state.count)); // subscribed first
receiver.on(counterPageEvents.set, ({ payload }) => (state.count = payload));
// on → state.count = 42, then lazy → save(42)
```

Same idea as NgRx: `on` ≈ reducers, `lazy` ≈ effects.

Limits:

- Covers **synchronous** writes only. An `on` listener that writes after `await` / `setTimeout` / HTTP loses the race.
- Holds within **one copy** of the adapter. Two microfrontends each bundling their own `@busly/js` order independently. Share one copy (import maps, module federation) when the order must hold across them.
- React has no `on` / `lazy`: `setState` is async, so the order would buy nothing. See [React](/documentation/usage/react#one-single-event-handler-in-pure-react-contexts).

## Delivery

- Never synchronous: `dispatch` returns before any listener runs. Local listeners run in microtasks; other contexts get the event through `BroadcastChannel`.
- Sender's own app receives its events too. A dispatch can be the single path that updates every context, this one included.
- Events never interleave. An event dispatched inside a listener arrives after the current event reached all its `on` and `lazy` listeners.
- One listener throwing doesn't stop the others.
- Listing the same event type twice delivers each event once.
- Listening needs at least one event. No listen-all.

## Reach

- Same origin only. Microfrontends on one page, iframes, tabs, windows, workers.
- Other origins can't send or receive.
- Same origin is trusted: any script on it can dispatch. The envelope check avoids collisions with other libraries, it is not a security boundary.

## Server-side rendering

Core keeps one listener registry per JavaScript process. A Node server renders many requests in one process, so a server-side event would leak between requests. Every adapter therefore does nothing on the server:

- Dispatch sends nothing.
- Listeners register nothing.

Dispatch from browser-only code: event handlers, `useEffect`, `afterNextRender`, `connectedCallback`. State coming from Busly events is never in server HTML; load server-rendered state the usual way.

Server = no `window` and not a worker. Workers are real Busly contexts and work normally.
