# Repository-local dev-mcp

Standalone private development package; no central service, database or global installation required. The server exposes project_context, task_list, public_api, search_code, ast_query, inspect_ast, search_symbols, find_references and dependency_status over stdio. It has no arbitrary shell or code-writing tool. Persistent indexing and full central-tool compatibility are later milestones.

Run npm install in this directory, then npm test or node server.mjs. Use the root .mcp.json in compatible clients (launch relative to the repository root); for other clients configure the absolute path to server.mjs. Stdout is reserved for MCP messages.

## Removal and central migration

Set local_dev_mcp to false in the Copier answers before updating from a version of the template that supports that option. Remove this entire directory, remove the mcp include and mcp:init call from the root Taskfile, and remove or replace the dev-mcp entry in .mcp.json. No library source, runtime dependencies or release configuration needs to change. Remove the optional MCP lint/format paths from root package scripts and the mcp:lock include if migrating manually; Copier regenerates these when local_dev_mcp is false. The central server may require different tool schemas; verify compatibility before switching clients.

## AST engines

| Package | MCP tool |
| --- | --- |
| @ast-grep/napi and @ast-grep/cli | search_code; direct structural CLI |
| @phenomnomnominal/tsquery | ast_query |
| oxc-parser | inspect_ast |
| ts-morph | search_symbols, find_references |
| Root TypeScript compiler | public_api |
| Root Knip | dependency_status |

All new AST packages live in this private package; nothing is published. TSQuery 6.1.3 declares a TypeScript 5 peer range, so this private package uses TypeScript 5.9 while public_api loads the library's own compiler. ts-morph uses its bundled compiler. Syntax and semantic results may lag language features supported only by the newer root compiler. No global service or database is needed. Queries are read-only. Structural queries default to src, tests and benchmarks; explicit file queries are restricted to project JS/TS sources outside dependency/generated directories. Symbol search covers top-level declarations in tsconfig. Semantic offsets are zero-based UTF-16; line numbers are one-based, ast-grep ranges use its native coordinates. Results are bounded; Oxc module metadata and parser errors are returned directly.

Examples:
- search_code: {"pattern":"greet($ARG)","path":"tests/index.test.ts","limit":10}
- ast_query: {"path":"src/index.ts","selector":"FunctionDeclaration"}
- inspect_ast: {"path":"src/index.ts"}
- search_symbols: {"query":"greet"}
- find_references: {"path":"src/index.ts","offset":123} (use actual offset from search_symbols)
- dependency_status: {}

## Codebase index

Run `task index` to generate `INDEX.md` and `.dev-mcp/data/index.json`. Use `task index:status` or the MCP `index_status` tool to check freshness; `task index:check` fails if missing, stale or invalid. `get_index` returns bounded section records and refreshes a stale snapshot; `file_outline` provides targeted navigation. `task index:clean` removes generated files.

All 21 sections are present, with coverage deliberately excluded. Git-visible, non-ignored regular project files are fingerprinted, and JS/TS source is analyzed with the root TypeScript compiler. Purpose comes from actual comments. Knip and Oxlint run locally; unresolved calls, heuristic side effects, approximate metrics and unavailable quality checks are identified. Test mappings are static import/reference associations, not test coverage. The Markdown and JSON are ignored by Git and not published. No LLM or database is required. Generation is explicit, not forced on every install, commit or source edit; agents refresh on demand.

## Project-local query tools

| Tool | Input example | Result |
| --- | --- | --- |
| list_tasks | {"query":"test"} | Go Task names and descriptions; task_list remains a compatibility alias |
| compact_context | {"limit":8} | Bounded project overview, counts and previews |
| symbols | {"path":"src/index.ts","query":"greet"} | Indexed symbols, IDs, signatures and locations |
| call_graph | {"symbolId":"<id from symbols>","direction":"incoming"} | Static calls with resolved identities and unresolved sites |
| dependency_graph | {"path":"src/index.ts","direction":"both"} | Import and re-export relationships |
| reverse_dependencies | {"path":"src/index.ts","depth":3} | Direct and transitive dependent files, shortest distance |
| related_tests | {"path":"src/index.ts","depth":5} | Static test candidates for source and dependent files |
| code_metrics | {"path":"src/index.ts"} | AST complexity/nesting summary and per-function metrics |
| release_status | {} | Local version, Git state, changesets and artifact presence; no readiness claim |
| registry_info | {} | Public npm metadata for this package only |

Collection queries accept limit (1–100, default 30) and offset. Graph depths are 1–10. Index queries reuse the fingerprint-validated JSON snapshot, regenerating the generated artifacts only if stale. Call graph direction applies to a symbol ID; path filters call sites. Related tests are static candidates, not coverage or execution evidence. Metrics are AST estimates. Registry lookup is an unauthenticated, time-bounded GET to the public npm registry; 404 is not proof of name availability, and network failure is explicitly unavailable. Release status never publishes, stages, builds or claims readiness based on old artifacts. No project discovery tool is needed: this MCP serves exactly one project.

## MCP SDK v2

The local server uses the official split SDK: @modelcontextprotocol/server 2.4.0, Zod >=4.2 within major 4, and @modelcontextprotocol/client 2.4.0 as a test-only dependency. The serveStdio factory serves both the 2025-era protocol and 2026-07-28 protocol. Existing .mcp.json, tool names, argument schemas, JSON text results and project-local architecture are retained. No HTTP adapter or third-party MCP framework is needed. Existing generated projects should update with Copier, review the changed private MCP manifest, run task deps:lock and task init, then task mcp:test. The tests exercise real stdio connections for both protocol eras.

Official migration guide: https://ts.sdk.modelcontextprotocol.io/v2/migration/upgrade-to-v2
