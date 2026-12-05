import { describe, expect, it } from "vitest";
import { isWireEvent } from "../src/index.ts";

describe("isWireEvent", () => {
  it("accepts creator output, including void payloads", () => {
    expect(isWireEvent({ type: "a", payload: 1 })).toBe(true);
    expect(isWireEvent({ type: "a", payload: undefined })).toBe(true);
  });

  it.each([
    ["null", null],
    ["undefined", undefined],
    ["string", "a"],
    ["missing payload", { type: "a" }],
    ["non-string type", { type: 1, payload: 1 }],
    ["domain object with type but no payload", { type: "admin", name: "x" }],
  ])("rejects %s", (_label, value) => {
    expect(isWireEvent(value)).toBe(false);
  });
});
