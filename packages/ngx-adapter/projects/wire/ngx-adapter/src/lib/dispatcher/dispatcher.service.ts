import { isPlatformServer } from '@angular/common';
import { assertInInjectionContext, inject, Injector, PLATFORM_ID, Service } from '@angular/core';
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
   * SSR: core's registry is process-global in Node, so emitting on the server would
   * reach other concurrent requests' listeners. Dispatch is a no-op there.
   */
  private readonly isServer = isPlatformServer(inject(PLATFORM_ID));

  /**
   * named dispatch to keep compatibility with ngrx/signals' dispatch API
   * @param event
   * @returns
   */
  dispatch(event: IWireEvent): void {
    if (this.isServer) {
      return;
    }
    emit(event.type, event.payload, this.options);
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
