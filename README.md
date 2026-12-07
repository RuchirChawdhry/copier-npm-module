# copier-npm-module

<p align="center">
  <a href="https://github.com/RuchirChawdhry/copier-npm-module">
    <img src="assets/replicator-paradox.png" alt="copier-npm-module — Replicator Paradox emblem" width="125" height="125">
  </a>
</p>

Agent-first Copier template for rapidly prototyping, validating and publishing TypeScript npm libraries.

## Quick start

Requires Copier >=9.14.1, Node.js 24 LTS, npm, Git and Go Task.

```sh
copier copy gh:RuchirChawdhry/copier-npm-module my-library
cd my-library
git init -b main
task init
task lint
task test
task build
task release
```

Use `--defaults --data package_name=@example/my-library` for unattended generation. Commit the generated package-lock.json and, when enabled, .dev-mcp/package-lock.json after init.

The initial foundation targets ESM Node.js libraries. It does not publish automatically: release currently validates the actual tarball and performs a dry run. See ROADMAP.md for subsequent milestones.

The standalone MCP server is enabled by default; use `--data local_dev_mcp=false` to omit it. It is independent of the package and can be replaced without changing production source or dependencies.

## Template development

```sh
uv run --no-project --with-requirements tests/requirements.txt pytest -q
```

CI renders both MCP variants and installs and tests generated packages. This template uses the same Copier subdirectory and answer-file conventions as copier-python-cli.

### Default developer tooling

| Command | Purpose |
| --- | --- |
| task lint:staged | Fix lint and formatting in staged JS/TS files; runs automatically on commit after task init |
| task bench | Run Tinybench benchmarks |
| task coverage | Generate Vitest coverage; property tests use fast-check |
| task test:types | Build and verify public declarations with tsd |
| task size | Measure publish size using pkg-size |
| task changeset | Record a semver change |
| task changeset:status | Inspect pending changesets |
| task changeset:version | Apply version/changelog changes and refresh the lockfile |

All additional npm tools are development-only.

### Agent diagnostics and reproducibility

- `task init` bootstraps missing lockfiles; subsequent runs use frozen `npm ci` for each independent package. Commit both lockfiles. `task deps:lock` explicitly refreshes locks after intentional manifest edits. Fresh scaffolds still resolve dependencies on their first install.
- `task doctor` and `task status` emit JSON (also stored in `.artifacts/`); doctor returns nonzero on detected setup problems. They do not query the registry or certify that previous results match current sources.
- `task test:failed` uses Vitest's failure cache, `task test:changed -- HEAD~1` uses Git changes, `task test:related -- src/index.ts` follows imports, `task test:select -- index` filters test names/files, and `task test:since` uses Vitest's last-run tracking. Empty failed/changed selections are allowed; run the full suite for release.
- `task deps:check`, `task deps:unused` and `task deps:outdated` use npm and Knip. Outdated checks require registry access. Public entrypoint exports are intentionally exempt from unused-export findings; dynamic package validator invocations are explicitly declared in knip.json.
- Native Vitest JSON/JUnit reports, lint and typecheck diagnostics, dependency reports and coverage summaries are available under `.artifacts/` and `coverage/`. Selected runs have independent report paths. Command exit codes are preserved.
- To update a committed generated repository, use `copier update` from its root. Review conflicts and dependency-manifest changes, then refresh lockfiles if needed. Do not delete lockfiles to bypass a failed frozen install.

### AST and code intelligence

The default local dev-mcp includes ast-grep, TSQuery, Oxc Parser and ts-morph, with read-only structural search, selector queries, syntax and module metadata, symbol lookup and semantic references. The TypeScript compiler exposes public exports and the root Knip tool reports dependency issues. See AGENTS.md and .dev-mcp/README.md (when enabled) for examples. No AST engine is a library runtime dependency.

### API contracts, documentation and secret scanning

| Task | Purpose |
| --- | --- |
| task api:update | Build declarations and explicitly create/update the reviewable api/index.api.md baseline |
| task api:check | Check the built declarations against that baseline without updating it |
| task docs | Generate HTML in .artifacts/api-docs and structured TypeDoc JSON in .artifacts/typedoc.json |
| task secrets | Run Secretlint's built-in recommended rules against non-ignored project files |

Initialize the API baseline with `task api:update` and commit the report. Review report diffs whenever the public API changes; never silently refresh it to pass a release check. API Extractor also emits .artifacts/api-model.api.json. TypeDoc documents the source entrypoint. The existing pre-commit hook now scans all staged files with Secretlint before JS/TS lint/format, including explicitly staged ignored files. The release dry run requires API report verification and a passing secret scan. Scans detect known patterns, not every possible secret, and do not inspect Git history. Never add real credentials to a fixture or publish secret values in diagnostics.
