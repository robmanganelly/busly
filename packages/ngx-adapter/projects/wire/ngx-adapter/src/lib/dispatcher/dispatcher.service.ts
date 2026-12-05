import { assertInInjectionContext, inject, Injector, Service } from '@angular/core';
import { emit } from '@wire/core';
import { WIRE_EVENT_OPTIONS } from './token';
import { IWireEvent, IWireEventGroup, SelfDispatchingEvents } from '../model/event';

/**
 * This service is used to emit ("dispatched" in ngrx language) events to  consumers.
 * We strived to keep the API as close as possible to the ngrx/signals' dispatch API,
 * so there's minimal friction when using one or the other.
 */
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
