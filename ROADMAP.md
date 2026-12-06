# Roadmap

Goal: a single functional requirement should be enough for an agent to develop a publishable npm library. No central dev-mcp dependency.

## Foundation (v0.1)
- [ ] Render a scoped or unscoped TypeScript ESM library with no runtime dependencies.
- [ ] Provide Node 24, npm, tsdown, Oxlint, Oxfmt, Vitest, coverage, publint, ATTW and Knip.
- [ ] Provide standard Taskfile commands and actual installed-tarball verification.
- [ ] Include a separately installable, optional repository-local MCP server with a basic context, task inventory and public API tool.
- [ ] Verify generation, build, test, pack and MCP opt-out on ubuntu-slim.

## Subsequent milestones
- v0.2: tighten lint rules and structured diagnostics, failure/changed-test semantics, lockfile and template-update tests.
- v0.3: browser/universal and optional dual ESM/CJS outputs; test each supported consumer.
- v0.4: reusable ci-workflows npm/Copier profiles and evidence uploads; coordinate changes separately.
- v0.5: authorized release workflow, npm trusted publishing, first-publish onboarding and published-package verification.
- v0.6: local dev-mcp SQLite index, incremental AST/symbol queries, related tests, tool-contract alignment with central dev-mcp, agent configuration.
- v0.7: optional TypeDoc and further developer tooling.
- v1.0: dogfood by releasing a real module with explicit publication authorization.

Do not mark an item complete without actual validation evidence. No registry writes during template tests.

## Default toolchain extension
Changesets, lint-staged, tinybench, fast-check, tsd and pkg-size are mandatory template defaults. Validation is pending the extended CI run. Benchmarks report measurements without imposing arbitrary timing gates.

## v0.2 agent workflow
Implemented in the agent-workflow branch: native strict lint rules, structured diagnostics, selective Vitest modes, Knip/npm dependency analysis, frozen reinstalls after initial lock generation, actual versioned Copier update tests, and actionable JSON status/doctor. Runtime verification is pending. Lockfiles are generated at first init, not embedded in the template.

## Codebase index
The local MCP generates deterministic Markdown and JSON covering all requested sections except coverage. Runtime fixture and CI verification pending. On-demand full rebuild with fingerprint-based reuse; per-file incremental indexing and SQLite remain future improvements.
