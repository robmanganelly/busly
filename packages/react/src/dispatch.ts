import { useContext, useMemo } from "react";
import { detectServer, emit, type EventOptions, type IBusEventGroup, type SelfDispatchingEvents } from "@busly/core";
import { BusContext } from "./context.js";

/**
 * Self-dispatching events for a group, like `injectBusDispatch` in `@busly/angular`.
 * Stable while `events` and `source` are: safe in deps and `memo` props.
 * Define groups at module level, an inline literal is a new group each render.
 *
 * `source`: `options.source` > nearest `BusProvider` > `'busly-react'`.
 * No-op on the server (render bodies, server actions).
 */
export function useBusDispatch<EventGroup extends IBusEventGroup>(
  events: EventGroup,
  options?: EventOptions,
): SelfDispatchingEvents<EventGroup> {
  const ctx = useContext(BusContext);
  const source = options?.source ?? ctx.source;

  return useMemo(() => {
    const out: Record<string, (payload?: unknown) => void> = {};
    for (const [name, creator] of Object.entries(events)) {
      out[name] = (payload?: unknown) => {
        if (detectServer()) return;
        const event = creator(payload);
        emit(event.type, event.payload, { source });
      };
    }
    return out as SelfDispatchingEvents<EventGroup>;
  }, [events, source]);
}
