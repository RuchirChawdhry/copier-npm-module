---
title: Develop a module
description: Implement a real API and validate its behavior.
---

## Replace the example

The generated src/index.ts is the library entry point. For example:

```ts
/** Normalize a label for stable comparisons. */
export function normalizeLabel(value: string): string {
  return value.trim().toLowerCase();
}
```

Update tests/index.test.ts, test-d/index.test-d.ts, benchmarks/greet.bench.ts, scripts/smoke-package.mjs and README.md to match your new API. Remove or replace obsolete greet examples.

## Development loop

```sh
task lint
task test
task test:types
task build
task coverage
task bench
```

The build verifies package structure, declarations and actual consumer installation of the packed artifact. Benchmarks measure performance without arbitrary timing gates.

## Layout

```text
src/             Public library source
tests/           Behavior and property tests
test-d/          Type-level tests
benchmarks/      Performance benchmarks
scripts/         Package smoke test and cleanup
.changeset/      Release changes
.dev-mcp/        Optional local development server
AGENTS.md        Agent development contract
Taskfile.yml     Standard command interface
```
