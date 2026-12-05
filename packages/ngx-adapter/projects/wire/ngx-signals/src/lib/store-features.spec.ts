import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createEnvironmentInjector, EnvironmentInjector, inject } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { signalStore, withState } from '@ngrx/signals';
import { emit } from '@wire/core';
import { WireEvents } from '@wire/ngx-adapter';
import { config, filter, map, type Subscription, tap } from 'rxjs';
import { on } from './case-reducer';
import { withWireEventHandlers } from './with-wire-event-handlers';
import { withWireReducer } from './with-wire-reducer';

let seq = 0;
/** Unique types per test: the core registry is module-global. */
function counterEvents() {
  const id = seq++;
  const make = <P>(name: string) => {
    const type = `[store-features.spec ${id}] ${name}`;
    return Object.assign((payload: P) => ({ type, payload }), { type });
  };
  return {
    set: make<number>('set'),
    increment: make<void>('increment'),
    saved: make<number>('saved'),
  };
}

/** Core delivers on microtasks, remote on tasks; a macrotask flushes local delivery. */
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

/** Each store gets its own injector so it can be destroyed independently. */
function create<T>(Store: new () => T): { store: T; destroy: () => void } {
  const injector = createEnvironmentInjector([Store], TestBed.inject(EnvironmentInjector));
  return { store: injector.get(Store), destroy: () => injector.destroy() };
}

describe('on()', () => {
  it('splits events and reducer', () => {
    const ev = counterEvents();
    const reducer = () => ({});
    const result = on(ev.set, ev.increment, reducer);

    expect(result.events).toEqual([ev.set, ev.increment]);
    expect(result.reducer).toBe(reducer);
  });

  it('throws without event creators (no listen-all)', () => {
    expect(() => (on as (...args: unknown[]) => unknown)(() => ({}))).toThrow(/at least one event creator/);
  });
});

describe('withWireReducer', () => {
  it('applies partial state, updaters and arrays of both', async () => {
    const ev = counterEvents();
    const Store = signalStore(
      withState({ count: 0, label: '' }),
      withWireReducer(
        on(ev.set, ({ payload }) => ({ count: payload })),
        on(ev.increment, () => [(state) => ({ count: state.count + 1 }), { label: 'inc' }]),
      ),
    );
    const { store, destroy } = create(Store);

    emit(ev.set.type, 10);
    await flush();
    expect(store.count()).toBe(10);

    emit(ev.increment.type, undefined);
    await flush();
    expect(store.count()).toBe(11);
    expect(store.label()).toBe('inc');

    destroy();
  });

  it('one case reducer can handle several events', async () => {
    const ev = counterEvents();
    const Store = signalStore(
      withState({ last: '' }),
      withWireReducer(on(ev.set, ev.increment, ({ type }) => ({ last: type }))),
    );
    const { store, destroy } = create(Store);

    emit(ev.increment.type, undefined);
    await flush();
    expect(store.last()).toBe(ev.increment.type);

    destroy();
  });

  it('does not re-dispatch the events it reduces', async () => {
    const ev = counterEvents();
    const Store = signalStore(
      withState({ count: 0 }),
      withWireReducer(on(ev.set, ({ payload }) => ({ count: payload }))),
    );
    const { destroy } = create(Store);
    let deliveries = 0;
    const sub = TestBed.inject(WireEvents)
      .on(ev.set)
      .subscribe(() => deliveries++);

    emit(ev.set.type, 1);
    await flush();
    await flush();

    expect(deliveries).toBe(1);
    sub.unsubscribe();
    destroy();
  });

  it('stops reducing after the store is destroyed', async () => {
    const ev = counterEvents();
    const Store = signalStore(
      withState({ count: 0 }),
      withWireReducer(on(ev.set, ({ payload }) => ({ count: payload }))),
    );
    const { store, destroy } = create(Store);

    destroy();
    emit(ev.set.type, 5);
    await flush();

    expect(store.count()).toBe(0);
  });
});

