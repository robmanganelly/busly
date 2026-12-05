import { assertInInjectionContext, inject, Injector, Service } from '@angular/core';
import { emit } from '@wire/core';
import { WIRE_EVENT_OPTIONS } from './token';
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
  readonly [EventName in keyof EventGroup]: Parameters<EventGroup[EventName]> extends [infer Payload]
    ? (payload: Payload) => void
    : () => void;
};

@Service()
export class WireDispatcher {
  private readonly options = inject(WIRE_EVENT_OPTIONS);

  /**
   * named dispatch to keep compatibility with ngrx/signals' dispatch API
   * @param event
   * @returns
   */
  dispatch(event: IWireEvent) {
    return emit(event.type, event.payload, this.options);
  }
}

/**
 * Creates self-dispatching events for an event group, like `injectDispatch` from `@ngrx/signals/events`.
 * Payloads must be structured-cloneable because they are broadcast to other contexts.
 */
export function injectWireDispatch<EventGroup extends IWireEventGroup>(
  events: EventGroup,
  config?: { injector?: Injector },
): SelfDispatchingEvents<EventGroup> {
  if (!config?.injector) {
    assertInInjectionContext(injectWireDispatch);
  }

  const dispatcher = (config?.injector ?? inject(Injector)).get(WireDispatcher);

  return Object.entries(events).reduce(
    (acc, [eventName, eventCreator]) => ({
      ...acc,
      [eventName]: (payload?: unknown) => dispatcher.dispatch(eventCreator(payload)),
    }),
    {} as SelfDispatchingEvents<EventGroup>,
  );
}
