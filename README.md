# copier-npm-module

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
