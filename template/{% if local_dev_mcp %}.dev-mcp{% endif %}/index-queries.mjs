import { currentModel } from "./index.mjs";

// Paginate all collections consistently and expose their full size.
export function page(records, { limit = 30, offset = 0 } = {}) {
  return { total: records.length, offset, records: records.slice(offset, offset + limit),
    truncated: offset + limit < records.length };
}

// Reject unknown files or symbol identities rather than silently returning unrelated results.
function requireItem(items, key, value) {
  const item = items.find((entry) => entry[key] === value);
  if (!item) throw new Error("Unknown indexed " + key + ": " + value);
  return item;
}

// Match optional filters without conflating overloaded or same-named declarations.
function matchesSymbol(item, args) {
  return (!args.path || item.file === args.path) &&
    (!args.kind || item.kind === args.kind) &&
    (!args.query || item.name.toLowerCase().includes(args.query.toLowerCase()));
}

// Query the complete indexed inventory, including class members and internal symbols.
export function symbols(args = {}, model = currentModel()) {
  if (args.path) requireItem(model.files, "file", args.path);
  return page(model.symbols.filter((item) => matchesSymbol(item, args)), args);
}

// Interpret direction consistently for graph edges.
function matchesDirection(from, to, value, direction) {
  if (direction === "outgoing") return from === value;
  if (direction === "incoming") return to === value;
  return from === value || to === value;
}

// Build a lookup only when needed; keep references keyed by unambiguous symbol identity.
function symbolNames(model) {
  return new Map(model.symbols.map((item) => [item.id, item.name]));
}

// Filter resolved and unresolved call sites without pretending dynamic dispatch is complete.
export function callGraph(args = {}, model = currentModel()) {
  const { path, symbolId, direction = "both" } = args;
  if (path) requireItem(model.files, "file", path);
  if (symbolId) requireItem(model.symbols, "id", symbolId);
  const names = symbolNames(model);
  const records = model.calls.filter((edge) => callMatches(edge, args, direction))
    .map((edge) => ({ ...edge, caller: names.get(edge.from) ?? null, target: names.get(edge.to) ?? null }));
  return { ...page(records, args), analysis: "static semantic calls; unresolved edges retained" };
}

// Restrict path queries to call-site files and symbol queries to incident edges.
function callMatches(edge, { path, symbolId }, direction) {
  if (path && edge.file !== path) return false;
  return !symbolId || matchesDirection(edge.from, edge.to, symbolId, direction);
}

// Return resolved internal imports plus optionally external or unresolved specifiers.
export function dependencyGraph(args = {}, model = currentModel()) {
  const { path, direction = "both", includeExternal = true } = args;
  if (path) requireItem(model.files, "file", path);
  const records = model.imports.filter((edge) => dependencyMatches(edge, path, direction, includeExternal));
  return page(records, args);
}

// Preserve type-only edges; external and unresolved imports have no local destination.
function dependencyMatches(edge, path, direction, includeExternal) {
  if (!includeExternal && !edge.to) return false;
  return !path || matchesDirection(edge.file, edge.to, path, direction);
}

// Map each imported module to the files that directly depend on it.
function reverseAdjacency(model) {
  const graph = new Map();
  for (const edge of model.dependencyGraph) {
    const sources = graph.get(edge.to) ?? new Set();
    sources.add(edge.file);
    graph.set(edge.to, sources);
  }
  return graph;
}

// Enqueue each file once so circular imports cannot repeat traversal.
function enqueueDependent(file, depth, seen, queue) {
  if (seen.has(file)) return;
  seen.add(file);
  queue.push({ file, depth });
}

// Breadth-first traversal gives minimum distance and terminates on cycles.
function dependents(model, path, depth) {
  const graph = reverseAdjacency(model);
  const queue = [{ file: path, depth: 0 }];
  const seen = new Set([path]);
  for (const item of queue) {
    if (item.depth >= depth) continue;
    for (const next of graph.get(item.file) ?? []) {
      enqueueDependent(next, item.depth + 1, seen, queue);
    }
  }
  return queue.slice(1);
}

// Discover direct and transitive dependents with a configurable traversal bound.
export function reverseDependencies(args, model = currentModel()) {
  requireItem(model.files, "file", args.path);
  const depth = args.depth ?? 1;
  return { path: args.path, depth, ...page(dependents(model, args.path, depth), args) };
}

// Deduplicate tests by file, keeping the nearest mapped source and evidence.
function testCandidates(model, distances) {
  const matches = new Map();
  for (const link of model.testMappings) {
    if (!distances.has(link.source)) continue;
    const candidate = { ...link, depth: distances.get(link.source) };
    const previous = matches.get(link.test);
    if (!previous || candidate.depth < previous.depth) matches.set(link.test, candidate);
  }
  return [...matches.values()].sort((a, b) => a.depth - b.depth || a.test.localeCompare(b.test));
}

// Select tests mapped to the requested file or its transitive dependents.
export function relatedTests(args, model = currentModel()) {
  requireItem(model.files, "file", args.path);
  const depth = args.depth ?? 5;
  const distances = new Map([[args.path, 0], ...dependents(model, args.path, depth).map((item) => [item.file, item.depth])]);
  return { path: args.path, depth, ...page(testCandidates(model, distances), args),
    analysis: "static import/reference candidates; not proof of execution or coverage" };
}

// Aggregate only the selected scope, using existing AST metrics and native diagnostics.
export function codeMetrics(args = {}, model = currentModel()) {
  if (args.path) requireItem(model.files, "file", args.path);
  const records = model.metrics.filter((item) => !args.path || item.file === args.path);
  const names = symbolNames(model);
  return { summary: metricSummary(records), ...page(records.map((item) => ({ ...item, name: names.get(item.symbol) })), args),
    analysis: "AST complexity and nesting estimates; Oxlint is authoritative for lint thresholds" };
}

// Summarize function complexity without inventing measurements for empty scopes.
function metricSummary(records) {
  const sum = records.reduce((acc, item) => acc + item.complexity, 0);
  return { functions: records.length, averageComplexity: records.length ? sum / records.length : null,
    maxComplexity: records.reduce((max, item) => Math.max(max, item.complexity), 0),
    maxNesting: records.reduce((max, item) => Math.max(max, item.nesting), 0),
    overComplexity6: records.filter((item) => item.complexity > 6).length };
}

