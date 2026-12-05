import { afterEach, describe, expect, it } from 'vitest';
import { createEnvironmentInjector, EnvironmentInjector, Injector } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { type Envelope, subscribe } from '@wire/core';
import { injectWireDispatch, WireDispatcher } from './dispatcher/dispatcher.service';
import { provideWireDispatcher } from './dispatcher/provider';

let seq = 0;
const group = () => {
  const id = seq++;
  const make = <P>(name: string) => {
    const type = `[dispatcher.spec ${id}] ${name}`;
    return Object.assign((payload: P) => ({ type, payload }), { type });
  };
  return { set: make<number>('set'), ping: make<void>('ping') };
};
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

/** Collects envelopes of the given types straight from core. */
function record(...types: string[]) {
  const seen: Envelope[] = [];
  const offs = types.map((type) => subscribe(type, (envelope) => seen.push(envelope)));
  return { seen, off: () => offs.forEach((off) => off()) };
}

describe('WireDispatcher', () => {
  let stop: (() => void) | undefined;
  afterEach(() => stop?.());

  it('emits type and payload with the default source', async () => {
    const ev = group();
    const rec = record(ev.set.type);
    stop = rec.off;

    TestBed.inject(WireDispatcher).dispatch(ev.set(5));
    await flush();

    expect(rec.seen).toHaveLength(1);
    expect(rec.seen[0]).toMatchObject({ type: ev.set.type, payload: 5, source: 'wire-ngx-adapter' });
  });

  it('throws synchronously for non-cloneable payloads', () => {
    expect(() =>
      TestBed.inject(WireDispatcher).dispatch({ type: 'x', payload: { fn: () => 1 } }),
    ).toThrow(DOMException);
  });
});

describe('provideWireDispatcher', () => {
  let stop: (() => void) | undefined;
  afterEach(() => stop?.());

  const dispatcherWith = (providers: ReturnType<typeof provideWireDispatcher>) =>
    createEnvironmentInjector(providers, TestBed.inject(EnvironmentInjector)).get(WireDispatcher);

  it('overrides source', async () => {
    const ev = group();
    const rec = record(ev.set.type);
    stop = rec.off;

    dispatcherWith(provideWireDispatcher({ source: 'shell' })).dispatch(ev.set(1));
    await flush();

    expect(rec.seen[0].source).toBe('shell');
  });

  it('works without arguments (defaults)', async () => {
    const ev = group();
    const rec = record(ev.set.type);
    stop = rec.off;

    dispatcherWith(provideWireDispatcher()).dispatch(ev.set(1));
    await flush();

    expect(rec.seen[0].source).toBe('wire-ngx-adapter');
  });

  it('scopes the override to its injector', async () => {
    const ev = group();
    const rec = record(ev.set.type);
    stop = rec.off;

    dispatcherWith(provideWireDispatcher({ source: 'child' })).dispatch(ev.set(1));
    TestBed.inject(WireDispatcher).dispatch(ev.set(2));
    await flush();

    expect(rec.seen.map((e) => e.source)).toEqual(['child', 'wire-ngx-adapter']);
  });
});

describe('injectWireDispatch', () => {
  let stop: (() => void) | undefined;
  afterEach(() => stop?.());

  it('creates one self-dispatching function per event, with and without payload', async () => {
    const ev = group();
    const rec = record(ev.set.type, ev.ping.type);
    stop = rec.off;

    const dispatch = TestBed.runInInjectionContext(() => injectWireDispatch(ev));
    expect(Object.keys(dispatch)).toEqual(['set', 'ping']);

    dispatch.set(3);
    dispatch.ping();
    await flush();

    expect(rec.seen.map(({ type, payload }) => ({ type, payload }))).toEqual([
      { type: ev.set.type, payload: 3 },
      { type: ev.ping.type, payload: undefined },
    ]);
  });

  it('accepts an explicit injector outside an injection context', async () => {
    const ev = group();
    const rec = record(ev.set.type);
    stop = rec.off;

    const dispatch = injectWireDispatch(ev, { injector: TestBed.inject(Injector) });
    dispatch.set(1);
    await flush();

    expect(rec.seen).toHaveLength(1);
  });

  it('uses the dispatcher from the given injector (custom source)', async () => {
    const ev = group();
    const rec = record(ev.set.type);
    stop = rec.off;
    const injector = createEnvironmentInjector(
      provideWireDispatcher({ source: 'mfe-a' }),
      TestBed.inject(EnvironmentInjector),
    );

    injectWireDispatch(ev, { injector }).set(1);
    await flush();

    expect(rec.seen[0].source).toBe('mfe-a');
  });

  it('throws outside an injection context without an injector', () => {
    expect(() => injectWireDispatch(group())).toThrow();
  });
});
