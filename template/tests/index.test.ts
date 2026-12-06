import fc from "fast-check";
import { expect, it } from "vitest";
import { greet } from "../src/index.js";

it("returns a personalized greeting", () => {
  expect(greet("npm")).toBe("Hello, npm!");
});

it("preserves arbitrary names in the greeting", () => {
  fc.assert(fc.property(fc.string(), (name) => {
    expect(greet(name)).toBe(`Hello, ${name}!`);
  }));
});
