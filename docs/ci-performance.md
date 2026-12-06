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
