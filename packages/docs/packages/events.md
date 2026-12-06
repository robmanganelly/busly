# `@busly/events`

[![npm](https://img.shields.io/npm/v/@busly/events)](https://www.npmjs.com/package/@busly/events)
[![weekly downloads](https://img.shields.io/npm/dw/@busly/events)](https://www.npmjs.com/package/@busly/events)
[![monthly downloads](https://img.shields.io/npm/dm/@busly/events)](https://www.npmjs.com/package/@busly/events)
[![types](https://img.shields.io/npm/types/@busly/events)](https://www.npmjs.com/package/@busly/events)
[![bundle size](https://img.shields.io/bundlejs/size/@busly/events)](https://bundlejs.com/?q=@busly/events)

> Tiny NgRx-shaped event creators (`eventGroup`, `type`). No dependencies.

`eventGroup` and `type` produce `{ type, payload }` creators with a `.type` property. Event types are formatted `[Source] eventName`.

## Install

```bash
pnpm add @busly/events
```

## Usage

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
```

`counterPageEvents.set(42)` returns `{ type: '[Counter Page] set', payload: 42 }`. `counterPageEvents.set.type` is `'[Counter Page] set'`.

Creators are interchangeable with `@ngrx/signals/events` creators. [`@busly/js`](/packages/js) and [`@busly/angular`](/packages/angular) match by shape.

## Public API

| Export | Role |
| --- | --- |
| `eventGroup` | Creates event creators named `[source] eventName`. Payload types come from `type()`. |
| `type` | Captures a payload type for an event definition. The value is unused at runtime. |
| `EventCreator` | Type of a creator: a function returning `{ type, payload }`, plus a `.type` property. |
| `EventInstance` | Type of the `{ type, payload }` value a creator returns. |

## Credits

Adapted from NgRx Signals (`@ngrx/signals` and `@ngrx/signals/events`), MIT License: <https://github.com/ngrx/platform>. The functions were duplicated to keep the bundle small.
