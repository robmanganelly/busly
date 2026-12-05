import { describe, it, expect, afterEach, beforeEach } from 'vitest';
import { emit } from '@wire/core';
import { config, map, type Subscription } from 'rxjs';
import { WireEvents } from './events.service';
import { TestBed } from '@angular/core/testing';

/** Fresh instance per test (own bridges); `inject` needs an injection context. */
const newEvents = () => TestBed.runInInjectionContext(() => new WireEvents());

let seq = 0;
/** Unique type per test: core registry is module-global. */
const creator = () => {
  const type = `[events.service.spec] ${seq++}`;
  return Object.assign((payload: number) => ({ type, payload }), { type });
};

/** Core delivers on microtasks; a macrotask flushes them all. */
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

describe('WireEvents ordering (B1)', () => {
  const subs: Subscription[] = [];
  afterEach(() => {
    subs.splice(0).forEach((s) => s.unsubscribe());
  });

  it('runs on before lazy when lazy subscribed first', async () => {
    const ev = creator();
    const events = newEvents();
    const log: string[] = [];

    subs.push(events.lazy(ev).subscribe(() => log.push('lazy')));
    subs.push(events.on(ev).subscribe(() => log.push('on')));

    emit(ev.type, 1);
    await flush();

    expect(log).toEqual(['on', 'lazy']);
  });

  it('runs every on before every lazy with interleaved subscriptions', async () => {
    const ev = creator();
    const events = newEvents();
    const log: string[] = [];

    subs.push(events.on(ev).subscribe(() => log.push('on1')));
    subs.push(events.lazy(ev).subscribe(() => log.push('lazy1')));
    subs.push(events.on(ev).subscribe(() => log.push('on2')));
    subs.push(events.lazy(ev).subscribe(() => log.push('lazy2')));
    subs.push(events.on(ev).subscribe(() => log.push('on3')));

    emit(ev.type, 1);
    await flush();

    expect(log).toEqual(['on1', 'on2', 'on3', 'lazy1', 'lazy2']);
  });

  it('keeps order per event across consecutive emits', async () => {
    const ev = creator();
    const events = newEvents();
    const log: string[] = [];

    subs.push(events.lazy(ev).subscribe(({ payload }) => log.push(`lazy${payload}`)));
    subs.push(events.on(ev).subscribe(({ payload }) => log.push(`on${payload}`)));

    emit(ev.type, 1);
    emit(ev.type, 2);
    await flush();

    expect(log).toEqual(['on1', 'lazy1', 'on2', 'lazy2']);
  });

  it('lazy handler sees state written by on handler', async () => {
    const ev = creator();
    const events = newEvents();
    let state = 0;
    let seenByEffect: number | undefined;

    subs.push(events.lazy(ev).subscribe(() => (seenByEffect = state)));
    subs.push(events.on(ev).subscribe(({ payload }) => (state = payload)));

    emit(ev.type, 42);
    await flush();

    expect(seenByEffect).toBe(42);
  });

  it('delivers an event emitted from an on handler after the current lazy fan-out', async () => {
    const a = creator();
    const b = creator();
    const events = newEvents();
    const log: string[] = [];

    subs.push(
      events.on(a).subscribe(() => {
        log.push('on:a');
        emit(b.type, 2); // nested emit: must not interleave with a's fan-out
      }),
    );
    subs.push(events.lazy(a).subscribe(() => log.push('lazy:a')));
    subs.push(events.on(b).subscribe(() => log.push('on:b')));
    subs.push(events.lazy(b).subscribe(() => log.push('lazy:b')));

    emit(a.type, 1);
    await flush();

    expect(log).toEqual(['on:a', 'lazy:a', 'on:b', 'lazy:b']);
  });

  it('keeps on-before-lazy for multi-creator listeners', async () => {
    const a = creator();
    const b = creator();
    const events = newEvents();
    const log: string[] = [];

    subs.push(events.lazy(a, b).subscribe(({ type }) => log.push(`lazy:${type === a.type ? 'a' : 'b'}`)));
    subs.push(events.on(a, b).subscribe(({ type }) => log.push(`on:${type === a.type ? 'a' : 'b'}`)));

    emit(a.type, 1);
    emit(b.type, 2);
    await flush();

    expect(log).toEqual(['on:a', 'lazy:a', 'on:b', 'lazy:b']);
  });
});

