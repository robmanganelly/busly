import { type IWireEvent } from './event';

/**
 * Marks event object as delivered by `WireEvents`.
 * Private: integrations use `isWireDelivered`, never the symbol.
 *
 * Local only, not cross-context
 * structured clone drops symbol-keyed properties
 */
const WIRE_SOURCE = Symbol(typeof ngDevMode !== 'undefined' && ngDevMode ? 'WIRE_SOURCE' : '');

/**
 * soft guard against accidental collision, don't use for security checks
 */
export function isWireEvent(value: unknown): value is IWireEvent {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as { type?: unknown }).type === 'string' &&
    'payload' in value
  );
}

/**
 * True when value is an event object handed out by `WireEvents.on` / `lazy`.
 * Lets integrations tell passed-through events from fresh ones
 *
 * warning: Spreading the event (`{ ...e }`) drops the mark.
 */
export function isWireDelivered(value: unknown): boolean {
  return typeof value === 'object' && value !== null && WIRE_SOURCE in value;
}

/**
 * Internal: shallow copy + non-enumerable mark. Copy, because core hands the same
 * envelope object to every handler in this context; marking it would mutate shared state.
 */
export function markDelivered(event: IWireEvent): IWireEvent {
  const copy = { ...event };
  Object.defineProperty(copy, WIRE_SOURCE, { value: true });
  return copy;
}
