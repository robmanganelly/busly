# `@busly/zustand`

Busly is a framework-agnostic event bus for microfrontends and multi-tab coordination using BroadcastChannel.

`@busly/zustand` reduces Busly events into a Zustand store: the `busly(init, on(event, reducer))` middleware, or `busReducer(store, ...)` for an existing store. Effects and dispatch come from `@busly/js`.

[Official docs](https://busly.obsidiancodes.com/packages/zustand)
