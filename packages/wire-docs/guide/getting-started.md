# Getting started

Wire is a framework-agnostic event bus for microfrontends and multi-tab coordination using BroadcastChannel.

## Choose a package

| Package | When to use it |
| --- | --- |
| `@wire/core` | Pure JS event bus and envelope schemas. |
| `@wire/events` | `eventGroup` / `type` event creators, NgRx-shaped. |
| `@wire/js` | Vanilla JS adapter. |
| `@wire/react` | React hooks. |
| `@wire/zustand` | Zustand stores reduced from Wire events (`wire`, `wireReducer`, `on`). |
| `@wire/angular` | Angular adapter. |
| `@wire/ngrx` | NgRx SignalStore features on Wire (`withWireReducer`, `on`, `withWireEventHandlers`). |

## Install

Plain JavaScript or TypeScript:

```bash
pnpm add @wire/js @wire/core @wire/events
```

## Send and receive

```ts
import { eventGroup, type } from '@wire/events';
import { createDispatcher, createReceiver } from '@wire/js';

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

- [`@wire/core`](/packages/core)
- [`@wire/events`](/packages/events)
- [`@wire/js`](/packages/js)
- [`@wire/react`](/packages/react)
- [`@wire/zustand`](/packages/zustand)
- [`@wire/angular`](/packages/angular)
- [`@wire/ngrx`](/packages/ngrx)
