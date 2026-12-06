import assert from "node:assert/strict";
import { test } from "node:test";
import { symbols, callGraph, dependencyGraph, reverseDependencies, relatedTests, codeMetrics } from "./index-queries.mjs";
import { compactContext } from "./project-queries.mjs";
import { registryInfo } from "./registry.mjs";

const a = "src/a.ts";
const b = "src/b.ts";
const c = "src/c.ts";
const t = "tests/c.test.ts";
// Create representative resolved or unresolved module edges for graph tests.
const edge = (file, to) => ({ file, to, typeOnly: false });
const model = {
  project: { name: "fixture", version: "1.0.0", format: "module" }, git: {},
  files: [a, b, c, t].map((file) => ({ file })),
  symbols: [{ id: "a:0", name: "run", kind: "function", file: a }, { id: "b:0", name: "run", kind: "method", file: b }],
  calls: [{ file: b, from: "b:0", to: "a:0" }, { file: a, from: "a:0", to: null }],
  dependencyGraph: [edge(b, a), edge(c, b), edge(a, c), edge(t, c)],
  imports: [edge(b, a), edge(c, b), edge(a, c), edge(t, c), edge(a, null)],
  testMappings: [{ test: t, source: c, symbol: null }],
  metrics: [{ symbol: "a:0", file: a, complexity: 3, nesting: 1 }],
  publicApi: { symbols: [{ name: "run", target: "a:0" }] },
  tasks: [{ name: "build" }], quality: { unused: { available: true }, lint: { available: true }, undocumented: [], cycles: [] },
};

test("indexed graph queries preserve identities, direction, cycles and pagination", () => {
  assert.equal(symbols({ query: "run", limit: 1 }, model).total, 2);
  assert.equal(symbols({ kind: "method" }, model).records[0].id, "b:0");
  assert.equal(callGraph({ symbolId: "a:0", direction: "incoming" }, model).records[0].caller, "run");
  assert.equal(dependencyGraph({ path: a, direction: "outgoing", includeExternal: false }, model).total, 1);
  assert.deepEqual(reverseDependencies({ path: a, depth: 3 }, model).records, [
    { file: b, depth: 1 }, { file: c, depth: 2 }, { file: t, depth: 3 },
  ]);
  assert.equal(relatedTests({ path: a, depth: 1 }, model).total, 0);
  assert.equal(relatedTests({ path: a, depth: 2 }, model).records[0].test, t);
  assert.equal(codeMetrics({ path: a }, model).summary.maxComplexity, 3);
  assert.equal(compactContext({ limit: 1 }, model).counts.symbols, 2);
  assert.throws(() => reverseDependencies({ path: "missing.ts" }, model), /Unknown/);
});

const pkg = { name: "@example/fixture", version: "1.0.0" };

// Verify real HTTP-response parsing without relying on live registry availability in CI.
test("registry metadata distinguishes found, missing, errors and exact local versions", async () => {
  const found = await registryInfo(pkg, async (url, options) => {
    assert.equal(url, "https://registry.npmjs.org/%40example%2Ffixture");
    assert.equal(options.headers.Accept, "application/vnd.npm.install-v1+json");
    return Response.json({ versions: { "1.0.0": {}, "2.0.0": {} }, "dist-tags": { latest: "2.0.0" } });
  });
  assert.equal(found.state, "found");
  assert.equal(found.localVersionPublished, true);
  assert.equal(found.latest, "2.0.0");
  const missing = await registryInfo(pkg, async () => new Response(null, { status: 404 }));
  assert.equal(missing.state, "not-found");
  assert.equal(missing.localVersionPublished, null);
  const unavailable = await registryInfo(pkg, async () => new Response(null, { status: 503 }));
  assert.equal(unavailable.state, "unavailable");
});

