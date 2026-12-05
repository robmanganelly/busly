import { afterEach, expect, test } from "vitest";
import type { IWireEventCreator } from "@wire/core";
import { createDispatcher, createReceiver, dispatch, type Receiver } from "../src/index.ts";

// inline creator: adapters match by shape, no event library needed
function creator<P = void>(type: string) {
  const c = (payload: P) => ({ type, payload });
  return Object.assign(c, { type }) as ((payload: P) => { type: string; payload: P }) & { type: string };
}

let seq = 0;
const uid = (name: string) => `[test ${++seq}] ${name}`; // isolate tests: core registry is global
const flush = () => new Promise((r) => setTimeout(r));

const receivers: Receiver[] = [];
const rx = (...a: Parameters<typeof createReceiver>) => {
  const r = createReceiver(...a);
  receivers.push(r);
  return r;
};
afterEach(() => receivers.splice(0).forEach((r) => r.dispose()));

test("self-dispatching group delivers typed payload plus envelope meta", async () => {
  const events = { add: creator<number>(uid("add")), reset: creator(uid("reset")) };
  const d = createDispatcher(events, { source: "tab-a" });
  const got: unknown[] = [];
  rx().on(events.add, (e) => got.push([e.payload, e.source]));

  const { add } = d; // unbound use is fine
  add(5);
  d.reset();
  await flush();
  expect(got).toEqual([[5, "tab-a"]]);
});

test("source defaults to wire-js-adapter", async () => {
  const a = creator<number>(uid("a"));
  const got: string[] = [];
  rx().on(a, (e) => got.push(e.source));

  dispatch(a(1));
  createDispatcher({ a }).a(2);
  await flush();
  expect(got).toEqual(["wire-js-adapter", "wire-js-adapter"]);
});

test("every on handler runs before any lazy handler, regardless of subscription order", async () => {
  const a = creator<number>(uid("a"));
  const order: string[] = [];
  const r = rx();
  r.lazy(a, () => order.push("lazy1"));
  r.on(a, () => order.push("on1"));
  r.on(a, () => order.push("on2"));

  dispatch(a(1));
  await flush();
  expect(order).toEqual(["on1", "on2", "lazy1"]);
});

test("ordering holds across receivers: state update in B is seen by side effect in A", async () => {
  const saved = creator<number>(uid("saved"));
  const state = { count: 0 };
  const seen: number[] = [];
  const a = rx();
  const b = rx();
  a.lazy(saved, () => seen.push(state.count)); // subscribed first
  b.on(saved, (e) => (state.count = e.payload));

  dispatch(saved(7));
  await flush();
  expect(seen).toEqual([7]);
});

test("dispose only removes that receiver's handlers", async () => {
  const a = creator<number>(uid("a"));
  const got: string[] = [];
  const r1 = rx();
  const r2 = rx();
  r1.on(a, () => got.push("r1"));
  r2.on(a, () => got.push("r2"));
  r2.lazy(a, () => got.push("r2-lazy"));

  r1.dispose();
  dispatch(a(1));
  await flush();
  expect(got).toEqual(["r2", "r2-lazy"]);
});

test("one handler for several creators, duplicate types deduped", async () => {
  const a = creator<number>(uid("a"));
  const b = creator<string>(uid("b"));
  const got: unknown[] = [];
  rx().on([a, a, b] as IWireEventCreator[], (e) => got.push(e.payload));

  dispatch(a(1));
  dispatch(b("x"));
  await flush();
  expect(got).toEqual([1, "x"]);
});

test("unsubscribe and dispose stop delivery", async () => {
  const a = creator<number>(uid("a"));
  const r = rx();
  const got: number[] = [];
  const off = r.on(a, (e) => got.push(e.payload));
  r.lazy(a, (e) => got.push(e.payload * 10));

  dispatch(a(1));
  await flush();
  off();
  off(); // idempotent
  dispatch(a(2));
  await flush();
  r.dispose();
  dispatch(a(3));
  await flush();
  expect(got).toEqual([1, 10, 20]);

  r.on(a, (e) => got.push(e.payload)); // usable after dispose
  dispatch(a(4));
  await flush();
  expect(got).toEqual([1, 10, 20, 4]);
});

test("a throwing handler does not stop the others", async () => {
  const a = creator<number>(uid("a"));
  const errors: unknown[] = [];
  const onError = (e: ErrorEvent) => {
    errors.push(e.error);
    e.preventDefault();
  };
  window.addEventListener("error", onError);
  const got: string[] = [];
  const r = rx();
  r.on(a, () => {
    throw new Error("boom");
  });
  r.on(a, () => got.push("on"));
  r.lazy(a, () => got.push("lazy"));

  dispatch(a(1));
  await flush();
  window.removeEventListener("error", onError);
  expect(got).toEqual(["on", "lazy"]);
  expect(errors).toHaveLength(1);
});

test("server mode: dispatch and receive are no-ops", async () => {
  const a = creator<number>(uid("a"));
  const got: number[] = [];
  rx().on(a, (e) => got.push(e.payload));
  const off = rx({ server: true }).on(a, (e) => got.push(-1));
  off();

  createDispatcher({ a }, { server: true }).a(1);
  dispatch(a(2), { server: true });
  await flush();
  expect(got).toEqual([]);
});

test("rejects empty creator list", () => {
  expect(() => rx().on([], () => {})).toThrow(/at least one/);
});
