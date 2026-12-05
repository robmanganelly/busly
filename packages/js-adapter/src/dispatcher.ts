import { emit, type EventOptions, type IWireEvent, type IWireEventGroup, type SelfDispatchingEvents } from "@wire/core";
import { detectServer, type EnvOptions } from "./env.js";

export type DispatchOptions = EventOptions & EnvOptions;

const DEFAULT_SOURCE = "wire-js-adapter";

/**
 * Emits one event. No-op on the server.
 * Payload must be structured-cloneable: it is broadcast to other contexts.
 *
 * @param event - The event to dispatch.
 * @param options - The options for the dispatch. options.server checks the server environment. if not provided the server will be detected on every call to dispatch
 */
export function dispatch(event: IWireEvent, options?: DispatchOptions): void {
  if (options?.server ?? detectServer()) return;
  emit(event.type, event.payload, { source: options?.source ?? DEFAULT_SOURCE });
}

/**
 * Creates self-dispatching events for an event group, like `injectWireDispatch` in ngx-adapter.
 * Methods are plain closures: safe to pass around unbound (`btn.onclick = d.reset`).
 *
 * @param events - The event group to create a dispatcher for.
 * @param options - The options for the dispatcher. options.server checks the server environment. if not provided the server will be detected on every call to dispatch
 * @returns A self-dispatching events for the event group.
 */
export function createDispatcher<EventGroup extends IWireEventGroup>(
  events: EventGroup,
  options?: DispatchOptions,
): SelfDispatchingEvents<EventGroup> {
  // resolve once: environment doesn't change for this dispatcher's lifetime
  const opts: DispatchOptions = { ...options, server: options?.server ?? detectServer() };
  const out: Record<string, (payload?: unknown) => void> = {};
  for (const [name, creator] of Object.entries(events)) {
    out[name] = (payload?: unknown) => dispatch(creator(payload), opts);
  }
  return out as SelfDispatchingEvents<EventGroup>;
}
