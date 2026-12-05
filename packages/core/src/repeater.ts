import { dispatch, hasSubscribers } from "./observer.js";
import type { IEnvelope } from "./schema.js";

/**
 * Delivers a clone of an envelope emitted in this context, after the current task.
 * Not stateful: it does not replay or log events.
 */
export function propagateLocally(envelope: IEnvelope): void {
  if (!hasSubscribers(envelope.type)) return;
  dispatch(structuredClone(envelope));
}
