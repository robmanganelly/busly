import { getChannel } from "./channel.js";
import type { EventOptions } from "./options.js";
import { propagateLocally } from "./repeater.js";
import { ENVELOPE_VERSION, type Envelope } from "./schema.js";

const DEFAULT_SOURCE = "default";

/**
 * Emits an event to other contexts, then to handlers in this context.
 * Throws a DataCloneError, without delivering anywhere, if the payload can't be structured-cloned.
 */
export function emit<K = unknown>(type: string, payload: K, options?: EventOptions): void {
  const envelope: Envelope<K> = {
    v: ENVELOPE_VERSION,
    type,
    ts: Date.now(),
    payload,
    source: options?.source ?? DEFAULT_SOURCE,
  };
  getChannel()?.postMessage(envelope);
  propagateLocally(envelope);
}
