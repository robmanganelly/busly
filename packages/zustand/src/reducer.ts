import type { IWireEventCreator } from "@wire/core";
import { createReceiver, type ReceivedEvent } from "@wire/js";
import type { StateCreator, StoreApi, StoreMutatorIdentifier } from "zustand/vanilla";

export type CaseReducer<State, EventCreators extends IWireEventCreator[]> = (
  event: { [K in keyof EventCreators]: ReceivedEvent<EventCreators[K]> }[number],
  state: State,
) => Partial<State>;

/** The events a case handles plus its reducer. Same shape as `@wire/ngrx` `CaseReducerResult`. */
export interface CaseReducerResult<State, EventCreators extends IWireEventCreator[]> {
  reducer: CaseReducer<State, EventCreators>;
  events: EventCreators;
}

/**
 * A case reducer for `wire` / `wireReducer`. Mirrors `on` from `@wire/ngrx`.
 * The reducer gets the current state and returns a partial merged by `setState`.
 * At least one creator is required: Wire has no listen-all.
 */
export function on<State, EventCreators extends IWireEventCreator[]>(
  ...args: [...events: [...EventCreators], reducer: CaseReducer<NoInfer<State>, NoInfer<EventCreators>>]
): CaseReducerResult<State, EventCreators> {
  const reducer = args[args.length - 1] as CaseReducer<State, EventCreators>;
  const events = args.slice(0, -1) as unknown as EventCreators;
  if (events.length === 0) throw new Error("on() requires at least one event creator before the reducer");
  return { reducer, events };
}

/**
 * Applies Wire events to an existing store (vanilla `createStore` or the hook from `create`).
 *
 * Reducers listen in the `@wire/js` `on` cohort and `setState` is synchronous, so every
 * `@wire/js` `lazy` handler, from any receiver, reads the reduced state.
 * Cases are applied in order: two cases for one event type each see the previous result.
 *
 * SSR: no-op on the server (same detection as `@wire/js` `createReceiver`).
 *
 * @returns dispose: removes every case registered by this call.
 */
export function wireReducer<State>(
  store: StoreApi<State>,
  ...cases: CaseReducerResult<State, IWireEventCreator[]>[]
): () => void {
  const receiver = createReceiver();
  for (const { events, reducer } of cases) {
    receiver.on(events, (event) => store.setState(reducer(event, store.getState())));
  }
  return receiver.dispose;
}

type Wire = <
  State,
  Mps extends [StoreMutatorIdentifier, unknown][] = [],
  Mcs extends [StoreMutatorIdentifier, unknown][] = [],
>(
  initializer: StateCreator<State, Mps, Mcs>,
  ...cases: CaseReducerResult<NoInfer<State>, IWireEventCreator[]>[]
) => StateCreator<State, Mps, Mcs>;

/**
 * Middleware form of `wireReducer`: the store and its event wiring in one expression.
 * Lives as long as the store (no dispose). Need to remove it? Use `wireReducer`.
 *
 * ```ts
 * const useCounter = create<{ count: number }>()(
 *   wire(() => ({ count: 0 }), on(counterEvents.set, ({ payload }) => ({ count: payload }))),
 * );
 * ```
 */
export const wire: Wire = (initializer, ...cases) => (set, get, api) => {
  // subscribe only: events arrive async, after the store has its initial state
  wireReducer(api, ...cases);
  return initializer(set, get, api);
};
