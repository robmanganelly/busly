# `@wire/zustand`

Wire is a framework-agnostic event bus for microfrontends and multi-tab coordination using BroadcastChannel.

`@wire/zustand` reduces Wire events into a Zustand store: the `wire(init, on(event, reducer))` middleware, or `wireReducer(store, ...)` for an existing store. Effects and dispatch come from `@wire/js`.

[Official docs]()
