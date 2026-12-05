import { subscribe, type Envelope, type IWireEventCreator } from "@wire/core";
import { detectServer, type EnvOptions } from "./env.js";

/** Delivered event: the creator's event shape plus envelope metadata (`source`, `ts`, `v`). */
export type ReceivedEvent<C extends IWireEventCreator> = Envelope<ReturnType<C>["payload"]> & ReturnType<C>;

export type EventHandler<C extends IWireEventCreator> = (event: ReceivedEvent<C>) => void;

type AnyHandler = (event: Envelope) => void;
type Cohort = "on" | "lazy";

/** Per event type: one core subscription feeding both cohorts in a fixed order. */
interface Bridge {
  readonly on: Set<AnyHandler>;
  readonly lazy: Set<AnyHandler>;
  readonly off: () => void;
}

export interface Receiver {
  /** First cohort. Prefer for state updates. @returns unsubscribe */
  on<C extends IWireEventCreator>(events: C | readonly C[], handler: EventHandler<C>): () => void;
  /** Second cohort. Prefer for side effects. @returns unsubscribe */
  lazy<C extends IWireEventCreator>(events: C | readonly C[], handler: EventHandler<C>): () => void;
  /** Removes this receiver's handlers only; other receivers are untouched. The receiver stays usable. */
  dispose(): void;
}

/**
 * Runs handlers from a snapshot: added mid-delivery → wait for next event;
 * removed mid-delivery → skipped. A throwing handler is reported async
 * and never stops the others (same as RxJS `Subject.next` in ngx-adapter).
 */
function run(handlers: Set<AnyHandler>, event: Envelope): void {
  for (const hd of [...handlers]) {
    if (!handlers.has(hd)) continue;
    try {
      hd(event);
    } catch (err) {
      queueMicrotask(() => {
        throw err;
      });
    }
  }
}

/**
 * Module-level on purpose: ONE bridge per type for the whole module instance, shared by
 * every receiver. Two bridges for one type = two independent pushers = no `on` → `lazy`
 * ordering between them. Ordering is app-wide; cleanup is per receiver.
 */
const bridges = new Map<string, Bridge>();

function bridgeFor(type: string): Bridge {
  const cached = bridges.get(type);
  if (cached) return cached;
  const on = new Set<AnyHandler>();
  const lazy = new Set<AnyHandler>();
  const off = subscribe(type, (event) => {
    run(on, event);
    run(lazy, event);
  });
  const bridge: Bridge = { on, lazy, off };
  bridges.set(type, bridge);
  return bridge;
}

/** Drops the bridge (and its core subscription) once its last handler leaves. */
function release(type: string, bridge: Bridge): void {
  if (bridge.on.size + bridge.lazy.size > 0 || bridges.get(type) !== bridge) return;
  bridge.off();
  bridges.delete(type);
}

/**
 * Listens to wire events.
 *
 * Guarantee: for each event, every `on` handler runs before any `lazy` handler,
 * across ALL receivers, regardless of subscription order: receivers share one
 * core handler per type, which runs `on` then `lazy`.
 *
 * A receiver is a lightweight scope: `dispose()` removes only its own handlers.
 * Create as many as you like (e.g. one per component).
 *
 * Limit: the guarantee spans one copy of this module. Separately bundled copies
 * (e.g. microfrontends each shipping their own js-adapter) order independently.
 *
 * SSR: on the server `on`/`lazy` register nothing and return a no-op.
 */
export function createReceiver(options?: EnvOptions): Receiver {
  const isServer = options?.server ?? detectServer();
  const scope = new Set<() => void>();

  function listen(cohort: Cohort, events: IWireEventCreator | readonly IWireEventCreator[], handler: AnyHandler): () => void {
    const list = Array.isArray(events) ? events : [events as IWireEventCreator];
    if (list.length === 0) throw new Error(`receiver.${cohort}() requires at least one event creator`);
    if (isServer) return () => {};

    // dedupe types: `on([a, a], h)` delivers each event once
    // wrap per call: same handler registered twice gets two independent subscriptions
    const entries = [...new Set(list.map((e) => e.type))].map((type) => {
      const hd: AnyHandler = (event) => handler(event);
      const bridge = bridgeFor(type);
      bridge[cohort].add(hd);
      return { type, bridge, hd };
    });

    const off = () => {
      if (!scope.delete(off)) return; // already removed: idempotent
      for (const { type, bridge, hd } of entries) {
        bridge[cohort].delete(hd);
        release(type, bridge);
      }
    };
    scope.add(off);
    return off;
  }

  return {
    on: (events, handler) => listen("on", events, handler as AnyHandler),
    lazy: (events, handler) => listen("lazy", events, handler as AnyHandler),
    dispose: () => {
      for (const off of [...scope]) off();
    },
  };
}
