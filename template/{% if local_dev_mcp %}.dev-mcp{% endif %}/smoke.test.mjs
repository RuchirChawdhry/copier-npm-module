import assert from "node:assert/strict";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { Client } from "@modelcontextprotocol/client";
import { StdioClientTransport } from "@modelcontextprotocol/client/stdio";

test("local MCP exposes working context and public API tools", async () => {
  const client = new Client({ name: "smoke-test", version: "0.1.0" });
  const transport = new StdioClientTransport({
    command: process.execPath,
    args: [fileURLToPath(new URL("./server.mjs", import.meta.url))],
  });
  await client.connect(transport);
  try {
    assert.equal(client.getProtocolEra(), "legacy");
    const tools = await client.listTools();
    assert.ok(tools.tools.some((tool) => tool.name === "project_context"));
    assert.ok(tools.tools.some((tool) => tool.name === "generate_index"));
    const status = await client.callTool({ name: "index_status" });
    assert.ok(!status.isError);
    const context = await client.callTool({ name: "project_context" });
    assert.ok(!context.isError);
    assert.ok(JSON.parse(context.content[0].text).package.name);
    const tasks = await client.callTool({ name: "task_list" });
    assert.ok(!tasks.isError);
    assert.ok(JSON.parse(tasks.content[0].text).tasks.some((entry) => entry.name === "build"));
    const api = await client.callTool({ name: "public_api" });
    assert.ok(!api.isError);
    assert.ok(JSON.parse(api.content[0].text).some((entry) => entry.name === "greet"));
  } finally {
    await client.close();
  }
});

// Connect to a real MCP process so every analysis engine is exercised.
async function withClient(callback, mode = "legacy") {
  const client = new Client({ name: "ast-smoke", version: "0.1.0" }, { versionNegotiation: { mode } });
  await client.connect(new StdioClientTransport({
    command: process.execPath,
    args: [fileURLToPath(new URL("./server.mjs", import.meta.url))],
  }));
  try {
    await callback(client);
  } finally {
    await client.close();
  }
}

// Decode the server's JSON content and fail if the tool returned an error.
async function call(client, name, args = {}) {
  const response = await client.callTool({ name, arguments: args });
  assert.ok(!response.isError, JSON.stringify(response.content));
  return JSON.parse(response.content[0].text);
}

// Exercise real structure, selectors and parser metadata.
async function syntaxChecks(client) {
  const search = await call(client, "search_code", { pattern: "greet($ARG)", path: "tests/index.test.ts" });
  assert.ok(search.matches.length > 0);
  const projectSearch = await call(client, "search_code", { pattern: "greet($ARG)", limit: 1 });
  assert.equal(projectSearch.matches.length, 1);
  assert.ok(projectSearch.truncated);
  const rejected = await client.callTool({ name: "inspect_ast", arguments: { path: ".dev-mcp/server.mjs" } });
  assert.ok(rejected.isError);
  const query = await call(client, "ast_query", { path: "src/index.ts", selector: "FunctionDeclaration" });
  assert.ok(query.matches.some((node) => node.text.includes("greet")));
  const parsed = await call(client, "inspect_ast", { path: "src/index.ts" });
  assert.equal(parsed.errors.length, 0);
  assert.ok(parsed.statements.some((node) => node.type === "ExportNamedDeclaration"));
}

// Resolve the actual declaration to an imported use in the test suite.
async function semanticChecks(client) {
  const symbols = await call(client, "search_symbols", { query: "greet" });
  const greet = symbols.matches.find((item) => item.name === "greet" && item.file === "src/index.ts");
  assert.ok(greet);
  const refs = await call(client, "find_references", { path: greet.file, offset: greet.start });
  assert.ok(refs.matches.some((item) => item.file === "tests/index.test.ts"));
  const deps = await call(client, "dependency_status");
  assert.equal(typeof deps.exitCode, "number");
  assert.doesNotThrow(() => JSON.parse(deps.stdout));
}

test("AST MCP tools execute against real source", async () => {
  await withClient(syntaxChecks);
  await withClient(semanticChecks);
});

// Exercise indexed queries through the actual stdio server, not only pure helper functions.
async function indexedChecks(client) {
  const context = await call(client, "compact_context", { limit: 2 });
  assert.ok(context.counts.symbols > 0);
  const inventory = await call(client, "symbols", { query: "greet", path: "src/index.ts" });
  const greet = inventory.records.find((item) => item.name === "greet");
  assert.ok(greet);
  const calls = await call(client, "call_graph", { symbolId: greet.id, direction: "incoming" });
  assert.ok(calls.records.some((edge) => edge.file === "tests/index.test.ts"));
  const dependencies = await call(client, "dependency_graph", { path: "tests/index.test.ts" });
  assert.ok(dependencies.records.some((edge) => edge.to === "src/index.ts"));
}

// Check reverse navigation, metrics and release status using real generated files.
async function projectChecks(client) {
  const tasks = await call(client, "list_tasks", { query: "build" });
  assert.ok(tasks.records.some((task) => task.name === "build"));
  const reverse = await call(client, "reverse_dependencies", { path: "src/index.ts" });
  assert.ok(reverse.records.some((item) => item.file === "tests/index.test.ts"));
  const tests = await call(client, "related_tests", { path: "src/index.ts" });
  assert.ok(tests.records.some((item) => item.test === "tests/index.test.ts"));
  const metrics = await call(client, "code_metrics", { path: "src/index.ts" });
  assert.ok(metrics.summary.functions > 0);
  const release = await call(client, "release_status");
  assert.equal(release.readiness, "unverified");
  const registry = await call(client, "registry_info");
  assert.ok(["found", "not-found", "unavailable"].includes(registry.state));
}

test("project-local MCP queries expose index, tasks and release facts", async () => {
  await withClient(indexedChecks);
  await withClient(projectChecks);
});

// Exercise the complete advertised interface, defaults and protocol-level error behavior.
async function modernChecks(client) {
  assert.equal(client.getProtocolEra(), "modern");
  const { tools } = await client.listTools();
  assert.equal(tools.length, 23);
  assert.deepEqual(tools.map((tool) => tool.name).sort(), [
    "ast_query", "call_graph", "code_metrics", "compact_context", "dependency_graph",
    "dependency_status", "file_outline", "find_references", "generate_index", "get_index",
    "index_status", "inspect_ast", "list_tasks", "project_context", "public_api",
    "registry_info", "related_tests", "release_status", "reverse_dependencies", "search_code",
    "search_symbols", "symbols", "task_list",
  ]);
  const schema = tools.find((tool) => tool.name === "symbols").inputSchema;
  assert.equal(schema.type, "object");
  const symbols = await call(client, "symbols", { query: "greet" });
  assert.ok(symbols.records.some((item) => item.name === "greet"));
  const invalid = await client.callTool({ name: "symbols", arguments: { limit: 0 } });
  assert.ok(invalid.isError);
  await assert.rejects(client.callTool({ name: "not_a_registered_tool" }), { code: -32602 });
}

test("SDK v2 serves the modern protocol with the existing tool contract", async () => {
  await withClient(modernChecks, { pin: "2026-07-28" });
});
