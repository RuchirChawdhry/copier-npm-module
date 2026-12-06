import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createAnalysis, fingerprint, inventory, manifest, revision } from "./index-source.mjs";
import { symbolsFor } from "./index-symbols.mjs";
import { exportsFor, importsFor, relationships, testMappings } from "./index-relations.mjs";
import { metricsFor, observations, todoComments } from "./index-metrics.mjs";
import { cyclesFor, knipFindings, lintFindings, tasksFor } from "./index-quality.mjs";
import { displayPath, root } from "./source.mjs";

// Describe files from actual symbol comments, never guessed responsibilities.
function fileRecords(files, symbols) {
  const purposes = new Map();
  for (const symbol of symbols) {
    if (symbol.purpose && !purposes.has(symbol.file)) purposes.set(symbol.file, symbol.purpose);
  }
  return files.map((file) => ({ file, purpose: purposes.get(file) ?? null }));
}

// Include top-level configuration keys from known JSON configs, never their values.
function configKeys(files) {
  const known = /(^|\/)(package\.json|tsconfig[^/]*\.json|\.oxlintrc\.json|knip\.json|\.lintstagedrc\.json|config\.json)$/;
  return files.filter((file) => known.test(file)).flatMap(jsonKeys);
}

// JSONC or invalid configuration is explicitly marked rather than interpreted as JSON.
function jsonKeys(file) {
  try {
    return Object.keys(JSON.parse(readFileSync(join(root, file), "utf8")))
      .sort().map((key) => ({ file, key, kind: "configuration" }));
  } catch {
    return [{ file, key: "<unparsed>", kind: "configuration" }];
  }
}

// Distinguish package entry exports from internal module exports.
function entryExports(pkg, exports) {
  const entry = "src/index.ts";
  return { declared: Object.keys(pkg.exports ?? {}), source: entry,
    symbols: exports.filter((item) => item.file === entry) };
}

// Analyze source files with one shared compiler and a fixed inventory.
function analyzeFiles(analysis, symbols) {
  const ids = new Set(symbols.map((item) => item.id));
  const files = new Set(analysis.sources.map((file) => displayPath(file.fileName)));
  const rows = analysis.sources.map((file) => analyzeFile(file, analysis, ids, files));
  return Object.fromEntries(["imports", "exports", "calls", "references", "metrics", "sideEffects", "errors", "configuration", "todos"]
    .map((key) => [key, rows.flatMap((row) => row[key])]));
}

// Assemble syntax and semantic records for a single file.
function analyzeFile(file, analysis, ids, files) {
  return {
    imports: importsFor(file, analysis.options, files),
    exports: exportsFor(file, analysis.checker, ids),
    ...relationships(file, analysis.checker, ids),
    metrics: metricsFor(file), ...observations(file),
    todos: todoComments(file).map((item) => ({ file: displayPath(file.fileName), ...item })),
  };
}

// Assemble stable analysis data; no clock, coverage, source bodies or environment values.
export function buildIndex() {
  const files = inventory();
  const pkg = manifest();
  const analysis = createAnalysis(files);
  const symbols = analysis.sources.flatMap((file) => symbolsFor(file, analysis.checker));
  const data = analyzeFiles(analysis, symbols);
  const sourceFiles = analysis.sources.map((file) => displayPath(file.fileName));
  const undocumented = symbols.filter((item) => ["function", "method", "constructor", "getter", "setter"].includes(item.kind) && !item.purpose)
    .map(({ id, name, file, line }) => ({ id, name, file, line }));
  return {
    schemaVersion: 1,
    git: { commit: revision(), fingerprint: fingerprint(files) },
    project: { name: pkg.name, version: pkg.version, runtime: pkg.engines, format: pkg.type, dependencies: pkg.dependencies ?? {} },
    files: fileRecords(files, symbols), publicApi: entryExports(pkg, data.exports), symbols, ...data,
    dependencyGraph: data.imports.filter((item) => item.to),
    testMappings: testMappings(data.references, data.imports, symbols),
    configuration: [...data.configuration, ...configKeys(files)],
    quality: { unused: knipFindings(), lint: lintFindings(sourceFiles), cycles: cyclesFor(data.imports), undocumented },
    tasks: tasksFor(),
    limitations: ["Static analysis only; dynamic dispatch and computed module names can remain unresolved.",
      "Side effects are name-based heuristics, not proof of behavior.", "Complexity and nesting are AST estimates; lint diagnostics use Oxlint.",
      "File purposes come from the first documented symbol in the file; null means unknown.",
      "Public API assumes the template's src/index.ts entrypoint; package subpath names are listed separately.",
      "Git-visible source only; generated, private configuration and dev-mcp implementation files are excluded."],
  };
}

