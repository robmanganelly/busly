import { inject } from '@angular/core';
import { signalStore, withState } from '@ngrx/signals';
import { WireEvents } from '@wire/ngx-adapter';
import { on, withWireEventHandlers, withWireReducer } from '@wire/ngx-signals';
import { tap } from 'rxjs';
import { counterEvents } from './counter-events';

type CounterState = { count: number; lines: string[] };

const initialState: CounterState = { count: 0, lines: [] };

/**
 * Host counter + event log. Only wire events change it.
 * - State patches: `withWireReducer` (listens with `on(...)`).
 * - Side effects: `withWireEventHandlers` (listens with `lazy(...)`, so it runs after
 *   the reducers and sees the updated state).
 */
export const CounterStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),
  withWireReducer(
    on(counterEvents.add, ({ payload }, { count, lines }) => ({
      count: count + payload.count,
      lines: [...lines, 'add event registered'],
    })),
    on(counterEvents.rest, (_, { lines }) => ({ lines: [...lines, 'take event registered'] })),
  ),
  withWireEventHandlers((store, events = inject(WireEvents)) => ({
    log$: events
      .lazy(counterEvents.add, counterEvents.rest)
      .pipe(tap(({ type }) => console.log(`[logger] ${type}:`, store.lines().at(-1)))),
  })),
);
