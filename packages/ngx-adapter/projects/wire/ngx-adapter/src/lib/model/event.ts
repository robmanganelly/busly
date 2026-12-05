/**
 * minimal interface for a wire event.
 */
export interface IWireEvent<T = unknown> {
  type: string;
  payload: T;
}

/**
 * Matches event creators from `@wire/events` and `@ngrx/signals/events` by shape.
 * `any` is required: a creator typed `(payload: number) => …` is not assignable to `(payload: unknown) => …`.
 */
export type IWireEventCreator = ((payload: any) => IWireEvent) & { type: string };

export type IWireEventGroup = Record<string, IWireEventCreator>;

export type SelfDispatchingEvents<EventGroup extends IWireEventGroup> = {
  readonly [EventName in keyof EventGroup]: Parameters<EventGroup[EventName]> extends [
    infer Payload,
  ]
    ? (payload: Payload) => void
    : () => void;
};
