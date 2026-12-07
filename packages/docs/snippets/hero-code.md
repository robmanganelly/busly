::: code-group

```ts [cart.events.ts]
// shared contract, defined once
import { eventGroup, type } from '@busly/events';

export const cartEvents = eventGroup({
  source: 'Cart',
  events: {
    added: type<{ id: string; qty: number }>(),
  },
});
```

```tsx [product.tsx · React]
// a React micro-frontend dispatches
const cart = useBusDispatch(cartEvents);

<button onClick={() => cart.added({ id, qty: 1 })}>
  Add to cart
</button>
```

```ts [header.ts · Angular]
// an Angular shell listens
readonly items = toSignal(
  inject(BusEvents)
    .on(cartEvents.added)
    .pipe(scan((n, { payload }) => n + payload.qty, 0)),
  { initialValue: 0 },
);
```

:::
