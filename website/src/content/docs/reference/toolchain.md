---
title: Toolchain
description: Default development dependencies and their roles.
---

| Tool | Role |
| --- | --- |
| Node.js 24 / npm | Runtime and package management |
| TypeScript | Type safety |
| tsdown | ESM bundling and declarations |
| Oxlint / Oxfmt | Linting and formatting |
| Vitest / coverage-v8 | Tests and coverage |
| fast-check | Property-based testing |
| publint / ATTW | Package and declaration validation |
| tsd | Public type assertions |
| Knip | Unused dependency and export detection |
| Changesets | Version and changelog management |
| Go Task | Standard development command interface |
| lint-staged | Staged-file validation |
| Tinybench | Benchmarks |
| pkg-size | Package size analysis |
| API Extractor | Reviewable public declaration contract and JSON API model |
| TypeDoc | HTML and JSON public API reference |
| Secretlint | Project and staged-file credential scanning |
| Local dev-mcp | Optional agent-facing development tools |

The generated package begins without runtime dependencies. All API/documentation/security tools are development-only; Renovate is not included.
