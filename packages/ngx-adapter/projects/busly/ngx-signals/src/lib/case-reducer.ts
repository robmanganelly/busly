import { type PartialStateUpdater } from '@ngrx/signals';
import { type IBusEventCreator } from '@busly/core';

/**
 * A case reducer: the events it handles plus the reducer applied to each of them.
 * Same shape as NgRx `CaseReducerResult`.
 */
export type CaseReducerResult<State extends object, EventCreators extends IBusEventCreator[]> = {
  reducer: CaseReducer<State, EventCreators>;
  events: EventCreators;
};

export type CaseReducer<State extends object, EventCreators extends IBusEventCreator[]> = (
  event: { [K in keyof EventCreators]: ReturnType<EventCreators[K]> }[number],
  state: State,
) =>
  | Partial<State>
  | PartialStateUpdater<State>
  | Array<Partial<State> | PartialStateUpdater<State>>;

/**
 * Creates a case reducer for `withBusReducer`. Mirrors NgRx `on` from `@ngrx/signals/events`.
 *
 * Unlike NgRx, at least one event creator is required: Busly has no listen-all.
 *
 * ```ts
 * withBusReducer(
 *   on(counterEvents.set, ({ payload }) => ({ count: payload })),
 *   on(counterEvents.increment, () => (state) => ({ count: state.count + 1 })),
 * );
 * ```
 */
export function on<State extends object, EventCreators extends IBusEventCreator[]>(
  ...args: [
    ...events: [...EventCreators],
    reducer: CaseReducer<NoInfer<State>, NoInfer<EventCreators>>,
  ]
): CaseReducerResult<State, EventCreators> {
  const reducer = args[args.length - 1] as CaseReducer<State, EventCreators>;
  const events = args.slice(0, -1) as unknown as EventCreators;

  if (events.length === 0) {
    throw new Error('on() requires at least one event creator before the reducer');
  }

  return { reducer, events };
}
