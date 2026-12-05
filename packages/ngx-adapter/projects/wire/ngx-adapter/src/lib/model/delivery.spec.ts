import { afterEach, describe, expect, it } from 'vitest';
import { emit } from '@wire/core';
import { type Subscription } from 'rxjs';
import { WireEvents } from '../dispatcher/events.service';
import { TestBed } from '@angular/core/testing';
import { isWireDelivered, isWireEvent, markDelivered } from './delivery';

/** Fresh instance per test (own bridges); `inject` needs an injection context. */
const newEvents = () => TestBed.runInInjectionContext(() => new WireEvents());

let seq = 0;
const creator = () => {
  const type = `[delivery.spec] ${seq++}`;
  return Object.assign((payload: number) => ({ type, payload }), { type });
};
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

describe('isWireEvent', () => {
  it('accepts creator output, including void payloads', () => {
    expect(isWireEvent({ type: 'a', payload: 1 })).toBe(true);
    expect(isWireEvent({ type: 'a', payload: undefined })).toBe(true);
  });

  it.each([
    ['null', null],
    ['undefined', undefined],
    ['string', 'a'],
    ['missing payload', { type: 'a' }],
    ['non-string type', { type: 1, payload: 1 }],
    ['domain object with type but no payload', { type: 'admin', name: 'x' }],
  ])('rejects %s', (_label, value) => {
    expect(isWireEvent(value)).toBe(false);
  });
});

describe('delivery mark', () => {
  const subs: Subscription[] = [];
  afterEach(() => {
    subs.splice(0).forEach((s) => s.unsubscribe());
  });

  it('marks events delivered by on and lazy, with one shared object per event', async () => {
    const ev = creator();
    const events = newEvents();
    const seen: { cohort: string; event: unknown }[] = [];

    subs.push(events.on(ev).subscribe((event) => seen.push({ cohort: 'on', event })));
    subs.push(events.lazy(ev).subscribe((event) => seen.push({ cohort: 'lazy', event })));

    emit(ev.type, 1);
    await flush();

    expect(seen.map((s) => s.cohort)).toEqual(['on', 'lazy']);
    expect(seen.every((s) => isWireDelivered(s.event))).toBe(true);
    expect(seen[0].event).toBe(seen[1].event);
  });

  it('does not mark freshly created events', () => {
    const ev = creator();
    expect(isWireDelivered(ev(1))).toBe(false);
  });

  it('is invisible to keys, JSON and spread', () => {
    const marked = markDelivered({ type: 'a', payload: 1 });

    expect(Object.keys(marked)).toEqual(['type', 'payload']);
    expect(JSON.stringify(marked)).toBe('{"type":"a","payload":1}');
    expect(isWireDelivered({ ...marked })).toBe(false);
  });

  it('does not survive structured clone (never crosses contexts)', () => {
    const marked = markDelivered({ type: 'a', payload: 1 });
    const cloned = structuredClone(marked);

    expect(cloned).toEqual({ type: 'a', payload: 1 });
    expect(isWireDelivered(cloned)).toBe(false);
  });

  it('copies instead of mutating the input', () => {
    const original = { type: 'a', payload: 1 };
    const marked = markDelivered(original);

    expect(marked).not.toBe(original);
    expect(isWireDelivered(original)).toBe(false);
  });

  it('rejects non-objects', () => {
    expect(isWireDelivered(null)).toBe(false);
    expect(isWireDelivered('a')).toBe(false);
    expect(isWireDelivered(undefined)).toBe(false);
  });
});
