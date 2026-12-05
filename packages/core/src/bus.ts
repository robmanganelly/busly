import { getChannel } from "./channel.js";
import { dispatch } from "./observer.js";
import type { EventOptions } from "./options.js";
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
  // keep clone before prop to get clone error before prop
  const localCopy = structuredClone(envelope); 
  getChannel()?.postMessage(envelope);
  dispatch(localCopy); // no-op when this context has no handlers for the type
}
