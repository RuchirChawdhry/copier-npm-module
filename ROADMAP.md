# Roadmap

Goal: a single functional requirement should be enough for an agent to develop a publishable npm library. The local dev-mcp serves one project and is independently removable.

## Implemented and validated

Evidence: [full foundation and agent workflow](https://github.com/RuchirChawdhry/copier-npm-module/actions/runs/47661442339), [merged index validation](https://github.com/RuchirChawdhry/copier-npm-module/actions/runs/47661788841), [project-local MCP query validation](https://github.com/RuchirChawdhry/copier-npm-module/actions/runs/47662724917), [website build](https://github.com/RuchirChawdhry/copier-npm-module/actions/runs/47662724977). These are successful runs on ubuntu-slim; Windows and other runtimes are not established by them.

- [x] Scoped and unscoped TypeScript ESM libraries; Node 24; zero runtime dependencies.
- [x] npm, tsdown, Oxlint, Oxfmt, Vitest and coverage, publint, ATTW, Knip, Changesets, Go Task, lint-staged, Tinybench, fast-check, tsd and pkg-size.
- [x] Standard development tasks, installed-tarball JS/TS consumer tests and publication dry run.
- [x] Strict lint rules, structured diagnostics, environment doctor/status, and native selective and failed-test execution.
- [x] Copier generation and versioned update tests, including MCP opt-out and removal.
- [x] CI caching, frozen reinstall tests, selective documentation-only validation and ubuntu-slim runtime reuse.
- [x] Standalone AST development MCP: ast-grep, TSQuery, Oxc Parser, ts-morph and TypeScript compiler.
- [x] Deterministic INDEX.md and JSON index covering all 21 requested sections (coverage deliberately excluded), with freshness checks.
- [x] Project-local MCP query tools: list_tasks, compact_context, symbols, call_graph, dependency_graph, reverse_dependencies, related_tests, code_metrics, release_status and registry_info.
- [x] Wiki and website infrastructure; CI evidence uploads.

## Validated API and security tooling

Evidence: [tooling validation](https://github.com/RuchirChawdhry/copier-npm-module/actions/runs/47667529576).

- [x] API Extractor public declaration reports, explicit baseline updates, and release comparison.
- [x] TypeDoc HTML and JSON documentation.
- [x] Secretlint recommended rules, staged-file scanning and release checks.
- [x] Real tool acceptance tests: changed API rejected, generated documentation verified, synthetic credential rejected and masked.

## Remaining priorities

### Publishing infrastructure
- [ ] Bundle reproducible root and local MCP lockfiles in the template; current CI lock snapshots are not a substitute.
- [ ] Generated CI, staged OIDC release and post-publication verification workflows, exact tarball receipts and maintainer onboarding helpers: implemented, template validation pending. Live npm onboarding, staging, approval and published-package verification require a real authorized package.

### Package compatibility
- [ ] Node.js, browser and universal target profiles; optional dual ESM/CJS exports and real consumers.
- [ ] Supported runtime/version matrix and compatibility checks.

### Agent intelligence and public API
- [ ] Public API diff and semver impact assessment (API Extractor reports changes but does not classify all breaking changes).
- [ ] Multi-entry public API indexing, stronger token budgets, targeted index queries and incremental refresh where measured useful.
- [ ] Align relevant local tool schemas with the future central dev-mcp. No project discovery or background central service in the template.
- [ ] Defer persistent SQLite unless a demonstrated need arises.

### Release quality and dogfooding
- [ ] Optional dependency audits, security policy, package-size budgets and performance regression controls as justified.
- [ ] Publish a real dogfooded module with explicit authorization and validate from the public registry.

No registry writes occur during template tests. Mark items complete only after relevant validation passes.
