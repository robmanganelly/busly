# `@busly/events`

[![npm](https://img.shields.io/npm/v/@busly/events)](https://www.npmjs.com/package/@busly/events)
[![weekly downloads](https://img.shields.io/npm/dw/@busly/events)](https://www.npmjs.com/package/@busly/events)
[![monthly downloads](https://img.shields.io/npm/dm/@busly/events)](https://www.npmjs.com/package/@busly/events)
[![types](https://img.shields.io/npm/types/@busly/events)](https://www.npmjs.com/package/@busly/events)
[![bundle size](https://img.shields.io/bundlejs/size/@busly/events)](https://bundlejs.com/?q=@busly/events)

> Tiny NgRx-shaped event creators (`eventGroup`, `type`). No dependencies.

Guide: [Define events](/documentation/usage#define-events).

## Install

```bash
pnpm add @busly/events
```

No dependencies. About 200 bytes minified and gzipped.

## `eventGroup`

```ts
function eventGroup<Source extends string, Events extends Record<string, unknown>>(config: {
  source: Source;
  events: Events;
}): { readonly [Name in keyof Events]: EventCreator<`[${Source}] ${Name}`, Events[Name]> };
```

Creates one creator per key of `events`. Type of each: `[source] eventName`, as a literal type.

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

Captures a payload type. Returns `undefined` at runtime; the value is never used.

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

Interchangeable with `@ngrx/signals/events` creators. Every Busly adapter matches creators by shape (`IBusEventCreator` from [`@busly/core`](/packages/core)), so either library, or hand-written creators, work.

## Credits

Adapted from NgRx Signals (`@ngrx/signals` and `@ngrx/signals/events`), MIT License: <https://github.com/ngrx/platform>. Duplicated to keep the bundle small.
