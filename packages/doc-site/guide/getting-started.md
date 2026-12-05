# Getting started

Wire is a framework-agnostic event bus for microfrontends and multi-tab coordination using BroadcastChannel.

## Choose a package

| Package | When to use it |
| --- | --- |
| `@wire/core` | Pure JS event bus and envelope schemas. |
| `@wire/events` | `eventGroup` / `type` event creators, NgRx-shaped. |
| `@wire/js-adapter` | Vanilla JS adapter. |
| `@wire/ngx-adapter` | Angular adapter. |
| `@wire/ngx-signals` | NgRx SignalStore features on Wire (`withWireReducer`, `on`, `withWireEventHandlers`). |

## Install

Plain JavaScript or TypeScript:

```bash
pnpm add @wire/js-adapter @wire/core @wire/events
```

## Send and receive

```ts
import { eventGroup, type } from '@wire/events';
import { createDispatcher, createReceiver } from '@wire/js-adapter';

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
- [`@wire/js-adapter`](/packages/js-adapter)
- [`@wire/ngx-adapter`](/packages/ngx-adapter)
- [`@wire/ngx-signals`](/packages/ngx-signals)
