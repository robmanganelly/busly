import { Provider } from '@angular/core';
import { EventOptions } from '@wire/core';
import { WireDispatcher } from './dispatcher.service';
import { DEFAULT_EVENT_OPTIONS, WIRE_EVENT_OPTIONS } from './token';

/**
 * Provides `WireDispatcher` with custom envelope options (e.g. `source`).
 * Optional: `WireDispatcher` is root-injectable with defaults.
 *
 */
export function provideWireDispatcher(options: EventOptions = {}): Provider[] {
  return [
    {
      provide: WIRE_EVENT_OPTIONS,
      useValue: { ...DEFAULT_EVENT_OPTIONS, ...options },
    },
    WireDispatcher,
  ];
}
