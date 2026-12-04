# wire

Framework-agnostic event bus for microfrontends and multi-tab coordination using BroadcastChannel.

## Packages

- `@wire/core` — pure JS event bus + envelope schemas
- `@wire/js-adapter` — vanilla JS adapter
- `@wire/ngx-adapter` — Angular adapter

## Setup

```bash
pnpm install
pnpm build
```

Core never imports from adapters. This is enforced by oxlint `no-restricted-imports` in `.oxlintrc.json`.
