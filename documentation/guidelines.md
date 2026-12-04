# Guidelines

## Baselines

- Transport: BroadcastChannel (same-origin). Covers same-window heterogeneous microfrontends and multi-tab.
- Shape: API tbd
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

Responsibilities:

- Core:
  - Defines the schema for the envelope.
  - Creates the bus
  - Emits the events to the channel.
  - Ensures the event is available to local handlers.
  - Does not subscribe or handle subscription logic.
- Adapters:
  - Adapts the bus to the framework. (e.g. React, Vue, Angular, etc.)
  - Subscribes to the channel.
  - Handles the events.
  - Validates the event. (e.g. Zod)
  - Emits the event to the framework. (e.g. React, Vue, Angular, etc.)

TODO
define efficient mechanism to prune channels.
the public api should not be aware that we use a map of channels.
pruning should be done by understanding whose channels are no longer needed
