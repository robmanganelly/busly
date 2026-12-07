---
description: 'API reference for @busly/events, dependency-free NgRx-shaped event creators: eventGroup, type and their types.'
---

# `@busly/events`

[![npm](https://img.shields.io/npm/v/@busly/events)](https://www.npmjs.com/package/@busly/events)
[![weekly downloads](https://img.shields.io/npm/dw/@busly/events)](https://www.npmjs.com/package/@busly/events)
[![monthly downloads](https://img.shields.io/npm/dm/@busly/events)](https://www.npmjs.com/package/@busly/events)
[![types](https://img.shields.io/npm/types/@busly/events)](https://www.npmjs.com/package/@busly/events)
[![bundle size](https://img.shields.io/bundlejs/size/@busly/events)](https://bundlejs.com/?q=@busly/events)

> Tiny NgRx-shaped event creators (`eventGroup`, `type`). No dependencies.

For a walkthrough of how to use these creators, see [Define events](/documentation/usage#define-events).

## Install

::: code-group

```bash [pnpm]
pnpm add @busly/events
```

```bash [npm]
npm install @busly/events
```

```bash [bun]
bun add @busly/events
```

:::

The package has no dependencies and adds about 200 bytes, minified and gzipped.

## `eventGroup`

```ts
function eventGroup<Source extends string, Events extends Record<string, unknown>>(config: {
  source: Source;
  events: Events;
}): { readonly [Name in keyof Events]: EventCreator<`[${Source}] ${Name}`, Events[Name]> };
```

Creates one creator for each key in `events`. Every creator's type has the form `[source] eventName`, and TypeScript keeps it as a literal type.

```ts
import { eventGroup, type } from '@busly/events';

export const counterPageEvents = eventGroup({
  source: 'Counter Page',
  events: {
    increment: type<void>(),
    set: type<number>(),
    loadSuccess: type<{ count: number }>(),
  },
});

counterPageEvents.set(42);    // { type: '[Counter Page] set', payload: 42 }
counterPageEvents.set.type;   // '[Counter Page] set'
counterPageEvents.increment(); // { type: '[Counter Page] increment', payload: undefined }
```

## `type`

```ts
function type<T>(): T;
```

Captures a payload type for an event definition. At runtime it returns `undefined`, and the value is never used.

## Types

```ts
type EventInstance<Type extends string, Payload> = {
  type: Type;
  payload: Payload;
};

type EventCreator<Type extends string, Payload> = ((payload: Payload) => EventInstance<Type, Payload>) & {
  type: Type;
};
```

## Compatibility

These creators are interchangeable with the ones from `@ngrx/signals/events`. Every Busly adapter matches creators by their shape (the `IBusEventCreator` type from [`@busly/core`](/packages/core)), so you can use either library, or write your own creators by hand.

## Credits

Adapted from NgRx Signals (`@ngrx/signals` and `@ngrx/signals/events`), MIT License: <https://github.com/ngrx/platform>. The functions were duplicated to keep the bundle small.
