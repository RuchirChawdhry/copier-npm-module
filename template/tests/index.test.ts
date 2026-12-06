import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { greet } from "../src/index.js";

describe("greet", () => {
  it("returns a personalized greeting", () => {
    expect(greet("npm")).toBe("Hello, npm!");
  });
  it("preserves arbitrary names in the greeting", () => {
    fc.assert(fc.property(fc.string(), (name) => {
      expect(greet(name)).toBe(`Hello, ${name}!`);
    }));
  });
});
