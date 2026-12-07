---
description: 'Using Busly with Web Components, Lit, Vue, Svelte and workers via @busly/js, and sharing one copy of the bus between apps.'
---

# Web Components, Lit, and other frameworks

There's no dedicated adapter for Web Components, Lit, Vue, or Svelte yet, but you don't really need one. [`@busly/js`](/packages/js) has no framework dependency, and it fits naturally into any component model. Its full API is covered in the [TypeScript guide](/documentation/usage/typescript).

## Installation

::: code-group

```bash [pnpm]
pnpm add @busly/js @busly/core @busly/events
```

```bash [npm]
npm install @busly/js @busly/core @busly/events
```

```bash [bun]
bun add @busly/js @busly/core @busly/events
```

:::

Whatever the framework, the pattern is the same. Use `createDispatcher(group)` to send events, and create a receiver for each component or lifecycle scope. Register your `on` and `lazy` handlers when the component starts, and call `receiver.dispose()` when it stops.

The rest of this page shows what that looks like in a few popular setups.

## Web Components

With custom elements, register your handlers in `connectedCallback` and dispose the receiver in `disconnectedCallback`. Because the handlers are registered again on every reconnect, moving the element around in the DOM keeps working as expected.

```ts
import { createDispatcher, createReceiver } from '@busly/js';
import { counterPageEvents } from './counter.events';

const counter = createDispatcher(counterPageEvents, { source: 'counter-element' });

class CounterElement extends HTMLElement {
  readonly #receiver = createReceiver();
  #count = 0;

  connectedCallback() {
    this.#receiver.on(counterPageEvents.set, ({ payload }) => this.#render(payload));
    this.#receiver.on(counterPageEvents.increment, () => this.#render(this.#count + 1));
    this.addEventListener('click', this.#onClick);
    this.#render(this.#count);
  }

  disconnectedCallback() {
    this.#receiver.dispose();
    this.removeEventListener('click', this.#onClick);
  }

  #onClick = () => counter.increment();

  #render(count: number) {
    this.#count = count;
    this.textContent = `Count: ${count}`;
  }
}

customElements.define('counter-element', CounterElement);
```

## Lit

In Lit, a reactive controller is the natural home for this logic, since it ties the receiver to the host element's lifecycle:

```ts
import type { ReactiveController, ReactiveControllerHost } from 'lit';
import { createReceiver, type Receiver } from '@busly/js';

export class BusController implements ReactiveController {
  readonly #receiver = createReceiver();

  constructor(
    host: ReactiveControllerHost,
    private readonly setup: (receiver: Receiver) => void,
  ) {
    host.addController(this);
  }

  hostConnected() {
    this.setup(this.#receiver);
  }

  hostDisconnected() {
    this.#receiver.dispose();
  }
}
```

Any element can then use the controller to declare its handlers:

```ts
import { LitElement, html } from 'lit';
import { customElement, state } from 'lit/decorators.js';
import { createDispatcher } from '@busly/js';

const counter = createDispatcher(counterPageEvents, { source: 'lit-counter' });

@customElement('lit-counter')
export class LitCounter extends LitElement {
  @state() private count = 0;

  constructor() {
    super();
    new BusController(this, (receiver) => {
      receiver.on(counterPageEvents.set, ({ payload }) => (this.count = payload));
      receiver.on(counterPageEvents.increment, () => this.count++);
    });
  }

  render() {
    return html`<button @click=${() => counter.increment()}>${this.count}</button>`;
  }
}
```

Assigning to a `@state` property already schedules a render, so there's nothing else to wire up.

## Vue

In Vue, a tiny composable takes care of cleanup for you:

```ts
// use-bus.ts
import { onScopeDispose } from 'vue';
import { createReceiver } from '@busly/js';

export function useReceiver() {
  const receiver = createReceiver();
  onScopeDispose(() => receiver.dispose());
  return receiver;
}
```

With that in place, components register handlers directly in `<script setup>`:

```vue
<script setup lang="ts">
import { ref } from 'vue';
import { createDispatcher } from '@busly/js';
import { useReceiver } from './use-bus';
import { counterPageEvents } from './counter.events';

const count = ref(0);
const counter = createDispatcher(counterPageEvents, { source: 'vue-mfe' });

const receiver = useReceiver();
receiver.on(counterPageEvents.set, ({ payload }) => (count.value = payload));
receiver.on(counterPageEvents.increment, () => count.value++);
</script>

<template>
  <button @click="counter.increment()">{{ count }}</button>
</template>
```

Since refs and Pinia stores are written synchronously, the `on` and `lazy` ordering works just as intended in Vue. You can reduce events into your store with `on` and run side effects with `lazy`.

## Svelte

In Svelte 5, an `$effect` with a cleanup function does the job:

```svelte
<script lang="ts">
  import { createDispatcher, createReceiver } from '@busly/js';
  import { counterPageEvents } from './counter.events';

  let count = $state(0);
  const counter = createDispatcher(counterPageEvents, { source: 'svelte-mfe' });

  $effect(() => {
    const receiver = createReceiver();
    receiver.on(counterPageEvents.set, ({ payload }) => (count = payload));
    receiver.on(counterPageEvents.increment, () => count++);
    return () => receiver.dispose();
  });
</script>

<button onclick={() => counter.increment()}>{count}</button>
```

As a bonus, `$effect` never runs on the server, so nothing gets registered during SSR.

## Workers

Workers are full Busly contexts, and the API works there exactly as it does on a page:

```ts
// worker.ts
import { createDispatcher, createReceiver } from '@busly/js';

const results = createDispatcher(reportEvents, { source: 'report-worker' });

createReceiver().on(reportEvents.requested, ({ payload }) => {
  results.ready(buildReport(payload));
});
```

## Sharing one copy

One last thing to keep in mind when several microfrontends use `@busly/js`. The `on` and `lazy` ordering only holds within a single copy of the package. If each microfrontend bundles its own, events are still delivered to all of them, but the ordering between their handlers is no longer guaranteed. When that ordering matters, share one copy through import maps or module federation.

If you need a deeper integration than this, with signals, stores, or dependency injection, take a look at [Creating your own adapters](/documentation/usage/adapters).
