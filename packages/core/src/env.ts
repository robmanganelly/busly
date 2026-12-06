/**
 * Server = no window and not a worker (workers are legit Busly contexts).
 * Core's registry is process-global in Node, so on the server listeners would
 * receive other requests' events: adapters no-op there.
 */
export function detectServer(): boolean {
  return typeof window === "undefined" && typeof (globalThis as { WorkerGlobalScope?: unknown }).WorkerGlobalScope === "undefined";
}

export interface EnvOptions {
  /** Override server detection. Default: no `window` and not a worker. */
  server?: boolean;
}
