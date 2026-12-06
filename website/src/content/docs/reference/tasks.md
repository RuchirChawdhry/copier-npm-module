---
title: Task reference
description: Commands available in generated projects.
---

| Command | Purpose |
| --- | --- |
| task init | Install dependencies, hooks and optional MCP |
| task doctor | Show installed tool versions |
| task status | Show Git status and package metadata |
| task lint | Lint and type-check |
| task fix | Apply lint fixes |
| task format | Format source and supporting files |
| task test | Run unit and property tests |
| task test:failed | Rerun failed tests |
| task test:changed | Run changed tests |
| task build | Build and validate the installed package |
| task release | Validate release readiness; dry run only |
| task clean | Clean build outputs |
| task dev | Watch and rebuild |
| task coverage | Generate coverage |
| task pack | Build and create a tarball |
| task deps:unused | Run Knip |
| task hooks:init | Configure local Git hooks |
| task lint:staged | Validate staged files |
| task test:types | Build and assert public types |
| task bench | Run benchmarks |
| task size | Measure package size |
| task changeset | Record a change |
| task changeset:status | Inspect pending changes |
| task changeset:version | Apply versions and refresh lockfile |
| task api:update | Build and explicitly create or refresh the API contract |
| task api:check | Build and compare against the checked-in API contract |
| task docs | Generate TypeDoc HTML and JSON |
| task secrets | Scan project files for credential patterns |

| task release:prepare | Validate and retain exact release tarball and receipt |
| task release:status | Inspect local candidate identity and digest |
| task release:onboard | Maintainer-only initial staged submission |
| task release:trust | Maintainer-only stage-only GitHub trust setup |
| task release:stage | Explicitly authorized workflow dispatch via gh |
| task release:list | List pending stages with npm authentication |
| task release:approve / reject | Maintainer-only exact stage ID and 2FA |
| task release:verify | Compare and test published package against local receipt |

Run `task --list-all` in a generated project for the current inventory.
