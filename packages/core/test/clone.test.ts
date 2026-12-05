import { describe, expect, test } from "vitest";
import { emit, subscribe } from "../src/index.js";

const notCloneable = () => ({ fn: () => 1 });
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

describe("emit clone behaviour (channel available)", () => {
  test("non-cloneable payload throws with no local subscribers", () => {
    expect(() => emit("clone:none", notCloneable())).toThrow(DOMException);
  });

  test("non-cloneable payload throws with local subscribers and delivers nothing", async () => {
    const received: unknown[] = [];
    const off = subscribe("clone:subs", (envelope) => received.push(envelope));

    expect(() => emit("clone:subs", notCloneable())).toThrow(DOMException);
    await flush();
    off();

    expect(received).toEqual([]);
  });

  test("local handlers get a copy, not the emitter's object", async () => {
    const payload = { n: 1 };
    let seen: { n: number } | undefined;
    const off = subscribe<{ n: number }>("clone:copy", (envelope) => (seen = envelope.payload));

    emit("clone:copy", payload);
    payload.n = 2; // mutate after emit
    await flush();
    off();

    expect(seen).toEqual({ n: 1 });
    expect(seen).not.toBe(payload);
  });
});
