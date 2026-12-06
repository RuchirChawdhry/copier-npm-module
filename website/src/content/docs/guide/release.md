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
The scaffold includes staged OIDC publishing and verification infrastructure; actual publication requires authenticated onboarding and maintainer approval. Do not treat a dry run as proof that a package has been published.
:::

## Generated publishing automation

New projects include .github/workflows/ci.yml, release.yml and release-verify.yml. Follow the generated docs/PUBLISHING.md for exact project-specific commands. Use task release:prepare to validate and save a tarball and SHA-512 receipt; dispatch Release candidate on main with stage=false to validate only or explicitly authorize staging with stage=true. The staging job alone receives OIDC permission. First-time onboarding and stage approval require maintainer authentication. After approval, run Verify published package with the original candidate run ID to compare the actual registry bytes, test the installed API and audit signatures. GitHub release creation is opt-in after verification. No token, registry write or trust setup occurs at Copier generation.