describe('WireEvents type dedupe (B2)', () => {
  const subs: Subscription[] = [];
  afterEach(() => {
    subs.splice(0).forEach((s) => s.unsubscribe());
  });

  it('on(a, a) delivers each event once', async () => {
    const a = creator();
    const events = newEvents();
    let count = 0;

    subs.push(events.on(a, a).subscribe(() => count++));

    emit(a.type, 1);
    await flush();

    expect(count).toBe(1);
  });

  it('lazy(a, a) delivers each event once', async () => {
    const a = creator();
    const events = newEvents();
    let count = 0;

    subs.push(events.lazy(a, a).subscribe(() => count++));

    emit(a.type, 1);
    await flush();

    expect(count).toBe(1);
  });

  it('distinct creators sharing a type string deliver once', async () => {
    const a = creator();
    const twin = Object.assign((payload: number) => ({ type: a.type, payload }), { type: a.type });
    const events = newEvents();
    let count = 0;

    subs.push(events.on(a, twin).subscribe(() => count++));

    emit(a.type, 1);
    await flush();

    expect(count).toBe(1);
  });

  it('dedupe keeps the other types: on(a, b, a) gets both a and b once', async () => {
    const a = creator();
    const b = creator();
    const events = newEvents();
    const seen: unknown[] = [];

    subs.push(events.on(a, b, a).subscribe(({ payload }) => seen.push(payload)));

    emit(a.type, 1);
    emit(b.type, 2);
    await flush();

    expect(seen).toEqual([1, 2]);
  });
});

describe('WireEvents error isolation (R1)', () => {
  const subs: Subscription[] = [];
  /** RxJS reports consumer errors via `config.onUnhandledError`; capture instead of rethrowing async. */
  const reported: unknown[] = [];
  const original = config.onUnhandledError;

  beforeEach(() => {
    reported.length = 0;
    config.onUnhandledError = (err) => reported.push(err);
  });

  afterEach(() => {
    subs.splice(0).forEach((s) => s.unsubscribe());
    config.onUnhandledError = original;
  });

  it('throwing on subscriber does not stop other on listeners or lazy', async () => {
    const ev = creator();
    const events = newEvents();
    const log: string[] = [];

    subs.push(
      events.on(ev).subscribe(() => {
        throw new Error('boom');
      }),
    );
    subs.push(events.on(ev).subscribe(() => log.push('on')));
    subs.push(events.lazy(ev).subscribe(() => log.push('lazy')));

    emit(ev.type, 1);
    await flush();
    emit(ev.type, 2);
    await flush();

    expect(log).toEqual(['on', 'lazy', 'on', 'lazy']);
    await flush(); // RxJS reports on a timeout queued after the delivery microtask
    expect(reported.map((e) => (e as Error).message)).toEqual(['boom', 'boom']);
  });

  it('throwing operator errors only its own stream; bridge keeps delivering', async () => {
    const ev = creator();
    const events = newEvents();
    const log: string[] = [];
    let erroredWith: unknown;

    subs.push(
      events
        .on(ev)
        .pipe(
          map(() => {
            throw new Error('op');
          }),
        )
        .subscribe({ error: (e) => (erroredWith = e) }),
    );
    subs.push(events.on(ev).subscribe(() => log.push('on')));
    subs.push(events.lazy(ev).subscribe(() => log.push('lazy')));

    emit(ev.type, 1);
    await flush();
    emit(ev.type, 2);
    await flush();

    expect((erroredWith as Error).message).toBe('op');
    expect(log).toEqual(['on', 'lazy', 'on', 'lazy']);
  });
});

describe('WireEvents ref-counting', () => {
  it('shares the core subscription across on and lazy, and stops after the last unsubscribe', async () => {
    const ev = creator();
    const events = newEvents();
    const log: string[] = [];

    const on = events.on(ev).subscribe(() => log.push('on'));
    const lazy = events.lazy(ev).subscribe(() => log.push('lazy'));

    on.unsubscribe();
    emit(ev.type, 1);
    await flush();
    expect(log).toEqual(['lazy']); // lazy alone keeps the bridge alive

    lazy.unsubscribe();
    emit(ev.type, 2);
    await flush();
    expect(log).toEqual(['lazy']); // nothing delivered after last unsubscribe
  });

  it('reconnects when a held Observable is resubscribed', async () => {
    const ev = creator();
    const events = newEvents();
    const on$ = events.on(ev);
    const lazy$ = events.lazy(ev);
    const log: string[] = [];

    on$.subscribe().unsubscribe();

    const s1 = lazy$.subscribe(() => log.push('lazy'));
    const s2 = on$.subscribe(() => log.push('on'));
    emit(ev.type, 1);
    await flush();
    s1.unsubscribe();
    s2.unsubscribe();

    expect(log).toEqual(['on', 'lazy']); // exactly once each, still ordered
  });
});
