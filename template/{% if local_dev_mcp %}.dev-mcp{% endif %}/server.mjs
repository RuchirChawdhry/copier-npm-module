import { McpServer } from "@modelcontextprotocol/server";
import { serveStdio } from "@modelcontextprotocol/server/stdio";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import { z } from "zod/v4";
import { searchCode, queryAst, inspectAst } from "./syntax.mjs";
import { searchSymbols, findReferences } from "./semantic.mjs";
import { dependencyStatus } from "./dependency.mjs";
import { generateIndex, indexStatus, getIndex, fileOutline } from "./index.mjs";
import { symbols, callGraph, dependencyGraph, reverseDependencies, relatedTests, codeMetrics } from "./index-queries.mjs";
import { listTasks, compactContext, releaseStatus } from "./project-queries.mjs";
import { registryInfo } from "./registry.mjs";

// Use the library compiler for public API discovery; TSQuery has its own compatible compiler.
const ts = createRequire(new URL("../package.json", import.meta.url))("typescript");
const limit = z.number().int().min(1).max(100).default(30);

const root = fileURLToPath(new URL("../", import.meta.url));

// Return structured project context over the MCP transport.
function result(value) {
  return { content: [{ type: "text", text: JSON.stringify(value) }] };
}

// Parse the package manifest without importing application code.
function manifest() {
  return JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
}

const offset = z.number().int().nonnegative().default(0);
const pagination = { limit, offset };
const path = z.string().min(1);
const direction = z.enum(["incoming", "outgoing", "both"]).default("both");
const depth = z.number().int().min(1).max(10);
const localRead = { readOnlyHint: true, openWorldHint: false };
const indexedRead = { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false };

// Register existing context and AST tools without changing their contracts.
function registerCore(server) {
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
    inputSchema: z.object({ pattern: z.string().min(1), path: z.string().optional(), limit }),
  }, async (args) => result(searchCode(args)));

  server.registerTool("ast_query", {
    description: "Query a source file using TSQuery CSS-like AST selectors.",
    inputSchema: z.object({ path: z.string(), selector: z.string().min(1), limit }),
  }, async (args) => result(queryAst(args)));

  server.registerTool("inspect_ast", {
    description: "Parse a JS/TS file with Oxc; return syntax diagnostics, imports, exports and top-level node kinds.",
    inputSchema: z.object({ path: z.string(), limit }),
  }, async (args) => result(inspectAst(args)));

  server.registerTool("search_symbols", {
    description: "Find top-level named declarations via ts-morph, with file and UTF-16 offsets.",
    inputSchema: z.object({ query: z.string(), limit }),
  }, async (args) => result(searchSymbols(args)));

  server.registerTool("find_references", {
    description: "Resolve semantic references to the identifier at a UTF-16 source offset (use search_symbols first).",
    inputSchema: z.object({ path: z.string(), offset: z.number().int().nonnegative(), limit }),
  }, async (args) => result(findReferences(args)));

  server.registerTool("dependency_status", {
    description: "Run the existing project Knip dependency and unused-export analysis; return exit status and diagnostics.",
  }, async () => result(dependencyStatus()));
}

// Expose the generated index and file navigation.
function registerIndex(server) {
  server.registerTool("generate_index", {
    description: "Generate deterministic INDEX.md and .dev-mcp/data/index.json from current project sources. Writes only generated index files.",
  }, async () => result(generateIndex()));

  server.registerTool("index_status", {
    description: "Check generated index freshness against Git revision, input fingerprint and Markdown content.",
  }, async () => result(indexStatus()));

  server.registerTool("get_index", {
    description: "Retrieve one index section, paginated for arrays; refresh stale index if necessary.",
    inputSchema: z.object({ section: z.enum(["project", "git", "files", "publicApi", "symbols", "imports", "exports", "calls", "references", "testMappings", "dependencyGraph", "sideEffects", "metrics", "quality", "errors", "configuration", "tasks", "todos", "limitations"]), limit, offset: z.number().int().nonnegative().default(0) }),
  }, async (args) => result(getIndex(args)));

  server.registerTool("file_outline", {
    description: "Return indexed declarations, imports and exports for a project-relative source path.",
    inputSchema: z.object({ path: z.string(), limit }),
  }, async (args) => result(fileOutline(args)));
}

// Register project-local graph and release queries.
function registerQueries(server) {
  // Index queries may refresh generated artifacts, but never modify application source.
  server.registerTool("list_tasks", {
    description: "List this project's registered Go Task commands without executing them.",
    inputSchema: z.object({ query: z.string().optional(), ...pagination }), annotations: localRead,
  }, async (args) => result(listTasks(args)));

  server.registerTool("compact_context", {
    description: "Return project identity, index counts, short public API/file/task previews and quality availability.",
    inputSchema: z.object({ limit: z.number().int().min(1).max(20).default(8) }), annotations: indexedRead,
  }, async (args) => result(compactContext(args)));

  server.registerTool("symbols", {
    description: "Query indexed symbols by optional name substring, file and declaration kind; returns IDs and signatures.",
    inputSchema: z.object({ query: z.string().optional(), path: path.optional(), kind: z.string().optional(), ...pagination }), annotations: indexedRead,
  }, async (args) => result(symbols(args)));

  server.registerTool("call_graph", {
    description: "Query static call sites, optionally by file and exact symbol ID; direction applies to symbol ID.",
    inputSchema: z.object({ path: path.optional(), symbolId: z.string().optional(), direction, ...pagination }), annotations: indexedRead,
  }, async (args) => result(callGraph(args)));

  server.registerTool("dependency_graph", {
    description: "Query module imports and re-exports; optionally include external/unresolved specifiers and filter by file/direction.",
    inputSchema: z.object({ path: path.optional(), direction, includeExternal: z.boolean().default(true), ...pagination }), annotations: indexedRead,
  }, async (args) => result(dependencyGraph(args)));

  server.registerTool("reverse_dependencies", {
    description: "Find direct or transitive dependent files by path; breadth-first, cycle-safe, bounded depth.",
    inputSchema: z.object({ path, depth: depth.default(1), ...pagination }), annotations: indexedRead,
  }, async (args) => result(reverseDependencies(args)));

  server.registerTool("related_tests", {
    description: "Find statically mapped test files for the source and its dependent files; not execution or coverage proof.",
    inputSchema: z.object({ path, depth: depth.default(5), ...pagination }), annotations: indexedRead,
  }, async (args) => result(relatedTests(args)));

  server.registerTool("code_metrics", {
    description: "Return indexed AST complexity and nesting estimates, summary and per-function records.",
    inputSchema: z.object({ path: path.optional(), ...pagination }), annotations: indexedRead,
  }, async (args) => result(codeMetrics(args)));

  server.registerTool("release_status", {
    description: "Report local package version, Git cleanliness, version tags, pending changesets and artifact presence; readiness remains unverified.",
    annotations: localRead,
  }, async () => result(releaseStatus()));

  server.registerTool("registry_info", {
    description: "Read public npm registry metadata for this repository's package only, including published local version and dist-tags.",
    annotations: { readOnlyHint: true, openWorldHint: true },
  }, async () => result(await registryInfo()));
}

// Build the connection-pinned server for either supported protocol era.
function createServer() {
  const server = new McpServer({ name: "dev-mcp", version: "0.1.0" });
  registerCore(server);
  registerIndex(server);
  registerQueries(server);
  return server;
}

serveStdio(createServer);
