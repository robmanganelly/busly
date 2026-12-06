import { inject } from '@angular/core';
import { signalStore, withState } from '@ngrx/signals';
import { BusEvents } from '@busly/angular';
import { on, withBusEventHandlers, withBusReducer } from '@busly/ngrx';
import { tap } from 'rxjs';
import { counterEvents } from './counter-events';

type CounterState = { count: number; lines: string[] };

const initialState: CounterState = { count: 0, lines: [] };

/**
 * Host counter + event log. Only bus events change it.
 * - State patches: `withBusReducer` (listens with `on(...)`).
 * - Side effects: `withBusEventHandlers` (listens with `lazy(...)`, so it runs after
 *   the reducers and sees the updated state).
 */
export const CounterStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),
  withBusReducer(
    on(counterEvents.add, ({ payload }, { count, lines }) => ({
      count: count + payload.count,
      lines: [...lines, 'add event registered'],
    })),
    on(counterEvents.rest, (_, { lines }) => ({ lines: [...lines, 'take event registered'] })),
  ),
  withBusEventHandlers((store, events = inject(BusEvents)) => ({
    log$: events
      .lazy(counterEvents.add, counterEvents.rest)
      .pipe(tap(({ type }) => console.log(`[logger] ${type}:`, store.lines().at(-1)))),
  })),
);
