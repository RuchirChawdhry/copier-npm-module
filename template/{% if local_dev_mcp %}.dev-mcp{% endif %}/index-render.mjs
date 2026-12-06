const callableKinds = new Set(["function", "method", "constructor", "getter", "setter"]);
const typeKinds = new Set(["interface", "type", "enum", "enum-member", "type-parameter"]);

// Escape table delimiters and control characters so source comments cannot break the index layout.
function cell(value) {
  const text = typeof value === "object" && value !== null ? JSON.stringify(value) : String(value ?? "—");
  return text.replaceAll("|", "&#124;").replace(/\r?\n/g, " ").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

// Keep empty sections visible; every requested category has a stable heading.
function table(title, headings, rows) {
  const header = headings.map(cell).join(" | ");
  const separator = headings.map(() => "---").join(" | ");
  const body = rows.map((row) => "| " + row.map(cell).join(" | ") + " |").join("\n");
  return "## " + title + "\n\n" + (body ? "| " + header + " |\n| " + separator + " |\n" + body : "None detected.") + "\n";
}

// Show each definition's actual line range without embedding source bodies.
function where(record) {
  return record.line ? record.file + ":" + record.line + "–" + (record.endLine ?? record.line) : record.file;
}

// Link graph edges back to stable symbol identities while showing human-readable names.
function label(id, names) {
  if (!id) return "top-level / unresolved";
  return names.get(id) ?? id;
}

// Build the inventory tables without duplicating symbol bodies.
function inventorySections(model) {
  const { symbols } = model;
  const rows = (items) => items.map((s) => [s.name, s.kind, s.signature, s.purpose, where(s)]);
  const headings = ["Symbol", "Kind", "Signature/type", "Purpose", "Location"];
  return [
    table("Function inventory", headings, rows(symbols.filter((s) => callableKinds.has(s.kind)))),
    table("Class inventory", ["Class", "Heritage", "Generics", "Members", "Location"],
      symbols.filter((s) => s.kind === "class").map((s) => [s.name, s.heritage, s.generics, s.members, where(s)])),
    table("Type inventory", headings, rows(symbols.filter((s) => typeKinds.has(s.kind)))),
    table("Constants", headings, rows(symbols.filter((s) => s.kind === "constant"))),
  ];
}

// Render semantic edges and test associations rather than guessing dependencies from names.
function graphSections(model, names) {
  return [
    table("Imports", ["From", "Specifier", "Resolved file", "Kind", "Type only"],
      model.imports.map((e) => [where(e), e.specifier, e.to, e.kind, e.typeOnly])),
    table("Exports", ["Module", "Export", "Target", "Type only"],
      model.exports.map((e) => [e.file, e.name, label(e.target, names), e.typeOnly])),
    table("Call graph", ["Caller", "Callee", "Resolution", "Location"],
      model.calls.map((e) => [label(e.from, names), e.to ? label(e.to, names) : e.callee, e.resolution, where(e)])),
    table("Reverse references", ["Target", "Used by", "Location"],
      model.references.map((e) => [label(e.to, names), label(e.from, names), where(e)])),
    table("Test mappings", ["Test", "Source", "Symbol"],
      model.testMappings.map((e) => [e.test, e.source, e.symbol ? label(e.symbol, names) : "module import"])),
    table("Dependency graph", ["From", "To", "Type only"],
      model.dependencyGraph.map((e) => [e.file, e.to, e.typeOnly])),
  ];
}

// Make unavailable quality tools explicit and retain their machine-readable findings in JSON.
function qualityRows(quality) {
  const rows = quality.undocumented.map((s) => ["Missing purpose comment", s.name, where(s)]);
  rows.push(...quality.cycles.map((cycle) => ["Circular import", cycle.join(" → "), "Resolved module graph"]));
  rows.push(["Knip", quality.unused.available ? quality.unused.issues : quality.unused.reason, "Native JSON"]);
  rows.push(["Oxlint", quality.lint.available ? quality.lint.issues : quality.lint.reason, "Native JSON"]);
  return rows;
}

// Include all approved operational and maintenance categories, deliberately excluding coverage.
function operationalSections(model, names) {
  return [
    table("Side effects", ["Operation", "Callee", "Confidence", "Location"],
      model.sideEffects.map((e) => [e.operation, e.callee, e.confidence, where(e)])),
    table("Complexity", ["Function", "AST complexity estimate", "AST nesting estimate", "Location"],
      model.metrics.map((e) => [label(e.symbol, names), e.complexity, e.nesting, where(e)])),
    table("Code quality", ["Finding", "Details", "Location/source"], qualityRows(model.quality)),
    table("Error handling", ["Kind", "Location"], model.errors.map((e) => [e.kind, where(e)])),
    table("Configuration", ["Key", "Kind", "Location"], model.configuration.map((e) => [e.key, e.kind, where(e)])),
    table("Task inventory", ["Task", "Description"], (model.tasks ?? []).map((e) => [e.name, e.description])),
    table("TODOs", ["Marker", "Location"], [
      ...model.todos.map((e) => [e.marker, where(e)]),
      ...model.symbols.filter((e) => e.deprecated).map((e) => ["Deprecated: " + e.name, where(e)]),
    ]),
  ];
}

// Render metadata and public entrypoint exports before internal inventories.
function openingSections(model, names) {
  return [
    table("Project metadata", ["Property", "Value"], Object.entries(model.project)),
    table("Repository structure", ["File", "Documented purpose"], model.files.map((e) => [e.file, e.purpose])),
    table("Public API", ["Export", "Target", "Type only"], model.publicApi.symbols.map((e) => [e.name, label(e.target, names), e.typeOnly])),
    "Declared package subpaths: " + cell(model.publicApi.declared) + "\n",
  ];
}

// Produce deterministic Markdown from the same model used by MCP and JSON.
export function renderIndex(model) {
  const names = new Map(model.symbols.map((s) => [s.id, s.name + " (" + where(s) + ")"]));
  return [
    "# Codebase index\n\nGenerated by dev-mcp. Do not edit manually.\n",
    ...openingSections(model, names), ...inventorySections(model), ...graphSections(model, names),
    ...operationalSections(model, names),
    table("Git information", ["Property", "Value"], Object.entries(model.git)),
    "## Analysis limitations\n\n" + model.limitations.map((item) => "- " + item).join("\n"),
    model.tasks ? "" : "\nGo Task inventory unavailable.",
  ].join("\n") + "\n";
}

