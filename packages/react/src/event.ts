import { useEffect, useInsertionEffect, useRef } from "react";
import { subscribe, type Envelope, type IWireEventCreator } from "@wire/core";

/** Delivered event: the creator's event shape plus envelope metadata (`source`, `ts`, `v`). */
export type ReceivedEvent<C extends IWireEventCreator> = Envelope<ReturnType<C>["payload"]> & ReturnType<C>;

export type EventHandler<C extends IWireEventCreator> = (event: ReceivedEvent<C>) => void;

// can't appear in a sane event type; joins types into one effect dep
const SEP = "\u0000";

/**
 * Listens to wire events while the component is mounted.
 *
 * - One core subscription per event type. Resubscribes only when the set of types changes:
 *   a new handler or a new creators array each render costs nothing.
 * - The latest handler is always called (kept in a ref).
 * - No `on` / `lazy` split: `setState` is async in React, so cohort order can't make state
 *   visible to later handlers. Use the payload, or `useEffect` on the state you set.
 * - Effects never run on the server, so this registers nothing there.
 */
export function useWireEvent<C extends IWireEventCreator>(events: C | readonly C[], handler: EventHandler<C>): void {
  const list: readonly IWireEventCreator[] = Array.isArray(events) ? events : [events as C];
  if (list.length === 0) throw new Error("useWireEvent() requires at least one event creator");

  // dedupe: listing a type twice delivers each event once
  const key = [...new Set(list.map((e) => e.type))].join(SEP);

  const ref = useRef(handler);
  // runs before any effect and never on the server; writing refs during render is unsafe in concurrent mode
  useInsertionEffect(() => {
    ref.current = handler;
  });

  useEffect(() => {
    const offs = key.split(SEP).map((type) => subscribe(type, (event) => ref.current(event as ReceivedEvent<C>)));
    return () => {
      for (const off of offs) off();
    };
  }, [key]);
}
