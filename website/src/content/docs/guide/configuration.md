---
title: Configuration
description: Copier answers and selectable features.
---

| Answer | Default | Purpose |
| --- | --- | --- |
| package_name | my-npm-module | Lowercase npm package name, optionally scoped |
| description | A lightweight TypeScript library. | Package description |
| author_name | Ruchir Chawdhry | Package author |
| github_owner | RuchirChawdhry | Repository owner |
| repository_name | Unscoped portion of package name | Repository name |
| local_dev_mcp | true | Include a standalone local MCP server |

## Scoped package without MCP

```sh
copier copy --defaults \
  --data package_name=@example/string-tools \
  --data github_owner=example \
  --data local_dev_mcp=false \
  gh:RuchirChawdhry/copier-npm-module string-tools
```

The library's runtime source and dependencies are independent of MCP.

Copier stores answers in .copier-answers.yml. Retain the file for future template updates. Review changes before applying an update; update compatibility remains a roadmap item.
