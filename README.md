# busly

Framework-agnostic event bus for microfrontends and multi-tab coordination using BroadcastChannel.

[Official docs](https://busly.obsidiancodes.com)

## Packages

- `@busly/core` — pure JS event bus + envelope schemas
- `@busly/events` — `eventGroup` / `type` event creators, NgRx-shaped
- `@busly/js` — vanilla JS adapter
- `@busly/react` — React hooks (`useBusDispatch`, `useBusEvent`, `BusProvider`)
- `@busly/zustand` — Zustand stores reduced from Busly events (`busly`, `busReducer`, `on`)
- `@busly/angular` — Angular adapter
- `@busly/ngrx` — NgRx SignalStore features on the bus (`withBusReducer`, `on`, `withBusEventHandlers`)

## How delivery works

- `emit` clones the envelope first. Payload not structured-cloneable → `DataCloneError`, nothing delivered anywhere.
- Then it posts to the BroadcastChannel `@busly/core` (other contexts) and delivers the clone to handlers in this context, one microtask per handler.
- Receivers get a copy taken at emit time. Sender owns what goes in the payload; receivers can't read the sender's state.
- Incoming channel messages must be well-formed envelopes (`v`, `type`, `source`, `ts`, `payload` key). Anything else is ignored. The payload itself is never validated: payload shape is a contract between apps, covered by e2e tests.

### One core per page, or one per microfrontend

- **Shared core** (one instance per page, e.g. a module-federation singleton): same-page delivery is local, a microtask. Other tabs get it through the channel.
- **Separate copies** (each microfrontend bundles its own core): same-page delivery goes through the channel between copies. Still exactly once per listener, but a task later and with an extra serialization. Share core when you can.
- Copies with a different envelope version (`v`) or channel name ignore each other's events, silently. Upgrade every microfrontend's core together.

## Security

Same origin is trusted. Any script on the origin can post to the channel, as it can read storage or call your APIs. The envelope check prevents accidental collisions with other libraries, not attacks.

## Server-side rendering

Core keeps listeners in one registry per JavaScript process. On a Node server that process renders many requests, so events would cross requests. Node also has `BroadcastChannel`, so core's channel would reach other worker threads in the same process.

Rule: **Busly never emits or listens on the server.**

- `@busly/angular` disables itself on the server.
- Every framework adapter must do the same. React: `useEffect` and event handlers never run on the server, but render bodies, server components and server actions do, so the adapter guards `dispatch` and subscriptions itself.
- Using core directly in server code: guard it yourself.
- Users dispatch from browser-only code. State the server HTML needs comes from the app's own data, not from Busly events. Hydration needs nothing special.

SSR support is on the [roadmap](documentation/roadmap.md), in triage.

## Docs

Docs site source: `packages/docs` (VitePress). Package pages live in the site. Each package README is a short overview and a docs link.

```bash
pnpm --filter @busly/docs dev      # local dev server
pnpm --filter @busly/docs build    # output: packages/docs/.vitepress/dist
pnpm --filter @busly/docs preview  # serve the built site
```

## Setup

```bash
pnpm install
pnpm build
```

Core never imports from adapters. This is enforced by oxlint `no-restricted-imports` in `.oxlintrc.json`.

## Contributing

Contributions are welcome. Please open an issue first: see [CONTRIBUTING.md](CONTRIBUTING.md).
