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

Enabled by default, the separate .dev-mcp package uses stdio and provides three tools:

| Tool | Purpose |
| --- | --- |
| project_context | Package metadata and scripts |
| task_list | Structured Go Task inventory |
| public_api | Public exports from the TypeScript compiler |

Use the generated .mcp.json in compatible clients from the repository root, or configure the absolute path to .dev-mcp/server.mjs. Run `task mcp:init` and `task mcp:test` to install and test independently.

No shell execution tool, code-writing tool or persistent index is exposed. Central dev-mcp compatibility and indexing are future work.

To omit MCP at generation, set local_dev_mcp=false. For an existing project, follow .dev-mcp/README.md for removal.
