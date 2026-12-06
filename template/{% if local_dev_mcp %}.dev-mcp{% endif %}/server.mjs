import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import { z } from "zod";
import { searchCode, queryAst, inspectAst } from "./syntax.mjs";
import { searchSymbols, findReferences } from "./semantic.mjs";
import { dependencyStatus } from "./dependency.mjs";
import { generateIndex, indexStatus, getIndex, fileOutline } from "./index.mjs";

// Use the library compiler for public API discovery; TSQuery has its own compatible compiler.
const ts = createRequire(new URL("../package.json", import.meta.url))("typescript");
const limit = z.number().int().min(1).max(100).default(30);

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

server.registerTool("search_code", {
  description: "Search structural ast-grep patterns in JS/TS source; optional file path, default src/tests/benchmarks.",
  inputSchema: { pattern: z.string().min(1), path: z.string().optional(), limit },
}, async (args) => result(searchCode(args)));

server.registerTool("ast_query", {
  description: "Query a source file using TSQuery CSS-like AST selectors.",
  inputSchema: { path: z.string(), selector: z.string().min(1), limit },
}, async (args) => result(queryAst(args)));

server.registerTool("inspect_ast", {
  description: "Parse a JS/TS file with Oxc; return syntax diagnostics, imports, exports and top-level node kinds.",
  inputSchema: { path: z.string(), limit },
}, async (args) => result(inspectAst(args)));

server.registerTool("search_symbols", {
  description: "Find top-level named declarations via ts-morph, with file and UTF-16 offsets.",
  inputSchema: { query: z.string(), limit },
}, async (args) => result(searchSymbols(args)));

server.registerTool("find_references", {
  description: "Resolve semantic references to the identifier at a UTF-16 source offset (use search_symbols first).",
  inputSchema: { path: z.string(), offset: z.number().int().nonnegative(), limit },
}, async (args) => result(findReferences(args)));

server.registerTool("dependency_status", {
  description: "Run the existing project Knip dependency and unused-export analysis; return exit status and diagnostics.",
}, async () => result(dependencyStatus()));

server.registerTool("generate_index", {
  description: "Generate deterministic INDEX.md and .dev-mcp/data/index.json from current project sources. Writes only generated index files.",
}, async () => result(generateIndex()));

server.registerTool("index_status", {
  description: "Check generated index freshness against Git revision, input fingerprint and Markdown content.",
}, async () => result(indexStatus()));

server.registerTool("get_index", {
  description: "Retrieve one index section, paginated for arrays; refresh stale index if necessary.",
  inputSchema: { section: z.enum(["project", "git", "files", "publicApi", "symbols", "imports", "exports", "calls", "references", "testMappings", "dependencyGraph", "sideEffects", "metrics", "quality", "errors", "configuration", "tasks", "todos", "limitations"]), limit, offset: z.number().int().nonnegative().default(0) },
}, async (args) => result(getIndex(args)));

server.registerTool("file_outline", {
  description: "Return indexed declarations, imports and exports for a project-relative source path.",
  inputSchema: { path: z.string(), limit },
}, async (args) => result(fileOutline(args)));

await server.connect(new StdioServerTransport());
