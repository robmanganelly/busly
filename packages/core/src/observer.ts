import { getChannel } from "./channel.js";
import type { IEnvelope } from "./schema.js";

type EventType = string;
export type SubscriptionHandler<K = unknown> = (event: IEnvelope<K>) => void;

const registry = new Map<EventType, Set<SubscriptionHandler<any>>>();
let activeChannel: BroadcastChannel | null = null;

/**
 * Queues each handler of the envelope's type as its own microtask.
 * A handler unsubscribed before its turn is skipped.
 */
export function dispatch(envelope: IEnvelope): void {
  const set = registry.get(envelope.type);
  if (!set) return;
  for (const hd of set) queueMicrotask(() => void (set.has(hd) && hd(envelope)));
}

function activateChannel(): void {
  if (activeChannel) return;
  activeChannel = getChannel();
  activeChannel?.addEventListener("message", (ev: MessageEvent<IEnvelope>) => dispatch(ev.data));
}

/**
 * Registers a handler for an event type.
 * @returns A function that removes the handler.
 */
export function subscribe<K = unknown>(type: string, handler: SubscriptionHandler<K>): () => void {
  activateChannel();
  let set = registry.get(type);

  if (!set) {
    set = new Set();
    registry.set(type, set);
  }

  set.add(handler);

  return () => {
    set.delete(handler);
    if (set.size === 0 && registry.get(type) === set) {
      registry.delete(type);
    }
  };
}

export function hasSubscribers(type: EventType): boolean {
  return registry.has(type);
}
