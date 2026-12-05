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
import { isWireEvent } from '@wire/core';
import { isWireDelivered, WireDispatcher } from '@wire/ngx-adapter';
import { type Observable, tap } from 'rxjs';

type HandlersStore<Input extends SignalStoreFeatureResult> = Prettify<
  StateSignals<Input['state']> &
    Input['props'] &
    Input['methods'] &
    WritableStateSource<Prettify<Input['state']>>
>;

/**
 * SignalStore feature for Wire event handlers. Mirrors NgRx `withEventHandlers`,
 * but on the Wire bus:
 *
 * - Listen with `WireEvents` (prefer `lazy(...)` for side effects: it runs after every
 *   `on(...)` listener, including `withWireReducer`, so handlers read updated state).
 * - An emitted value that is a **new** event (`isWireEvent` and not `isWireDelivered`)
 *   is dispatched through `WireDispatcher`, so it reaches every context. Passing the
 *   received event through (e.g. `tap(...)`) is never re-dispatched.
 * - Never touches the NgRx `Dispatcher`.
 *
 * Differences from NgRx:
 * - `[event, config]` tuples are not dispatched (Wire has no scopes).
 * - Each handler is subscribed on its own: an error ends only that handler, not the
 *   whole feature.
 *
 * ```ts
 * withWireEventHandlers((store, events = inject(WireEvents)) => ({
 *   load$: events.lazy(counterEvents.load).pipe(
 *     switchMap(() => api.count()),
 *     map((count) => counterEvents.loadSuccess(count)), // dispatched on Wire
 *   ),
 * }));
 * ```
 */
export function withWireEventHandlers<Input extends SignalStoreFeatureResult>(
  handlersFactory: (
    store: HandlersStore<Input>,
  ) => Record<string, Observable<unknown>> | Observable<unknown>[],
): SignalStoreFeature<Input, EmptyFeatureResult> {
  return signalStoreFeature(
    type<Input>(),
    withHooks({
      onInit(store, dispatcher = inject(WireDispatcher), destroyRef = inject(DestroyRef)) {
        const subscriptions = Object.values(handlersFactory(store)).map((handler$) =>
          handler$
            .pipe(
              tap((result) => {
                if (isWireEvent(result) && !isWireDelivered(result)) {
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
