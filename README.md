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
uv run --no-project --with copier==9.14.1 --with pytest pytest -q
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

Renovate configuration is included; enable the Renovate app or your own Renovate runner for the repository. Dependency updates are not automatically merged. All additional npm tools are development-only.
