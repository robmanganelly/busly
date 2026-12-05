import { describe, expect, test, vi } from "vitest";

// Simulate an environment without BroadcastChannel (e.g. SSR) before core creates its channel.
// Vitest isolates modules per test file, so this file gets a fresh core instance.
vi.stubGlobal("BroadcastChannel", undefined);
const { emit, subscribe } = await import("../src/index.js");

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

describe("emit without BroadcastChannel", () => {
  test("non-cloneable payload throws even with no local subscribers (was silent)", () => {
    expect(() => emit("nochan:none", { fn: () => 1 })).toThrow(DOMException);
  });

  test("still delivers locally", async () => {
    const received: unknown[] = [];
    const off = subscribe("nochan:local", (envelope) => received.push(envelope.payload));

    emit("nochan:local", 7);
    await flush();
    off();

    expect(received).toEqual([7]);
  });
});
