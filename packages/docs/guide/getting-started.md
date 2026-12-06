# Getting started

Busly is a framework-agnostic event bus for microfrontends and multi-tab coordination using BroadcastChannel.

## Choose a package

| Package | When to use it |
| --- | --- |
| `@busly/core` | Pure JS event bus and envelope schemas. |
| `@busly/events` | `eventGroup` / `type` event creators, NgRx-shaped. |
| `@busly/js` | Vanilla JS adapter. |
| `@busly/react` | React hooks. |
| `@busly/zustand` | Zustand stores reduced from Busly events (`busly`, `busReducer`, `on`). |
| `@busly/angular` | Angular adapter. |
| `@busly/ngrx` | NgRx SignalStore features on the bus (`withBusReducer`, `on`, `withBusEventHandlers`). |

## Install

Plain JavaScript or TypeScript:

```bash
pnpm add @busly/js @busly/core @busly/events
```

## Send and receive

```ts
import { eventGroup, type } from '@busly/events';
import { createDispatcher, createReceiver } from '@busly/js';

export const counterPageEvents = eventGroup({
  source: 'Counter Page',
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
