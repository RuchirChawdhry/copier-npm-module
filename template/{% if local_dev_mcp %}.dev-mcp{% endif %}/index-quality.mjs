import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { dependencyStatus } from "./dependency.mjs";
import { root } from "./source.mjs";

// Use the actual Knip JSON output; never label unavailable analysis as clean.
export function knipFindings() {
  try {
    const report = dependencyStatus();
    return { available: true, exitCode: report.exitCode, issues: JSON.parse(report.stdout) };
  } catch {
    return { available: false, reason: "Knip did not provide valid JSON." };
  }
}

// Read stable Oxlint diagnostics from its native CLI, excluding volatile timing statistics.
export function lintFindings(files) {
  if (!files.length) return { available: true, issues: [] };
  const dir = join(root, "node_modules", "oxlint");
  try {
    const manifest = JSON.parse(readFileSync(join(dir, "package.json"), "utf8"));
    const child = spawnSync(process.execPath, [join(dir, manifest.bin.oxlint), "--format", "json", ...files], {
      cwd: root, encoding: "utf8", maxBuffer: 16 * 1024 * 1024,
    });
    return { available: true, exitCode: child.status, issues: JSON.parse(child.stdout).diagnostics };
  } catch {
    return { available: false, reason: "Oxlint did not provide valid JSON." };
  }
}

// Build a directed graph from resolved runtime module edges.
function adjacency(imports) {
  const graph = new Map();
  for (const edge of imports) {
    if (!edge.to || edge.typeOnly) continue;
    const list = graph.get(edge.file) ?? [];
    list.push(edge.to);
    graph.set(edge.file, list);
  }
  return graph;
}

// Report representative DFS back-edge cycles, without claiming every possible cycle.
function walk(file, graph, state) {
  if (state.done.has(file)) return;
  if (state.active.has(file)) {
    state.cycles.push([...state.stack.slice(state.stack.indexOf(file)), file]);
    return;
  }
  state.active.add(file);
  state.stack.push(file);
  for (const next of graph.get(file) ?? []) walk(next, graph, state);
  state.stack.pop();
  state.active.delete(file);
  state.done.add(file);
}

// Keep circular import analysis independent of Knip version support.
export function cyclesFor(imports) {
  const graph = adjacency(imports);
  const state = { active: new Set(), done: new Set(), stack: [], cycles: [] };
  for (const file of graph.keys()) walk(file, graph, state);
  return state.cycles;
}

// Retrieve actual Go Task inventory without executing any registered task.
export function tasksFor() {
  const child = spawnSync("task", ["--list-all", "--json"], { cwd: root, encoding: "utf8" });
  try {
    return JSON.parse(child.stdout).tasks.map(({ name, desc }) => ({ name, description: desc ?? "" }))
      .sort((a, b) => a.name.localeCompare(b.name));
  } catch {
    return null;
  }
}

