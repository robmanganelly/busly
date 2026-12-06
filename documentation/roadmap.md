# Roadmap

## Triage

### SSR support

Today Busly does nothing on the server: adapters disable themselves, and core must not be used in server code. Core keeps one listener registry per process, so on a Node server events would cross requests (and worker threads, through Node's `BroadcastChannel`).

Possible direction: core adds a private bus that each server-side app creates for itself, with its own registry and no channel. The browser keeps the shared bus unchanged. Not decided.
