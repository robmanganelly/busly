# TypeScript

Plain TypeScript / JavaScript uses [`@busly/js`](/packages/js). No framework, no DI, no RxJS: functions and callbacks.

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

Combined size: under 2 KB in the browser.

Examples use the `counterPageEvents` group from [Define events](/documentation/usage#define-events).

## Dispatching events

### Self-dispatching group

`createDispatcher` turns a group into one function per event:

```ts
import { createDispatcher } from '@busly/js';
import { counterPageEvents } from './counter.events';

const counter = createDispatcher(counterPageEvents);

counter.increment();
counter.set(42);
counter.loadSuccess({ count: 42 });
```

Payload types come from the group: `counter.set('42')` doesn't compile, `counter.increment()` takes no argument.

Methods are plain closures, safe to pass around unbound:

```ts
const { increment } = counter;
button.addEventListener('click', () => increment());
```

Wrap them in an arrow when used as DOM listeners: passed directly, the DOM `Event` becomes the payload and fails to clone.

Create the dispatcher once, at module level or per component.

### Single event

`dispatch` sends one event built by any creator:

```ts
import { dispatch } from '@busly/js';

dispatch(counterPageEvents.set(42));
```

Useful when the event comes from elsewhere, e.g. a creator picked at runtime.

### Source

Both take options. `source` reaches every receiver as `event.source`:

```ts
const counter = createDispatcher(counterPageEvents, { source: 'shell' });

dispatch(counterPageEvents.set(42), { source: 'shell' });
```

Default: `'busly-js'`.

### Errors

Non-cloneable payload → `DataCloneError`, thrown synchronously, event delivered nowhere:

```ts
counter.loadSuccess({ count: 1, refresh: () => {} } as any); // throws DataCloneError
```

## Listening to events

Listen through a **receiver**:

```ts
import { createReceiver } from '@busly/js';

const receiver = createReceiver();

const off = receiver.on(counterPageEvents.set, ({ payload, source }) => {
  console.log(`${source} set count to ${payload}`);
});

off();              // removes this handler
receiver.dispose(); // removes every handler of this receiver
```

The handler gets the event plus envelope metadata (`type`, `payload`, `source`, `ts`, `v`), typed from the creator.

### Several events, one handler

Pass an array. The event type narrows to the union:

```ts
receiver.on([counterPageEvents.increment, counterPageEvents.set], (event) => {
  if (event.type === counterPageEvents.set.type) {
    state.count = event.payload;
  } else {
    state.count += 1;
  }
});
```

Empty array throws.

### Cleanup

- Each `on` / `lazy` returns its own unsubscribe. Calling it twice is safe.
- `dispose()` removes only this receiver's handlers. Receiver stays usable.
- Same handler registered twice = two independent subscriptions.

A receiver is a cheap cleanup scope. Use one per component / feature / lifecycle, dispose it at the end:

```ts
class CounterWidget {
  readonly #receiver = createReceiver();
  readonly #counter = createDispatcher(counterPageEvents, { source: 'counter-widget' });

  mount(el: HTMLElement) {
    this.#receiver.on(counterPageEvents.set, ({ payload }) => {
      el.textContent = String(payload);
    });
    el.addEventListener('click', () => this.#counter.increment());
  }

  unmount() {
    this.#receiver.dispose();
  }
}
```

### Errors in handlers

A throwing handler doesn't stop the others. The error is re-thrown in a microtask, so it still reaches `window.onerror` and error tracking.

## The on / lazy event handlers

A receiver has two cohorts. Concept: [`on` and `lazy`](/documentation/usage#on-and-lazy).

- `on` → apply state.
- `lazy` → side effects that read that state.

Order holds **across receivers**: every receiver in the app shares one core subscription per event type, which runs all `on` handlers, then all `lazy` handlers.

```ts
const state = { count: 0 };

// effects module, subscribed first
const effects = createReceiver();
effects.lazy(counterPageEvents.set, async () => {
  await fetch('/api/count', { method: 'PUT', body: JSON.stringify(state.count) });
});

// state module
const store = createReceiver();
store.on(counterPageEvents.set, ({ payload }) => {
  state.count = payload;
});

createDispatcher(counterPageEvents).set(42);
// on: state.count = 42 → lazy: PUT 42
```

Rules:

- Keep `on` synchronous. Async writes in `on` land after `lazy` ran.
- Handler added during delivery → waits for next event. Handler removed during delivery → skipped.
- Dispatching inside a handler is fine: new event arrives after the current one finished both cohorts.
- Order spans one copy of `@busly/js`. Microfrontends bundling their own copy order independently.

### Dispatch-only state

Since the sender receives its own events, actions can dispatch instead of writing state. One path updates every context:

```ts
const counter = createDispatcher(counterPageEvents);

export const actions = {
  set: (n: number) => counter.set(n), // no direct write
};

createReceiver().on(counterPageEvents.set, ({ payload }) => {
  state.count = payload; // runs here and in every other context
});
```

Local state changes one microtask later.

## Server-side rendering

On the server, dispatch sends nothing and `on` / `lazy` return a no-op. Detection runs once per receiver and per `createDispatcher`, on every call for `dispatch`. Override when needed:

```ts
createReceiver({ server: false });
createDispatcher(counterPageEvents, { server: true });
dispatch(counterPageEvents.increment(), { server: false });
```

Electron renderers have `window` → browser. Workers → browser.
