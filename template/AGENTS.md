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
