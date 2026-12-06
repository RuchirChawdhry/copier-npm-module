# CI performance

Baseline: successful run 47657837667, MCP-enabled job 146108275266.
Approximate elapsed log intervals: Python setup 15 s, Node setup 14 s, Python install 24 s, npm install 22 s + MCP 5 s, Go Task setup 2 s (cache hit), build/package validation 16 s, repeated size build 2.2 s. Durations include command overhead and vary by runner.

Changes:
- PRs targeting main, main pushes, version tags and manual runs only. No duplicate feature-branch push workflow; superseded PR runs cancel.
- Cache pip downloads keyed by tests/requirements.txt; cache npm content-addressed downloads keyed by OS, arch, Node major, MCP variant and manifests, with fallback prefixes. Do not cache node_modules or test evidence. npm prefer-offline still fetches missing packages.
- Go Task already caches the verified release archive. Keep existing shared action.
- Size measurement reuses the package built by task build. Both MCP variants and frozen reinstall verification remain.
- Renovate removed from generated projects (it was configuration, not an installed npm dependency).

Measure warm and cold PR runs separately before claiming speedup. Runtime provisioning and first-time dependency resolution remain costs. Both variants still exercise full validation; caching is not a substitute for reproducible lockfiles.

## Optimized validation design

Reference run 47658807148 (successful, MCP-enabled job): Python setup 21s, Node setup 9s, pip install 13s, initial npm install 37s, repeated frozen install 11s plus test selection, build/package verification 19s. npm cache missed even though manifests were similar; a later run saved usable download caches. The documented ubuntu-slim image 20261129.67.1 already contains Node 24.22.3 and Python 3.12.3. The old setup actions also emitted Node 20 deprecation warnings.

The replacement workflow keeps a stable required check and performs the following:
- Skip expensive work for root README, roadmap, docs and assets-only changes using Git's own diff/pathspec semantics; unknown bases and tags/manual runs execute full validation. Generated template documentation remains in scope.
- Use the runner's Node 24 if available, otherwise a SHA-pinned setup-node; use system Python through the official cached setup-uv action. Never download another Python runtime. Run Copier generation/update tests once.
- Restore npm content-addressed downloads with broad platform fallback; exact generated lockfile snapshots are separate and keyed by both rendered manifests, npm/Node versions and platform. Cache misses are valid; warm runs run frozen npm ci once and verify lock hashes. Cold runs bootstrap and verify a second frozen install. Tag/manual runs intentionally do not restore lock snapshots.
- Run the complete default suite once; independently install and smoke-test the MCP-free variant using the identical root dependency lock. Generation tests assert that dependency contracts match. Tags/manual runs additionally execute its full release checks.
- Pack once for publint, ATTW and clean-consumer tests within task build. Keep independent commands available. Coverage also runs unit/property tests; test selection regression still exercises task test and intentional failures.
- Save downloads and exact snapshots after installation; upload structured evidence and the generated locks. Cache downloads, never node_modules. No registry writes.
- All jobs use ubuntu-slim. PRs and superseded main pushes cancel; version-tag/manual runs retain distinct groups. Action dependencies are SHA-pinned.

References:
- https://docs.github.com/en/actions/concepts/workflows-and-actions/dependency-caching
- https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/trigger-a-workflow
- https://github.com/actions/runner-images/blob/main/images/ubuntu-slim/ubuntu-slim-Readme.md
- https://github.com/actions/runner-images/issues/13671
- https://docs.astral.sh/uv/guides/integration/github/
- https://docs.npmjs.com/cli/commands/npm-ci/

The cache is a CI optimization, not a version-controlled lockfile. New user projects still generate their own locks on first install. Benchmark cold and warm runs before claiming a measured improvement.
