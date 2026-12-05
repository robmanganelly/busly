import { act, createElement, StrictMode, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, expect, test } from "vitest";
import { emit, type IWireEventCreator } from "@wire/core";
import { useWireDispatch, useWireEvent, WireProvider, type EventHandler } from "../src/index.ts";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function creator<P = void>(type: string) {
  const c = (payload: P) => ({ type, payload });
  return Object.assign(c, { type }) as ((payload: P) => { type: string; payload: P }) & { type: string };
}

let seq = 0;
const uid = (name: string) => `[react test ${++seq}] ${name}`; // core registry is global
const flush = () => act(() => new Promise<void>((r) => setTimeout(r)));

const roots: Root[] = [];
async function mount(node: ReactNode): Promise<Root> {
  const root = createRoot(document.createElement("div"));
  roots.push(root);
  await act(async () => root.render(node));
  return root;
}
afterEach(async () => {
  for (const r of roots.splice(0)) await act(async () => r.unmount());
});

function Listen<C extends IWireEventCreator>({ events, handler }: { events: C | readonly C[]; handler: EventHandler<C> }) {
  useWireEvent(events, handler);
  return null;
}

test("useWireDispatch sends typed payload with default source", async () => {
  const group = { add: creator<number>(uid("add")) };
  const got: unknown[] = [];
  let send!: ReturnType<typeof useWireDispatch<typeof group>>;
  function C() {
    send = useWireDispatch(group);
    useWireEvent(group.add, (e) => got.push([e.payload, e.source]));
    return null;
  }
  await mount(createElement(C));
  send.add(5);
  await flush();
  expect(got).toEqual([[5, "wire-react"]]);
});

test("WireProvider sets source; options override it", async () => {
  const group = { a: creator<number>(uid("a")) };
  const got: string[] = [];
  const sends: Array<{ a: (n: number) => void }> = [];
  function C({ source }: { source?: string }) {
    sends.push(useWireDispatch(group, source ? { source } : undefined));
    return null;
  }
  await mount(createElement(Listen, { events: group.a, handler: (e) => got.push(e.source) }));
  await mount(createElement(WireProvider, { source: "shell" }, createElement(C), createElement(C, { source: "own" })));
  sends.forEach((s) => s.a(1));
  await flush();
  expect(got).toEqual(["shell", "own"]);
});

test("dispatcher is stable across renders", async () => {
  const group = { a: creator(uid("a")) };
  const seen = new Set<unknown>();
  function C({ n }: { n: number }) {
    seen.add(useWireDispatch(group));
    return createElement("i", null, n);
  }
  const root = await mount(createElement(C, { n: 1 }));
  await act(async () => root.render(createElement(C, { n: 2 })));
  expect(seen.size).toBe(1);
});

test("calls latest handler without resubscribing; dedupes types", async () => {
  const a = creator<number>(uid("a"));
  const got: string[] = [];
  const el = (tag: string) => createElement(Listen<typeof a>, { events: [a, a], handler: (e) => got.push(`${tag}${e.payload}`) });
  const root = await mount(el("x"));
  await act(async () => root.render(el("y")));
  emit(a.type, 1);
  await flush();
  expect(got).toEqual(["y1"]);
});

test("multi-creator listener and unmount cleanup", async () => {
  const a = creator<number>(uid("a"));
  const b = creator<number>(uid("b"));
  const got: unknown[] = [];
  const root = await mount(createElement(Listen<typeof a | typeof b>, { events: [a, b], handler: (e) => got.push(e.payload) }));
  emit(a.type, 1);
  emit(b.type, 2);
  await flush();
  await act(async () => root.unmount());
  emit(a.type, 3);
  await flush();
  expect(got).toEqual([1, 2]);
});

test("StrictMode double mount delivers once", async () => {
  const a = creator<number>(uid("a"));
  let count = 0;
  await mount(createElement(StrictMode, null, createElement(Listen<typeof a>, { events: a, handler: () => count++ })));
  emit(a.type, 1);
  await flush();
  expect(count).toBe(1);
});

test("empty creator list throws", () => {
  function C() {
    useWireEvent([], () => {});
    return null;
  }
  expect(() => C()).toThrow(/at least one/);
});
