import { describe, expect, it } from "vitest";
import { greet } from "../src/index.js";

describe("greet", () => {
  it("returns a personalized greeting", () => {
    expect(greet("npm")).toBe("Hello, npm!");
  });
});
