import { expect, expectTypeOf, test } from "vitest";
import { eventGroup, type } from "../src/index.js";

test("builds creators named with their source", () => {
  const counter = eventGroup({
    source: "Counter Page",
    events: {
      increment: type<void>(),
      set: type<number>(),
    },
  });

  expect(counter.increment.type).toBe("[Counter Page] increment");
  expect(counter.increment()).toEqual({
    type: "[Counter Page] increment",
    payload: undefined,
  });
  expect(counter.set.type).toBe("[Counter Page] set");
  expect(counter.set(3)).toEqual({ type: "[Counter Page] set", payload: 3 });

  expectTypeOf(counter.set).parameter(0).toEqualTypeOf<number>();
  expectTypeOf(counter.set(3)).toEqualTypeOf<{
    type: "[Counter Page] set";
    payload: number;
  }>();
  expectTypeOf(counter.increment()).toEqualTypeOf<{
    type: "[Counter Page] increment";
    payload: void;
  }>();
});
