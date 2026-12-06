import { DestroyRef, inject } from '@angular/core';
import {
  type EmptyFeatureResult,
  type Prettify,
  signalStoreFeature,
  type SignalStoreFeature,
  type SignalStoreFeatureResult,
  type StateSignals,
  type,
  withHooks,
  type WritableStateSource,
} from '@ngrx/signals';
import { isBusEvent } from '@busly/core';
import { isBusDelivered, BusDispatcher } from '@busly/angular';
import { type Observable, tap } from 'rxjs';

type HandlersStore<Input extends SignalStoreFeatureResult> = Prettify<
  StateSignals<Input['state']> &
    Input['props'] &
    Input['methods'] &
    WritableStateSource<Prettify<Input['state']>>
>;

/**
 * SignalStore feature for Busly event handlers. Mirrors NgRx `withEventHandlers`,
 * but on the bus:
 *
 * - Listen with `BusEvents` (prefer `lazy(...)` for side effects: it runs after every
 *   `on(...)` listener, including `withBusReducer`, so handlers read updated state).
 * - An emitted value that is a **new** event (`isBusEvent` and not `isBusDelivered`)
 *   is dispatched through `BusDispatcher`, so it reaches every context. Passing the
 *   received event through (e.g. `tap(...)`) is never re-dispatched.
 * - Never touches the NgRx `Dispatcher`.
 *
 * Differences from NgRx:
 * - `[event, config]` tuples are not dispatched (Busly has no scopes).
 * - Each handler is subscribed on its own: an error ends only that handler, not the
 *   whole feature.
 *
 * ```ts
 * withBusEventHandlers((store, events = inject(BusEvents)) => ({
 *   load$: events.lazy(counterEvents.load).pipe(
 *     switchMap(() => api.count()),
 *     map((count) => counterEvents.loadSuccess(count)), // dispatched on the bus
 *   ),
 * }));
 * ```
 */
export function withBusEventHandlers<Input extends SignalStoreFeatureResult>(
  handlersFactory: (
    store: HandlersStore<Input>,
  ) => Record<string, Observable<unknown>> | Observable<unknown>[],
): SignalStoreFeature<Input, EmptyFeatureResult> {
  return signalStoreFeature(
    type<Input>(),
    withHooks({
      onInit(store, dispatcher = inject(BusDispatcher), destroyRef = inject(DestroyRef)) {
        const subscriptions = Object.values(handlersFactory(store)).map((handler$) =>
          handler$
            .pipe(
              tap((result) => {
                if (isBusEvent(result) && !isBusDelivered(result)) {
                  dispatcher.dispatch(result);
                }
              }),
            )
            .subscribe(),
        );

        destroyRef.onDestroy(() => subscriptions.forEach((subscription) => subscription.unsubscribe()));
      },
    }),
  );
}
