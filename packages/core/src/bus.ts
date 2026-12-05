import { getChannel } from "./channel.js";
import type { IEventOptions } from "./options.js";
import { propagateLocally } from "./repeater.js";
import type { IEnvelope } from "./schema.js";

const DEFAULT_SOURCE = "default";

/**
 * Emits an event to other contexts, then to handlers in this context.
 * Throws a DataCloneError, without delivering anywhere, if the payload can't be structured-cloned.
 */
export function emit<K = unknown>(type: string, payload: K, options?: IEventOptions): void {
  const envelope: IEnvelope<K> = {
    v: 1,
    type,
    ts: Date.now(),
    payload,
    source: options?.source ?? DEFAULT_SOURCE,
  };
  getChannel()?.postMessage(envelope);
  propagateLocally(envelope);
}
