import { Provider } from '@angular/core';
import { EventOptions } from '@wire/core';
import { WireDispatcher } from './dispatcher.service';
import { DEFAULT_EVENT_OPTIONS, WIRE_EVENT_OPTIONS } from './token';

/**
 * Provides the WireDispatcher service and the WIRE_EVENT_OPTIONS token.
 * use when you want to customize the dispatcher service
 * @param options
 * @returns
 */
export function provideDispatcher(options: Partial<EventOptions>): Provider[] {
  return [
    {
      provide: WIRE_EVENT_OPTIONS,
      useValue: { ...DEFAULT_EVENT_OPTIONS, ...options },
    },
    WireDispatcher,
  ];
}
