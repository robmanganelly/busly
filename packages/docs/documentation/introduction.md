# Introduction

[![license](https://img.shields.io/npm/l/@busly/core)](https://github.com/robmanganelly/busly/blob/master/LICENSE) 
[![docs](https://img.shields.io/github/actions/workflow/status/robmanganelly/busly/docs.yml?label=docs)](https://github.com/robmanganelly/busly/actions/workflows/docs.yml) 
[![stars](https://img.shields.io/github/stars/robmanganelly/busly)](https://github.com/robmanganelly/busly) 
[![last commit](https://img.shields.io/github/last-commit/robmanganelly/busly)](https://github.com/robmanganelly/busly/commits/master) 
[![issues](https://img.shields.io/github/issues/robmanganelly/busly)](https://github.com/robmanganelly/busly/issues)

**Busly** is a lightweight, framework-agnostic event bus for micro-frontends and multi-tab coordination.

## What problem does it solve?

It provides a channel to communicate between parts of a single page application where the traditional in-memory state sharing is not enough.

Example use cases:

- Micro-frontends in the same tab of a browser, that don't share a common framework or version.
- Different tabs in the same application.

## How does it work?

It leverages the `BroadcastChannel` API, combined with local propagation.
It uses as few dependencies as possible to keep the bundle size small.
The suite is designed around small, focused packages that can be used independently, with a single core package that provided the common foundation.



## Framework Scopes

The packages being installed depend on the framework you are using.

> Currently Angular and React come with adapters, in the future we will provide more frameworks, but you can always wrap the core or the js-adapter if an adapter is not available.

### Installing for Angular

you will need:

```bash
pnpm add @busly/angular @busly/core @busly/events
```

if you are also using `@ngrx/signals` then we recommend installing the `@busly/ngrx` package as well to integrate with signal stores.

### Installing for React

you will need:

```bash
pnpm add @busly/react @busly/core @busly/events
```

### Installing for

## Choose a package

| Package          | When to use it                                                                         |
| ---------------- | -------------------------------------------------------------------------------------- |
| `@busly/core`    | Pure JS event bus and envelope schemas.                                                |
| `@busly/events`  | `eventGroup` / `type` event creators, NgRx-shaped.                                     |
| `@busly/js`      | Vanilla JS adapter.                                                                    |
| `@busly/react`   | React hooks.                                                                           |
| `@busly/zustand` | Zustand stores reduced from Busly events (`busly`, `busReducer`, `on`).                |
| `@busly/angular` | Angular adapter.                                                                       |
| `@busly/ngrx`    | NgRx SignalStore features on the bus (`withBusReducer`, `on`, `withBusEventHandlers`). |

## Send and receive

```ts
import { eventGroup, type } from "@busly/events";
import { createDispatcher, createReceiver } from "@busly/js";

export const counterPageEvents = eventGroup({
  source: "Counter Page",
  events: {
    increment: type<void>(),
    set: type<number>(),
    loadSuccess: type<{ count: number }>(),
  },
});

const dispatch = createDispatcher(counterPageEvents);

dispatch.increment();
dispatch.set(42);

const receiver = createReceiver();

const off = receiver.on(counterPageEvents.set, ({ payload }) => {
  // immediate cohort — good for applying state
});
```

## Package docs

- [`@busly/core`](/packages/core)
- [`@busly/events`](/packages/events)
- [`@busly/js`](/packages/js)
- [`@busly/react`](/packages/react)
- [`@busly/zustand`](/packages/zustand)
- [`@busly/angular`](/packages/angular)
- [`@busly/ngrx`](/packages/ngrx)
