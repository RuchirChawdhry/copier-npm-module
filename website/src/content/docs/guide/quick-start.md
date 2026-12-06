---
title: Quick start
description: Generate and validate your first TypeScript npm module.
---

## Prerequisites

Install Copier 9.14.1 or later, Node.js 24 LTS with npm, Git and Go Task.

```sh
copier --version
node --version
npm --version
git --version
task --version
```

## Generate a library

```sh
copier copy gh:RuchirChawdhry/copier-npm-module my-library
cd my-library
git init -b main
task init
```

For an unattended run:

```sh
copier copy --defaults --data package_name=@example/my-library gh:RuchirChawdhry/copier-npm-module my-library
```

The generated library starts with a small `greet(name)` example. Replace it with your public API and update the tests and usage documentation.

## Verify the project

```sh
task doctor
task lint
task test
task build
task release
```

Commit the generated package-lock.json and the separate .dev-mcp/package-lock.json if MCP is enabled. The release task does not publish to npm.

[Configure the template](/copier-npm-module/guide/configuration/)
