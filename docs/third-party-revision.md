# ngx-adapter third-party revision

Date: 2026-12-05. Scope: `packages/ngx-adapter/projects/wire/ngx-adapter/src`. Ref: NgRx `modules/signals/events/src/{events-service,dispatcher,inject-dispatch}.ts`.

Goal: API mirror NgRx signals/events, no coupling. `lazy` method instead of 2 services — keep.

Verdict: dispatch side + ref-counting OK. Ordering guarantee broken.

## Bugs (B1–B3 confirmed via throwaway spec, all failed; B4 confirmed by reading NgRx source)

### B1 — `lazy` can fire before `on` [P1]

Where: `events.service.ts` `lazyStreamFor` (~L140).

#### Contract promised

README + class doc: per event, **all `on` listeners first, then all `lazy` listeners**. Same as NgRx: reducers update state, then effects run and read **new** state. Whole split exists for this one rule.

#### What happens now

Per type, one shared `on` stream (`IsolatingSubject`). `lazy` stream = **just another subscriber** of it + `observeOn(queueScheduler)`.

`queueScheduler` meaning: "if a queue task is already running, queue behind it; **else run now, sync**". Core delivers in a fresh microtask → no queue task running → `observeOn` defers nothing.

So `on` subject fans out to subscribers in **subscribe order**, and lazy bridge is one of them:

```text
subscribe order:  lazy(ev)  →  on(ev)
on-subject list:  [lazyBridge, onListener]

emit(ev) → core microtask → onSubject.next(e)
  1. lazyBridge → observeOn(queue) → no active queue → run sync → lazy handler  ❌ first
  2. onListener → on handler (state update)                                      ❌ second
```

Subscribe `on` first → order correct. Correctness depends on **who subscribed first**.

#### Why stakes high

- **Effects read stale state.** Example: `on(set)` → `patchState(count = payload)`; `lazy(set)` → `http.post('/save', store.count())`. Wrong order → saves **old** count. No error, no warning. Bad data persisted / sent.
- **Follow-up events carry stale data.** Effect dispatches `loadSuccess`/`analytics` built from state → other tabs + MFEs get wrong values. Wire is cross-context, so bug spreads past one app.
- **Subscribe order = accident, not design.** Set by: order in `withEventHandlers([...])` array, component/service instantiation order, lazy route load timing, `@defer`, store re-creation, HMR, refactors moving a line. Any of those flips behavior silently.
- **Heisenbug.** Works in dev / unit tests by luck of order, breaks in prod or after unrelated change. Hard to trace: both handlers run, just reversed.
- **Interleaving, not just swap.** Bridge sits at one fixed slot in `on` list. Any `on` listener subscribed **after** first `lazy` runs after all lazy handlers → some reducers before effects, some after. Heavy effect also blocks those later reducers. Not a timing split at all, just subscribe order.
- **Parity broken where it matters.** Code ported from NgRx (`ReducerEvents`→`on`, `Events`→`lazy`) assumes NgRx guarantee → compiles, runs, wrong.

#### NgRx reference

`Dispatcher.dispatch`: `reducerEvents.next(e)` (all reducers finish) **then** `queueScheduler.schedule(() => events.next(e))`. Order fixed by **dispatcher**, independent of subscribe order. Two separate subjects, not one chained off other.

#### Repro (ran, failed)

`lazy(ev).subscribe` then `on(ev).subscribe`, emit → got `['lazy','on']`, want `['on','lazy']`.

#### Fix

One core bridge per type, two subjects, fixed push order:

```ts
off = subscribe(type, (e) => { on$.next(e); lazy$.next(e); });
```

- `lazy$` no longer subscribes to `on$` → order set by bridge, like NgRx dispatcher.
- Shared ref-count across `on$` + `lazy$` subscribers; drop core registration at 0.
- Optional `queueScheduler.schedule(() => lazy$.next(e))` for NgRx look-alike (runs sync here anyway; real guarantee = line order).
- Test: lazy-subscribed-first still runs after `on`; plus mixed interleaved subscribes; plus teardown leaves core registry empty.

### B2 — duplicate creators → double delivery [P2]

- Where: `on` / `lazy` `merge(...)`.
- Repro: `on(a, a)`, emit once → 2 deliveries. NgRx filters via type map → 1.
- Fix: dedupe `[...new Set(events.map(e => e.type))]` before merge, both methods.
- Test: `on(a, a)` delivers once.

### B3 — shared mutable payload across listeners [P3, doc/dev-guard]

- Cause: core clones once per emit (`core/src/repeater.ts`), all local listeners share object. `on` handler mutating `payload` → `lazy` sees it (test got 999, want 1).
- NgRx same (shallow event copy, shared payload) → not parity bug. But inconsistent vs remote tabs (fresh clones).
- Fix: README note, or dev-mode `Object.freeze` envelope.

### B4 — README SignalStore recipe re-dispatches every Wire event into NgRx bus [P2]

