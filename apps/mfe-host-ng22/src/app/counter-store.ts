import { signalStore, withState } from '@ngrx/signals';
import { on, withWireReducer } from '@wire/ngx-signals';
import { counterEvents } from './counter-events';

type CounterState = { count: number };

const initialState: CounterState = { count: 0 };

/** Host click counter. Only wire events change it: '[Counter] add' from any MFE. */
export const CounterStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),
  withWireReducer(
    on(counterEvents.add, ({ payload }, state) => ({ count: state.count + payload.count })),
  ),
);
