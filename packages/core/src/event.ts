/**
 * Structural event types shared by every adapter.
 * Matches creators from `@busly/events` and `@ngrx/signals/events` by shape,
 * so adapters never need to import an event library.
 */

/**
 * minimal interface for a bus event.
 */
export interface IBusEvent<T = unknown> {
  type: string;
  payload: T;
}

/**
 * Matches event creators by shape.
 * `any` is required: a creator typed `(payload: number) => …` is not assignable to `(payload: unknown) => …`.
 */
export type IBusEventCreator = ((payload: any) => IBusEvent) & { type: string };

export type IBusEventGroup = Record<string, IBusEventCreator>;

/**
 * One method per creator in the group: calling it creates and dispatches the event.
 */
export type SelfDispatchingEvents<EventGroup extends IBusEventGroup> = {
  readonly [EventName in keyof EventGroup]: Parameters<EventGroup[EventName]> extends [infer Payload]
    ? (payload: Payload) => void
    : () => void;
};

/**
 * True for `{ type: string, payload }` values.
 * soft guard against accidental collision, don't use for security checks
 */
export function isBusEvent(value: unknown): value is IBusEvent {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof (value as { type?: unknown }).type === "string" &&
    "payload" in value
  );
}
