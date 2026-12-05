# Guidelines

## Baselines

- Transport: BroadcastChannel (same-origin). Covers same-window heterogeneous microfrontends and multi-tab.
- Shape: API tbd
- Core semantics: Fire-and-forget events. No state held in the bus. Replay or logging are optional side layers.
- Local + remote: `emit` posts to the channel, then delivers a structured clone to local handlers in a microtask, so every handler receives a copy in every context. Incoming messages only invoke local handlers. Keyed by event `type`.
- Envelope:
  ```ts
  interface Envelope<T = unknown> {
    v: number;
    type: string;
    payload: T;
    ts: number;
    source: string;
  }
  ```
  This is the exact object sent and received. Event names are plain and stable so any consumer can subscribe without shared secrets.
- Validation: Outside the core. Each consumer validates (e.g. Zod) in its handler; invalid messages are ignored.
- Core owns and exports the schema. Adapters depend on core. Core never imports from adapters (enforced by oxlint).

Responsibilities:

- Core:
  - Defines the schema for the envelope.
  - Creates the bus
  - Emits the events to the channel.
  - Ensures the event is available to local handlers.
  - Owns the single handler registry per context (`subscribe`).
  - Public API is only what `index.ts` exports (`emit`, `subscribe`, types). Modules are the internal boundaries.
- Adapters:
  - Adapts the bus to the framework. (e.g. React, Vue, Angular, etc.)
  - Subscribes through `subscribe`; never opens its own channel.
  - Handles the events.
  - Validates the event. (e.g. Zod)
  - Emits the event to the framework. (e.g. React, Vue, Angular, etc.)

TODO
define efficient mechanism to prune channels.
the public api should not be aware that we use a map of channels.
pruning should be done by understanding whose channels are no longer needed
