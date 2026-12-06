import { inject, untracked } from '@angular/core';
import {
  type EmptyFeatureResult,
  getState,
  patchState,
  signalStoreFeature,
  type SignalStoreFeature,
  type,
} from '@ngrx/signals';
import { type IBusEventCreator } from '@busly/core';
import { BusEvents } from '@busly/angular';
import { tap } from 'rxjs';
import { type CaseReducerResult } from './case-reducer';
import { withBusEventHandlers } from './with-bus-event-handlers';

/**
 * SignalStore feature for state transitions driven by Busly events.
 * Mirrors NgRx `withReducer`, listening on the bus instead of `ReducerEvents`.
 *
 * Reducers listen with `BusEvents.on(...)`, so for each event they run before every
 * `lazy(...)` listener (e.g. `withBusEventHandlers`), whatever the feature order.
 *
 * ```ts
 * const CounterStore = signalStore(
 *   withState({ count: 0 }),
 *   withBusReducer(on(counterEvents.set, ({ payload }) => ({ count: payload }))),
 * );
 * ```
 */
export function withBusReducer<State extends object>(
  ...caseReducers: CaseReducerResult<State, IBusEventCreator[]>[]
): SignalStoreFeature<{ state: State; props: {}; methods: {} }, EmptyFeatureResult> {
  return signalStoreFeature(
    { state: type<State>() },
    withBusEventHandlers((store, events = inject(BusEvents)) =>
      caseReducers.map((caseReducer) =>
        // Emits the delivered (marked) event: withBusEventHandlers never re-dispatches it.
        events.on(...caseReducer.events).pipe(
          tap((event) => {
            const state = untracked(() => getState(store));
            const result = caseReducer.reducer(event, state);
            const updaters = Array.isArray(result) ? result : [result];

            patchState(store, ...updaters);
          }),
        ),
      ),
    ),
  );
}
