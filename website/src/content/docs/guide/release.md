---
title: Release workflow
description: Prepare a package for publication without registry writes.
---

## Validate before publication

First establish the API baseline with `task api:update`, review and commit `api/index.api.md`. For subsequent intentional API changes, review the report diff before accepting it.

```sh
task release
```

The task runs linting, tests, build, package checks, unused-dependency analysis, API contract comparison, Secretlint and size measurement before npm publish --dry-run --ignore-scripts. Run `task docs` to regenerate the local API reference when exports change.

## Version changes

```sh
task changeset
task changeset:status
```

When preparing an authorized release, run:

```sh
task changeset:version
task release
```

Review the version, changelog and lockfile changes. To inspect a package tarball use `task pack`.

:::caution[No automatic publication]
Actual npm publishing, trusted publishing onboarding and post-publication checks are planned milestones. Do not treat a dry run as proof that a package has been published.
:::
