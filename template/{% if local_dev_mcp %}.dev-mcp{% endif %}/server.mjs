import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const root = fileURLToPath(new URL("../", import.meta.url));
const server = new McpServer({ name: "dev-mcp", version: "0.1.0" });

// Return structured project context over the MCP transport.
function result(value) {
  return { content: [{ type: "text", text: JSON.stringify(value) }] };
}

// Parse the package manifest without importing application code.
function manifest() {
  return JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
}

server.registerTool("project_context", { description: "Read package metadata and development scripts." }, async () => result({ root, package: manifest() }));

server.registerTool("task_list", { description: "List available Go Task commands." }, async () => {
  const output = execFileSync("task", ["--list-all", "--json"], { cwd: root, encoding: "utf8" });
  return result(JSON.parse(output));
});

server.registerTool("public_api", { description: "Read top-level exports using the TypeScript compiler." }, async () => {
  const configPath = ts.findConfigFile(root, ts.sys.fileExists, "tsconfig.json");
  const config = ts.readConfigFile(configPath, ts.sys.readFile);
  const parsed = ts.parseJsonConfigFileContent(config.config, ts.sys, root);
  const program = ts.createProgram(parsed.fileNames, parsed.options);
  const source = program.getSourceFile(ts.sys.resolvePath(root + "src/index.ts"));
  const checker = program.getTypeChecker();
  const symbol = checker.getSymbolAtLocation(source);
  return result(checker.getExportsOfModule(symbol).map((entry) => ({ name: entry.getName() })));
});

await server.connect(new StdioServerTransport());
