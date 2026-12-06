import assert from "node:assert/strict";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

test("local MCP exposes working context and public API tools", async () => {
  const client = new Client({ name: "smoke-test", version: "0.1.0" });
  const transport = new StdioClientTransport({
    command: process.execPath,
    args: [fileURLToPath(new URL("./server.mjs", import.meta.url))],
  });
  await client.connect(transport);
  try {
    const tools = await client.listTools();
    assert.ok(tools.tools.some((tool) => tool.name === "project_context"));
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
