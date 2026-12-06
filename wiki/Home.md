# copier-npm-module

<p align="center">
  <a href="https://github.com/RuchirChawdhry/copier-npm-module">
    <img src="https://github.com/RuchirChawdhry/copier-npm-module/raw/main/assets/replicator-paradox.png" alt="copier-npm-module — Replicator Paradox emblem" width="125" height="125">
  </a>
</p>

Agent-first Copier template for rapidly prototyping, validating and preparing TypeScript npm libraries for publication.

[Project website](https://ruchirchawdhry.github.io/copier-npm-module/) · [Repository](https://github.com/RuchirChawdhry/copier-npm-module) · [CI results](https://github.com/RuchirChawdhry/copier-npm-module/actions)

## Quick start

```sh
copier copy gh:RuchirChawdhry/copier-npm-module my-library
cd my-library
git init -b main
task init
task release
```

Requires Copier 9.14.1 or later, Node.js 24 LTS, npm, Git and Go Task. Release validates the package without publishing it to npm.

## Highlights

- **Complete foundation**: TypeScript, ESM, tsdown and a dependency-free starter library.
- **Real package validation**: unit tests, type assertions and installed-tarball smoke tests.
- **Agent-first workflow**: AGENTS.md, predictable tasks and optional local dev-mcp.
- **Release readiness**: Changesets, package size analysis and npm publication dry run.

## Documentation

- [Quick Start](Quick-Start)
- [Configuration](Configuration)
- [Develop a Module](Develop-a-Module)
- [Release Workflow](Release-Workflow)
- [Toolchain](Toolchain)
- [Task Reference](Task-Reference)
- [Agent Workflow and MCP](Agent-Workflow-and-MCP)
- [Roadmap](Roadmap)
- [Contributing](Contributing)

See the [canonical roadmap](https://github.com/RuchirChawdhry/copier-npm-module/blob/main/ROADMAP.md) for planned capabilities and verification status.
