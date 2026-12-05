import { afterEach, describe, expect, it } from 'vitest';
import { createEnvironmentInjector, EnvironmentInjector, PLATFORM_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { emit, type Envelope, subscribe } from '@wire/core';
import { WireDispatcher } from './dispatcher/dispatcher.service';
import { WireEvents } from './dispatcher/events.service';

let seq = 0;
const creator = () => {
  const type = `[ssr.spec] ${seq++}`;
  return Object.assign((payload: number) => ({ type, payload }), { type });
};
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

/** Services as created in a server app (PLATFORM_ID = 'server'). */
function serverInjector() {
  return createEnvironmentInjector(
    [{ provide: PLATFORM_ID, useValue: 'server' }, WireDispatcher, WireEvents],
    TestBed.inject(EnvironmentInjector),
  );
}

describe('SSR (server platform)', () => {
  const offs: (() => void)[] = [];
  afterEach(() => offs.splice(0).forEach((off) => off()));

  it('dispatch is a no-op: nothing reaches core', async () => {
    const ev = creator();
    const seen: Envelope[] = [];
    offs.push(subscribe(ev.type, (envelope) => seen.push(envelope)));

    serverInjector().get(WireDispatcher).dispatch(ev(1));
    await flush();

    expect(seen).toEqual([]);
  });

  it('dispatch does not throw for non-cloneable payloads (nothing is sent)', () => {
    expect(() =>
      serverInjector().get(WireDispatcher).dispatch({ type: 'x', payload: { fn: () => 1 } }),
    ).not.toThrow();
  });

  it('on and lazy complete immediately and never receive core events', async () => {
    const ev = creator();
    const events = serverInjector().get(WireEvents);
    const log: string[] = [];

    events.on(ev).subscribe({ next: () => log.push('on'), complete: () => log.push('on:complete') });
    events.lazy(ev).subscribe({ next: () => log.push('lazy'), complete: () => log.push('lazy:complete') });
    emit(ev.type, 1);
    await flush();

    expect(log).toEqual(['on:complete', 'lazy:complete']);
  });

  it('still validates arguments on the server', () => {
    const events = serverInjector().get(WireEvents);
    expect(() => (events.on as () => unknown)()).toThrow(/at least one event creator/);
  });
});
