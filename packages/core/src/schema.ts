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