describe('withWireEventHandlers', () => {
  const subs: Subscription[] = [];
  afterEach(() => {
    subs.splice(0).forEach((s) => s.unsubscribe());
  });

  it('lazy handlers read state already reduced, even when declared before the reducer', async () => {
    const ev = counterEvents();
    const seen: number[] = [];
    const Store = signalStore(
      withState({ count: 0 }),
      // handlers first on purpose: order is set by the on → lazy cohorts, not feature order
      withWireEventHandlers((store, events = inject(WireEvents)) => [
        events.lazy(ev.set).pipe(tap(() => seen.push(store.count()))),
      ]),
      withWireReducer(on(ev.set, ({ payload }) => ({ count: payload }))),
    );
    const { destroy } = create(Store);

    emit(ev.set.type, 7);
    await flush();

    expect(seen).toEqual([7]);
    destroy();
  });

  it('dispatches new events on Wire', async () => {
    const ev = counterEvents();
    const Store = signalStore(
      withState({ count: 0 }),
      withWireEventHandlers((_store, events = inject(WireEvents)) => ({
        save$: events.lazy(ev.set).pipe(map(({ payload }) => ev.saved(payload))),
      })),
    );
    const { destroy } = create(Store);
    const saved: number[] = [];
    subs.push(
      TestBed.inject(WireEvents)
        .on(ev.saved)
        .subscribe(({ payload }) => saved.push(payload)),
    );

    emit(ev.set.type, 3);
    await flush();
    await flush();

    expect(saved).toEqual([3]);
    destroy();
  });

  it('never re-dispatches a passed-through event (no loop)', async () => {
    const ev = counterEvents();
    const Store = signalStore(
      withState({}),
      withWireEventHandlers((_store, events = inject(WireEvents)) => [
        events.lazy(ev.set).pipe(tap(() => undefined)),
        events.on(ev.set),
      ]),
    );
    const { destroy } = create(Store);
    let deliveries = 0;
    subs.push(
      TestBed.inject(WireEvents)
        .on(ev.set)
        .subscribe(() => deliveries++),
    );

    emit(ev.set.type, 1);
    await flush();
    await flush();
    await flush();

    expect(deliveries).toBe(1);
    destroy();
  });

  it('a spread copy counts as a new event and is dispatched', async () => {
    const ev = counterEvents();
    const Store = signalStore(
      withState({}),
      withWireEventHandlers((_store, events = inject(WireEvents)) => [
        events.lazy(ev.set).pipe(map((event) => ({ ...event, type: ev.saved.type }))),
      ]),
    );
    const { destroy } = create(Store);
    const saved: unknown[] = [];
    subs.push(
      TestBed.inject(WireEvents)
        .on(ev.saved)
        .subscribe(({ payload }) => saved.push(payload)),
    );

    emit(ev.set.type, 9);
    await flush();
    await flush();

    expect(saved).toEqual([9]);
    destroy();
  });

  it('ignores non-event emissions (no payload key, primitives, tuples)', async () => {
    const ev = counterEvents();
    const Store = signalStore(
      withState({}),
      withWireEventHandlers((_store, events = inject(WireEvents)) => [
        events.lazy(ev.set).pipe(map(() => ({ type: ev.saved.type, name: 'domain object' }))),
        events.lazy(ev.set).pipe(map(() => 42)),
        events.lazy(ev.set).pipe(map(() => [ev.saved(1), { scope: 'global' }])),
      ]),
    );
    const { destroy } = create(Store);
    const saved: unknown[] = [];
    subs.push(
      TestBed.inject(WireEvents)
        .on(ev.saved)
        .subscribe((event) => saved.push(event)),
    );

    emit(ev.set.type, 1);
    await flush();
    await flush();

    expect(saved).toEqual([]);
    destroy();
  });

  it('unsubscribes handlers when the store is destroyed', async () => {
    const ev = counterEvents();
    let calls = 0;
    const Store = signalStore(
      withState({}),
      withWireEventHandlers((_store, events = inject(WireEvents)) => [
        events.lazy(ev.set).pipe(tap(() => calls++)),
      ]),
    );
    const { destroy } = create(Store);

    emit(ev.set.type, 1);
    await flush();
    destroy();
    emit(ev.set.type, 2);
    await flush();

    expect(calls).toBe(1);
  });

  describe('errors', () => {
    const original = config.onUnhandledError;
    const reported: unknown[] = [];
    beforeEach(() => {
      reported.length = 0;
      config.onUnhandledError = (err) => reported.push(err);
    });
    afterEach(() => {
      config.onUnhandledError = original;
    });

    it('a failing handler ends only itself; other handlers keep running', async () => {
      const ev = counterEvents();
      const handled: number[] = [];
      const Store = signalStore(
        withState({}),
        withWireEventHandlers((_store, events = inject(WireEvents)) => [
          events.lazy(ev.set).pipe(
            filter(({ payload }) => payload === 1),
            map(() => {
              throw new Error('handler failed');
            }),
          ),
          events.lazy(ev.set).pipe(tap(({ payload }) => handled.push(payload))),
        ]),
      );
      const { destroy } = create(Store);

      emit(ev.set.type, 1);
      await flush();
      emit(ev.set.type, 2);
      await flush();
      await flush();

      expect(handled).toEqual([1, 2]);
      expect(reported.map((e) => (e as Error).message)).toEqual(['handler failed']);
      destroy();
    });
  });
});

