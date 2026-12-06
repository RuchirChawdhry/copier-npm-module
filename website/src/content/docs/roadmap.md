---
title: Roadmap
description: Validated capabilities and remaining development priorities.
---

The goal is to turn a single functional requirement into a publishable npm module.

## Validated foundation

The ESM TypeScript scaffold, default developer tooling, strict lint and diagnostics, Copier updates, optimized CI, local AST dev-mcp, deterministic codebase index and project-local graph/release queries have passed template validation on ubuntu-slim. See [CI evidence](https://github.com/RuchirChawdhry/copier-npm-module/actions/runs/47662724917).

## Tooling extension

API Extractor, TypeDoc and Secretlint have passed [tooling validation](https://github.com/RuchirChawdhry/copier-npm-module/actions/runs/47667529576). The generated CI and staged OIDC publishing workflows, candidate receipts, onboarding helpers and post-publication verification are implemented in the publishing change; validation remains pending. A real authorized npm release is still needed to prove live behavior.

## Next priorities

| Area | Remaining |
| --- | --- |
| Publishing | Bundled lockfiles; validate generated CI/release workflows and perform a real authorized staged release |
| Compatibility | Node/browser/universal targets, optional dual ESM/CJS, actual consumer tests |
| Agent intelligence | Public API diffs, multi-entry indexing, efficient refresh and relevant central MCP schema alignment |
| Quality | Additional controls only where justified by evidence |
| Dogfooding | Publish a real module with explicit authorization |

Consult the [canonical roadmap](https://github.com/RuchirChawdhry/copier-npm-module/blob/main/ROADMAP.md) and actual CI results. No central project discovery or background service is required in the local template.
