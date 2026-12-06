import { afterEach, describe, expect, test } from "vitest";
import { subscribe } from "../src/index.js";
import { ENVELOPE_VERSION, isEnvelope } from "../src/schema.js";

const valid = () => ({ v: ENVELOPE_VERSION, type: "t", ts: 1, source: "s", payload: 1 });

describe("isEnvelope", () => {
  test("accepts a well-formed envelope", () => {
    expect(isEnvelope(valid())).toBe(true);
  });

  test("accepts an explicit undefined payload (void events)", () => {
    expect(isEnvelope({ ...valid(), payload: undefined })).toBe(true);
  });

  test("never inspects the payload", () => {
    expect(isEnvelope({ ...valid(), payload: null })).toBe(true);
    expect(isEnvelope({ ...valid(), payload: { anything: [1, "x"] } })).toBe(true);
  });

  test.each([
    ["null", null],
    ["string", "envelope"],
    ["number", 1],
    ["wrong version", { ...valid(), v: ENVELOPE_VERSION + 1 }],
    ["missing v", (({ v: _, ...rest }) => rest)(valid())],
    ["non-string type", { ...valid(), type: 1 }],
    ["non-string source", { ...valid(), source: undefined }],
    ["non-number ts", { ...valid(), ts: "1" }],
    ["missing payload", (({ payload: _, ...rest }) => rest)(valid())],
    ["bare { type, payload }", { type: "t", payload: 1 }],
  ])("rejects %s", (_label, data) => {
    expect(isEnvelope(data)).toBe(false);
  });
});

/**
 * BroadcastChannel delivers to every other channel object with the same name, including ones
 * in this context, so a second object stands in for another tab / another core copy.
 */
describe("channel receive", () => {
  const opened: BroadcastChannel[] = [];
  const offs: (() => void)[] = [];
  const open = (name: string) => {
    const channel = new BroadcastChannel(name);
    opened.push(channel);
    return channel;
  };
  const settle = () => new Promise((resolve) => setTimeout(resolve, 50));

  afterEach(() => {
    offs.splice(0).forEach((off) => off());
    opened.splice(0).forEach((channel) => channel.close());
  });

  test("delivers a well-formed envelope from another channel object", async () => {
    const received: unknown[] = [];
    offs.push(subscribe("remote:valid", (envelope) => received.push(envelope.payload)));

    open("@busly/core").postMessage({ ...valid(), type: "remote:valid", payload: 42 });
    await settle();

    expect(received).toEqual([42]);
  });

  test("drops malformed messages on the namespaced channel", async () => {
    const received: unknown[] = [];
    offs.push(subscribe("remote:bad", (envelope) => received.push(envelope)));
    const foreign = open("@busly/core");

    foreign.postMessage({ type: "remote:bad", payload: 1 });
    foreign.postMessage({ ...valid(), type: "remote:bad", ts: "now" });
    foreign.postMessage({ ...valid(), type: "remote:bad", v: ENVELOPE_VERSION + 1 });
    await settle();

    expect(received).toEqual([]);
  });

  test("ignores the legacy generic channel name", async () => {
    const received: unknown[] = [];
    offs.push(subscribe("remote:legacy", (envelope) => received.push(envelope)));

    open("busly").postMessage({ ...valid(), type: "remote:legacy" });
    await settle();

    expect(received).toEqual([]);
  });
});
