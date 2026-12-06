import { type IBusEvent } from '@busly/core';

/**
 * Marks event object as delivered by `BusEvents`.
 * Private: integrations use `isBusDelivered`, never the symbol.
 *
 * Local only, not cross-context
 * structured clone drops symbol-keyed properties
 */
const BUS_SOURCE = Symbol(typeof ngDevMode !== 'undefined' && ngDevMode ? 'BUS_SOURCE' : '');

/**
 * True when value is an event object handed out by `BusEvents.on` / `lazy`.
 * Lets integrations tell passed-through events from fresh ones
 *
 * warning: Spreading the event (`{ ...e }`) drops the mark.
 */
export function isBusDelivered(value: unknown): boolean {
  return typeof value === 'object' && value !== null && BUS_SOURCE in value;
}

/**
 * Internal: shallow copy + non-enumerable mark. Copy, because core hands the same
 * envelope object to every handler in this context; marking it would mutate shared state.
 */
export function markDelivered(event: IBusEvent): IBusEvent {
  const copy = { ...event };
  Object.defineProperty(copy, BUS_SOURCE, { value: true });
  return copy;
}
