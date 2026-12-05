import { inject, untracked } from '@angular/core';
import {
  type EmptyFeatureResult,
  getState,
  patchState,
  signalStoreFeature,
  type SignalStoreFeature,
  type,
} from '@ngrx/signals';
import { type IWireEventCreator } from '@wire/core';
import { WireEvents } from '@wire/ngx-adapter';
import { tap } from 'rxjs';
import { type CaseReducerResult } from './case-reducer';
import { withWireEventHandlers } from './with-wire-event-handlers';

/**
 * SignalStore feature for state transitions driven by Wire events.
 * Mirrors NgRx `withReducer`, listening on the Wire bus instead of `ReducerEvents`.
 *
 * Reducers listen with `WireEvents.on(...)`, so for each event they run before every
 * `lazy(...)` listener (e.g. `withWireEventHandlers`), whatever the feature order.
 *
 * ```ts
 * const CounterStore = signalStore(
 *   withState({ count: 0 }),
 *   withWireReducer(on(counterEvents.set, ({ payload }) => ({ count: payload }))),
 * );
 * ```
 */
export function withWireReducer<State extends object>(
  ...caseReducers: CaseReducerResult<State, IWireEventCreator[]>[]
): SignalStoreFeature<{ state: State; props: {}; methods: {} }, EmptyFeatureResult> {
  return signalStoreFeature(
    { state: type<State>() },
    withWireEventHandlers((store, events = inject(WireEvents)) =>
      caseReducers.map((caseReducer) =>
        // Emits the delivered (marked) event: withWireEventHandlers never re-dispatches it.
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
