# Introduction

[![license](https://img.shields.io/npm/l/@busly/core)](https://github.com/robmanganelly/busly/blob/master/LICENSE)
[![docs](https://img.shields.io/github/actions/workflow/status/robmanganelly/busly/docs.yml?label=docs)](https://github.com/robmanganelly/busly/actions/workflows/docs.yml)
[![stars](https://img.shields.io/github/stars/robmanganelly/busly)](https://github.com/robmanganelly/busly)
[![last commit](https://img.shields.io/github/last-commit/robmanganelly/busly)](https://github.com/robmanganelly/busly/commits/master)
[![issues](https://img.shields.io/github/issues/robmanganelly/busly)](https://github.com/robmanganelly/busly/issues)

---

**Busly** provides a **lightweight**, **framework-agnostic** communication channel
for real world micro-frontends
or applications with multi-tab, cross-context, same-origin workflows.

The term "real world" matters here.

Micro-frontends are seen in the theory as breaking down a large application into smaller parts,
but in the real world, they're often used the other way around, to bundle multiple applications together and make them look like they're one, even if that's not how they're actually built and designed.

When that happens it's very likely that you'll need to communicate with that other piece, but it's also very likely that it won't be possible because it will be written in a different framework.
This is where **Busly** comes in.

That communication could be expressed as events, and with **Busly** you could do it this way:

```ts
// event group definition, shared contract between applications
import { eventGroup, type } from "@busly/events";

const counterPageEvents = eventGroup({
  source: "Counter Page",
  events: {
    set: type<number>(),
  },
});
```

```ts
// application A: pure javascript

import { createDispatcher } from "@busly/js";
const dispatch = createDispatcher(counterPageEvents);
dispatch.set(42);
```

```ts
// application B: angular

import { BuslyEvents } from "@busly/angular";
import { inject } from "@angular/core";
import { AsyncPipe } from "@angular/common";

@Component({
  imports: [AsyncPipe],
  selector: "app-counter",
  template: ` <p>A's Count: {{ count | async }}</p> `,
})
export class CounterComponent {
  private readonly events = inject(BuslyEvents);
  protected readonly count = this.events.on(counterPageEvents.set);
}
```

## Goals

When building **Busly** I had the following goals in mind:

- **Small footprint**. Designed to be as small as possible. No dependencies unless strictly necessary.
- **Framework-agnostic, easy to use API**. Adapters are designed to meet the framework's own patterns, so using them feels natural, the API tries to remain as consistent as possible
- **Leverage native browser features**. Use native browser features to their full potential.
- **Stable**. Reach and maintain a stable API that can be used in production, prevent breaking changes that would require updates to consumers.

## Structure

To achieve these goals, the suite is composed by small, focused packages that are needed (or not) depending on your application's needs.

- [`@busly/core`](/packages/core)
- [`@busly/events`](/packages/events)
- [`@busly/js`](/packages/js)
- [`@busly/react`](/packages/react)
- [`@busly/zustand`](/packages/zustand)
- [`@busly/angular`](/packages/angular)
- [`@busly/ngrx`](/packages/ngrx)

Only install what you need. Each [Usage](/documentation/usage) guide lists the packages for its framework.
