# Guidelines

## Baselines

- Transport: BroadcastChannel (same-origin). Covers same-window heterogeneous microfrontends and multi-tab.
- Shape: Global pure-JS event bus. Callback-based (`subscribe` / `publish`). No framework DI. No RxJS as the shared contract.
- Core semantics: Fire-and-forget events. No state held in the bus. Replay or logging are optional side layers.
- Local + remote: `publish` always invokes local handlers, then posts to the channel. Incoming messages only invoke local handlers. Keyed by event `type`.
- Envelope:
  ```ts
  interface Envelope<T = unknown> {
    v: 1;
    type: string;
    payload: T;
    ts: number;
    source?: string;
  }
  ```
  This is the exact object sent and received. Event names are plain and stable so any consumer can subscribe without shared secrets.
- Validation: Outside the core. Each consumer validates (e.g. Zod) in its handler; invalid messages are ignored.
- Core owns and exports the schema. Adapters depend on core. Core never imports from adapters (enforced by oxlint).
