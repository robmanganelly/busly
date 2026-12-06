# Web Components, Lit, and other frameworks

No dedicated adapter yet. [`@busly/js`](/packages/js) has no framework dependency and covers them: create a receiver per component, dispose it when the component goes away. Full API: [TypeScript](/documentation/usage/typescript).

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

Pattern, any framework:

1. `createDispatcher(group)` for sending.
2. `createReceiver()` per component / lifecycle scope.
3. Register `on` / `lazy` when the component starts.
4. `receiver.dispose()` when it stops.

## Web Components

Register in `connectedCallback`, dispose in `disconnectedCallback`. Handlers re-register on every reconnect, so moving the element in the DOM keeps working.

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

A reactive controller ties the receiver to the host's lifecycle:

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

Assigning a `@state` property schedules a render. No extra wiring.

## Vue

A small composable:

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

Refs and Pinia write synchronously, so `on` / `lazy` ordering works: reduce into the store with `on`, run effects with `lazy`.

## Svelte

Svelte 5, with `$effect` cleanup:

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

`$effect` doesn't run on the server, so nothing registers during SSR.

## Workers

Workers are Busly contexts. Same API:

```ts
// worker.ts
import { createDispatcher, createReceiver } from '@busly/js';

const results = createDispatcher(reportEvents, { source: 'report-worker' });

createReceiver().on(reportEvents.requested, ({ payload }) => {
  results.ready(buildReport(payload));
});
```

## Sharing one copy

`on` / `lazy` ordering holds within one copy of `@busly/js`. With several microfrontends each bundling their own copy, delivery still works (they share `@busly/core`'s channel), but cross-app ordering doesn't. Share one copy through import maps or module federation when it matters.

Need deeper integration (signals, stores, DI)? See [Creating your own adapters](/documentation/usage/adapters).
