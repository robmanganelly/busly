/**
 * Structural event types shared by every adapter.
 * Matches creators from `@wire/events` and `@ngrx/signals/events` by shape,
 * so adapters never need to import an event library.
 */

/**
 * minimal interface for a wire event.
 */
export interface IWireEvent<T = unknown> {
  type: string;
  payload: T;
}

/**
 * Matches event creators by shape.
 * `any` is required: a creator typed `(payload: number) => …` is not assignable to `(payload: unknown) => …`.
 */
export type IWireEventCreator = ((payload: any) => IWireEvent) & { type: string };

export type IWireEventGroup = Record<string, IWireEventCreator>;

/**
 * One method per creator in the group: calling it creates and dispatches the event.
 */
export type SelfDispatchingEvents<EventGroup extends IWireEventGroup> = {
  readonly [EventName in keyof EventGroup]: Parameters<EventGroup[EventName]> extends [infer Payload]
    ? (payload: Payload) => void
    : () => void;
};

/**
 * True for `{ type: string, payload }` values.
 * soft guard against accidental collision, don't use for security checks
 */
export function isWireEvent(value: unknown): value is IWireEvent {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof (value as { type?: unknown }).type === "string" &&
    "payload" in value
  );
}
