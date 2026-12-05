import { useContext, useMemo } from "react";
import { detectServer, emit, type EventOptions, type IWireEventGroup, type SelfDispatchingEvents } from "@wire/core";
import { WireContext } from "./context.js";

/**
 * Self-dispatching events for a group, like `injectWireDispatch` in `@wire/angular`.
 * Stable while `events` and `source` are: safe in deps and `memo` props.
 * Define groups at module level, an inline literal is a new group each render.
 *
 * `source`: `options.source` > nearest `WireProvider` > `'wire-react'`.
 * No-op on the server (render bodies, server actions).
 */
export function useWireDispatch<EventGroup extends IWireEventGroup>(
  events: EventGroup,
  options?: EventOptions,
): SelfDispatchingEvents<EventGroup> {
  const ctx = useContext(WireContext);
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
