import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["tests/**/*.{test,spec}.{ts,js,mts,mjs}"],
    coverage: { include: ["src/**/*.ts"], reporter: ["text", "json-summary", "lcov"] },
  },
});