- Where: README "Optional: SignalStore without Wire store features" + "Auto-redispatch footgun".
- NgRx `withEventHandlers` (`with-event-handlers.ts`): every value a handler emits → `if (isEventInstance(v) && !(SOURCE_TYPE in v)) dispatcher.dispatch(v)`. `isEventInstance` = any non-null object with `type`.
- NgRx `Events.on` tags events with `SOURCE_TYPE` symbol → pass-through via `tap` not re-dispatched. Wire envelopes have **no tag**.
- So recipe `events.on(x).pipe(tap(patchState...))` emits envelope → passes check → **NgRx `Dispatcher.dispatch(envelope)`**. Every Wire event that flows through a store handler gets re-dispatched into NgRx.
- Stakes:
  - Same `eventGroup` used for both buses → same type strings → NgRx reducers / handlers for that type fire **again** → double state updates.
  - NgRx handler that bridges to Wire (`dispatcher.dispatch` in `tap`) → Wire → NgRx → Wire loop risk.
  - Envelope extras (`v`, `ts`, `source`) leak into NgRx event stream.
- README footgun section wrong/incomplete: says only `map(() => someEvent())` hits NgRx. Plain pass-through also does.
- Fix: recipe ends every Wire-sourced handler with `ignoreElements()` (or `map(() => undefined)`); doc that. Optional helper operator exported by adapter (no NgRx import needed). Don't import NgRx `SOURCE_TYPE` → coupling + not public API.
- Related: no `catchError` in `withEventHandlers` → throw in a handler kills that handler for store life. Same as NgRx, but note in recipe.

## Robustness

- **R1 `IsolatingSubject` redundant — VERIFIED.** Probe: plain `share()` + throwing consumer + throwing operator → other subscriber still got `[1, 2]`, `next` never threw. RxJS 7.8 Subscriber catches consumer throws (async report); operator errors → downstream `error`. Safe to drop (−~50 LOC). Keep isolation test as regression guard.
- **R2 SSR cross-request leak.** Core registry = module global. Concurrent SSR requests share it → events cross requests. Fix: no-op `WireEvents`/`WireDispatcher` on server (`isPlatformServer`) or document.
- **R3 zone apps.** Handlers run in zone of `emit` / first `subscribe`. Emit from non-Angular MFE → outside zone → no CD. Zoneless (ng22 default) fine. If zone supported → `ngZone.run` around `next`.
- **R4 unsub/resub same tick drops in-flight event** (core `set.has(hd)` check). Edge. Document.
- **R5 no tests.** `dispatcher.spec.ts` = existence only. Need below.
- **R6 remote payload unvalidated — WON'T FIX (by design).** Core checks only `v`; payload shape not validated. Decision: wire stays validation-free (no zod / schema coupling). Shape mismatch (e.g. MFE deploy skew) = business-logic error → caught by e2e tests, not the bus. Wire not responsible for guarding bad engineering.
- **R7 (core) non-cloneable payload inconsistent.** Channel present → `postMessage` throws `DataCloneError` at dispatch. No channel (SSR / old env) + no local subscribers → silent success. No channel + local subscribers → throws from `structuredClone`. Same bad payload, 3 behaviors. Fix in core: always `structuredClone` (or validate) before post/propagate.
- **R8 nit: stream caches never pruned.** `streams` / `lazyStreams` Maps keep 1 Observable per type ever seen. Small; fine unless dynamic type strings. Moot if B1 rewrite prunes bridge on ref-count 0.

## API parity

| Item | Status |
| --- | --- |
| `dispatch(event)` | ok |
| `injectWireDispatch` + `{injector}` | ok. No callable scope form `dispatch({scope})` — fine (no hierarchy), port break for `dispatch({scope:'self'}).x()` |
| `on(...)` typing/overloads | ok. No zero-arg = deliberate |
| `ReducerEvents.on`→`on`, `Events.on`→`lazy` | ok concept, broken ordering (B1) |
| `provideDispatcher(options)` | **A1**: same name as NgRx `provideDispatcher()` (no args, scoped services) → diff semantics, clash when both imported. Rename `provideWireDispatcher`. `Partial<EventOptions>` pointless (all optional) → `options?: EventOptions` |
| `untracked()` around dispatch | not needed (async delivery) |

## Fix plan

- [x] B1 single bridge, fixed order — applied, pending review (`events.service.ts`, `events.service.spec.ts`)
- [ ] B2 dedupe types
- [ ] Tests: ordering, dedupe, ref-count teardown (core registry empty after last unsub), error isolation, multi-creator merge, injectWireDispatch, provider options
- [ ] A1 rename `provideDispatcher` → `provideWireDispatcher`, optional param; update README + public API
- [ ] B4 fix README recipe (`ignoreElements()`), rewrite footgun section; consider helper operator
- [x] R1 drop `IsolatingSubject` → plain `Subject` in bridge, isolation tests added — applied, pending review
- [ ] R2 SSR guard or doc
- [ ] R7 core: consistent clone failure
- [ ] B3 / R3 / R4 README notes
