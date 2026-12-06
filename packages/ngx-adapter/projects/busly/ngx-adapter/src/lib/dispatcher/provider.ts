import { Provider } from '@angular/core';
import { EventOptions } from '@busly/core';
import { BusDispatcher } from './dispatcher.service';
import { DEFAULT_EVENT_OPTIONS, BUS_EVENT_OPTIONS } from './token';

/**
 * Provides `BusDispatcher` with custom envelope options (e.g. `source`).
 * Optional: `BusDispatcher` is root-injectable with defaults.
 *
 */
export function provideBusDispatcher(options: EventOptions = {}): Provider[] {
  return [
    {
      provide: BUS_EVENT_OPTIONS,
      useValue: { ...DEFAULT_EVENT_OPTIONS, ...options },
    },
    BusDispatcher,
  ];
}
