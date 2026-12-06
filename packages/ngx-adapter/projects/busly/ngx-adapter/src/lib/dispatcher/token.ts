import { InjectionToken } from '@angular/core';
import { EventOptions } from '@busly/core';

export const DEFAULT_EVENT_OPTIONS: EventOptions = {
  source: 'busly-angular',
};

export const BUS_EVENT_OPTIONS = new InjectionToken<EventOptions>('BUS_EVENT_OPTIONS', {
  providedIn: 'root',
  factory: () => structuredClone(DEFAULT_EVENT_OPTIONS),
});
