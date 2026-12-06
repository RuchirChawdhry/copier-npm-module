import assert from "node:assert/strict";
import { test } from "node:test";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { generateIndex, indexStatus, getIndex, fileOutline, cleanIndex } from "./index.mjs";
import { root } from "./source.mjs";

const fixture = join(root, "src", "index-fixture");
const tests = join(root, "tests", "index-fixture.test.ts");
const output = join(root, "INDEX.md");

// Exercise classes, types, imports, calls, errors, effects, cycles and documentation.
function setup() {
  mkdirSync(fixture, { recursive: true });
  writeFileSync(join(fixture, "a.ts"), `
import { other } from "./b.js";
import { readFileSync } from "node:fs";
// TODO: fixture
export interface Options { path: string }
export type Alias = Options;
export enum Mode { Read }
export const count = 1;
/** Base fixture class. */
export class Base { value = 1; }
/** Derived fixture class. */
export class Child extends Base { run() { return other(); } }
/** Read a file. */
export function run(path: string) {
  if (process.env.INDEX_FIXTURE_KEY) {
    try { return readFileSync(path); } catch { throw new Error("fixture"); }
  }
  return other();
}
`);
  writeFileSync(join(fixture, "b.ts"), 'import { count } from "./a.js";\nexport function other() { return count; }\n');
  writeFileSync(tests, 'import { run } from "../src/index-fixture/a.js";\nexport const testReference = run;\n');
}

// Validate actual record values, not merely the existence of section headings.
function assertModel(model) {
  assert.ok(model.symbols.some((s) => s.name === "Child" && s.heritage.includes("extends Base")));
  assert.ok(model.symbols.some((s) => s.name === "Options" && s.kind === "interface"));
  assert.ok(model.symbols.some((s) => s.name === "count" && s.kind === "constant"));
  assert.ok(model.calls.some((edge) => edge.to && edge.file.endsWith("/a.ts")));
  assert.ok(model.references.some((edge) => edge.file === "tests/index-fixture.test.ts"));
  assert.ok(model.testMappings.some((link) => link.source.endsWith("/a.ts")));
  assert.ok(model.sideEffects.some((e) => e.operation === "filesystem-read"));
  assert.ok(model.errors.some((e) => e.kind === "throw"));
  assert.ok(model.configuration.some((e) => e.key === "INDEX_FIXTURE_KEY"));
  assert.ok(model.metrics.some((e) => e.complexity > 1));
  assert.ok(model.quality.cycles.some((cycle) => cycle.some((file) => file.endsWith("/a.ts"))));
  assert.ok(model.todos.some((e) => e.marker === "TODO"));
  assert.ok(model.tasks.some((e) => e.name === "build"));
  assert.ok(model.publicApi.symbols.some((e) => e.name === "greet"));
  assert.ok(!Object.hasOwn(model, "coverage"));
}

// Ensure two identical source snapshots render byte-for-byte identically.
function assertDeterministic() {
  const first = readFileSync(output, "utf8");
  const json = readFileSync(join(root, ".dev-mcp/data/index.json"), "utf8");
  generateIndex();
  assert.equal(readFileSync(output, "utf8"), first);
  assert.equal(readFileSync(join(root, ".dev-mcp/data/index.json"), "utf8"), json);
  assert.ok(!first.includes("## Coverage"));
}

// Verify real source changes invalidate the generated index and queries refresh it.
function assertFreshness() {
  assert.equal(indexStatus().state, "current");
  writeFileSync(join(fixture, "b.ts"), "export const changed = 2;\n");
  assert.equal(indexStatus().state, "stale");
  const outline = fileOutline({ path: "src/index-fixture/b.ts" });
  assert.ok(outline.symbols.some((s) => s.name === "changed"));
  assert.equal(indexStatus().state, "current");
}

// Run against a disposable generated checkout; never overwrite existing project fixtures.
test("complete deterministic index and freshness", () => {
  setup();
  try {
    generateIndex();
    const model = JSON.parse(readFileSync(join(root, ".dev-mcp/data/index.json"), "utf8"));
    assertModel(model);
    assertDeterministic();
    assertFreshness();
    assert.equal(getIndex({ section: "symbols", limit: 1 }).records.length, 1);
  } finally {
    rmSync(fixture, { recursive: true, force: true });
    rmSync(tests, { force: true });
    cleanIndex();
  }
});

