import { afterEach, expect, test } from "vitest";
import { createStore } from "zustand/vanilla";
import { create } from "zustand";
import { emit } from "@busly/core";
import { createReceiver, type Receiver } from "@busly/js";
import { subscribeWithSelector } from "zustand/middleware";
import { on, busly, busReducer } from "../src/index.ts";

function creator<P = void>(type: string) {
  const c = (payload: P) => ({ type, payload });
  return Object.assign(c, { type }) as ((payload: P) => { type: string; payload: P }) & { type: string };
}

let seq = 0;
const uid = (name: string) => `[zustand test ${++seq}] ${name}`; // core registry is global
const flush = () => new Promise((r) => setTimeout(r));

const cleanups: Array<() => void> = [];
const receivers: Receiver[] = [];
afterEach(() => {
  cleanups.splice(0).forEach((off) => off());
  receivers.splice(0).forEach((r) => r.dispose());
});

test("reducer updates the store; lazy subscribed first still reads reduced state", async () => {
  const set = creator<number>(uid("set"));
  const store = createStore<{ count: number; label: string }>()(() => ({ count: 0, label: "x" }));
  const seen: number[] = [];

  const rx = createReceiver();
  receivers.push(rx);
  rx.lazy(set, () => seen.push(store.getState().count)); // before the reducer exists

  cleanups.push(busReducer(store, on(set, ({ payload }) => ({ count: payload }))));

  emit(set.type, 7);
  await flush();
  expect(store.getState()).toEqual({ count: 7, label: "x" }); // partial merged
  expect(seen).toEqual([7]);
});

test("works with the hook store from create; cases for one type apply in order", async () => {
  const inc = creator(uid("inc"));
  const useCounter = create<{ count: number }>()(() => ({ count: 1 }));

  cleanups.push(
    busReducer(
      useCounter,
      on(inc, (_e, s) => ({ count: s.count + 1 })),
      on(inc, (_e, s) => ({ count: s.count * 10 })),
    ),
  );

  emit(inc.type, undefined);
  await flush();
  expect(useCounter.getState().count).toBe(20);
});

test("multi-creator case gets typed events plus envelope meta", async () => {
  const a = creator<number>(uid("a"));
  const b = creator<number>(uid("b"));
  const store = createStore<{ log: string[] }>()(() => ({ log: [] }));

  cleanups.push(busReducer(store, on(a, b, (e, s) => ({ log: [...s.log, `${e.payload}:${e.source}`] }))));

  emit(a.type, 1, { source: "s1" });
  emit(b.type, 2, { source: "s2" });
  await flush();
  expect(store.getState().log).toEqual(["1:s1", "2:s2"]);
});

test("dispose stops reducing", async () => {
  const set = creator<number>(uid("set"));
  const store = createStore<{ count: number }>()(() => ({ count: 0 }));
  const off = busReducer(store, on(set, ({ payload }) => ({ count: payload })));

  off();
  emit(set.type, 5);
  await flush();
  expect(store.getState().count).toBe(0);
});

test("on() without creators throws", () => {
  expect(() => (on as (...a: unknown[]) => unknown)(() => ({}))).toThrow(/at least one/);
});

test("busly middleware reduces events into a create() store", async () => {
  const set = creator<number>(uid("set"));
  const useCounter = create<{ count: number; bump: () => void }>()(
    busly(
      (_set, get) => ({ count: 0, bump: () => emit(set.type, get().count + 1) }),
      on(set, ({ payload }) => ({ count: payload })),
    ),
  );

  useCounter.getState().bump();
  await flush();
  expect(useCounter.getState().count).toBe(1);
});

test("busly composes with other middleware", async () => {
  const set = creator<number>(uid("set"));
  const store = createStore<{ count: number }>()(
    subscribeWithSelector(busly(() => ({ count: 0 }), on(set, ({ payload }) => ({ count: payload })))),
  );
  const seen: number[] = [];
  store.subscribe((s) => s.count, (c) => seen.push(c)); // subscribeWithSelector API survives

  emit(set.type, 3);
  await flush();
  expect(seen).toEqual([3]);
});
