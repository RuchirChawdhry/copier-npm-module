# Agent development contract

- Start by reading README.md and package.json; use task status.
- Prefer existing platform APIs and installed libraries. No speculative abstractions or defensive checks.
- Add a short why/purpose comment for each function; document public APIs and examples.
- Keep runtime dependencies minimal. Avoid unrelated changes.
- Implement real functionality and test actual behavior, not just mocks.
- Use task lint, task test, task build before claiming completion. Update the installed-package smoke test when the public API changes.
- Never skip failing tests or hide lint errors. Report actual evidence and blockers.
- Use the separate dev-mcp when available; the package must not depend on it.
- Never publish to npm without explicit authorization. task release is a dry run.
- Update fast-check properties, public API type tests and benchmarks as the API evolves.
- Record user-facing changes with Changesets. Run task changeset:version only when preparing an authorized release.
- Commit lockfiles and use task init for frozen reinstalls; refresh with task deps:lock only after intentional manifest changes.
- Inspect .artifacts JSON diagnostics before parsing CI logs. Use selective tests during development but full tests before a release.

## AST-first development

When the repository-local dev-mcp is enabled, use its code intelligence before broad text scans or edits:
- `search_code` (ast-grep): structural patterns such as `greet($ARG)`; use for call sites and repeated code shapes.
- `ast_query` (TSQuery): selectors such as `FunctionDeclaration` or `CallExpression > Identifier`; inspect syntax and control flow.
- `inspect_ast` (Oxc Parser): syntax diagnostics, import/export metadata and top-level statements.
- `search_symbols` and `find_references` (ts-morph): discover declarations and resolve real references before renaming or changing signatures. Pass the returned file and UTF-16 start offset to find_references.
- `public_api` (TypeScript compiler): verify exports before changing the package surface.
- `dependency_status` (Knip): detect unused internal exports, files and dependencies; public exports are not unused just because no local caller exists.

Use scoped queries and small limits (default 30, maximum 100). Verify returned locations against current source; these tools are read-only and on-demand, not a persistent index. For direct structural searches use `cd .dev-mcp` then `npm exec --offline -- ast-grep run -p 'greet($ARG)' -l ts ../src ../tests`. If the local MCP is disabled or replaced, use the available central equivalents or ordinary source inspection. Never add AST tooling to library runtime dependencies.

## Codebase navigation

- When local dev-mcp is enabled, run `task index:status` first; generate with `task index` or `generate_index` if missing or stale.
- Read INDEX.md for the overall structure. Use `get_index` with a section and limit/offset or `file_outline` for targeted information instead of repeatedly scanning all files.
- Inspect actual signatures, call relationships, reverse references, dependency edges and test mappings before modifying APIs. Use the existing semantic MCP tools to verify important findings against source.
- Preserve short why/purpose comments on functions. Missing comments are reported; never invent descriptions to make the index appear complete.
- Refresh after structural changes. Never manually edit INDEX.md or index.json. Do not include coverage in these index files; coverage is a separate test artifact.

## Project-local MCP workflow

- Start with compact_context and list_tasks; use symbols to find declarations and their exact IDs.
- Use call_graph, dependency_graph and reverse_dependencies to plan changes; use related_tests to select candidate tests, then run full validation before release.
- Use code_metrics to investigate complexity; actual Oxlint diagnostics remain authoritative.
- Inspect release_status for local release facts and registry_info for public registry metadata. Never treat artifact presence or a registry 404 as proof of release readiness or permission to publish.
- All tools are scoped to this repository. Do not use a project discovery tool.

## API contract and credential safety

- Run task api:update to establish the first API report, or only after an intentional API change. Review and commit api/index.api.md; use task api:check before release.
- Keep TSDoc/JSDoc comments meaningful and regenerate API documentation with task docs when the exported API changes. Do not edit generated HTML or JSON.
- Run task secrets before release. Secretlint also checks staged files; do not disable its rules or commit credentials to resolve findings. Redact sensitive values and report only locations/rules.

## Release handoff

- Read docs/PUBLISHING.md. Prepare an exact candidate using task release:prepare; report its version, commit, SHA-512 integrity and actual validation results.
- Commit lockfiles and reviewed API reports. Never stage, register trust, approve, reject, dispatch a staging run, create a GitHub release or publish without explicit maintainer authorization. Authentication/2FA commands are maintainer-only.
- A validation-only release workflow is safe to request when authorized to run CI; staging is a separate explicit input. Never put npm credentials or OTPs in files, prompts or CI logs.
- After approval, verify the published artifact using the original candidate receipt. Do not rebuild and claim it is the same artifact. Public metadata cannot reveal pending stages.

## MCP SDK

The local dev-mcp uses official MCP SDK v2 over stdio. Preserve the tool contract and use Standard Schema-compatible `z.object()` inputs when adding tools. Test both protocol eras with `task mcp:test`.
