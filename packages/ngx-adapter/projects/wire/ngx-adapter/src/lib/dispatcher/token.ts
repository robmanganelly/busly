import { InjectionToken } from '@angular/core';
import { EventOptions } from '@wire/core';

export const DEFAULT_EVENT_OPTIONS: EventOptions = {
  source: 'wire-ngx-adapter',
};

export const WIRE_EVENT_OPTIONS = new InjectionToken<EventOptions>('WIRE_EVENT_OPTIONS', {
  providedIn: 'root',
  factory: () => structuredClone(DEFAULT_EVENT_OPTIONS),
});
