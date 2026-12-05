export const ENVELOPE_VERSION = 1;

/**
 * The key type of the envelope.
 */
export interface Envelope<K = unknown> {
  v: number;
  type: string;
  payload: K;
  ts: number;
  source: string;
}

/**
 * checks if data is envelope, 
 * guards against accidental collision, don't use for security checks
 * @param data
 * @returns
 */
export function isEnvelope(data: unknown): data is Envelope {
  if (typeof data !== "object" || data === null) return false;
  const candidate = data as Record<string, unknown>;
  return (
    candidate["v"] === ENVELOPE_VERSION &&
    typeof candidate["type"] === "string" &&
    typeof candidate["source"] === "string" &&
    typeof candidate["ts"] === "number" &&
    "payload" in candidate
  );
}
