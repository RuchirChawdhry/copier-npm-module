---
title: Agent workflow and MCP
description: Use the generated development contract and local MCP.
---

## Agent contract

Read AGENTS.md, README.md and package.json before implementing a requirement. Reuse platform APIs and dependencies, add short purpose comments, keep runtime dependencies minimal, and validate real behavior.

Before claiming completion:

```sh
task lint
task test
task build
```

Update tests, type assertions, benchmarks, installed-package smoke tests and Changesets as applicable. Report actual evidence and failures. Never publish without explicit authorization.

## Local MCP

Enabled by default, the separate .dev-mcp package uses stdio and provides core context tools:

| Tool | Purpose |
| --- | --- |
| project_context | Package metadata and scripts |
| task_list | Structured Go Task inventory |
| public_api | Public exports from the TypeScript compiler |

Use the generated .mcp.json in compatible clients from the repository root, or configure the absolute path to .dev-mcp/server.mjs. Run `task mcp:init` and `task mcp:test` to install and test independently.

No arbitrary shell execution or application-source writing tool is exposed. The local generated index supports on-demand refresh; a database and central service are not required.

To omit MCP at generation, set local_dev_mcp=false. For an existing project, follow .dev-mcp/README.md for removal.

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
