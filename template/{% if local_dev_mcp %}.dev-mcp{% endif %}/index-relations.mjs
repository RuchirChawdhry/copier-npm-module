import { ts } from "./index-source.mjs";
import { displayPath } from "./source.mjs";
import { canonical, identity, location, target, visit } from "./index-symbols.mjs";

// Find the nearest named callable, including a variable-assigned arrow.
function caller(node) {
  let parent = node.parent;
  while (parent) {
    if (ts.isFunctionLike(parent)) return callableOwner(parent);
    parent = parent.parent;
  }
  return null;
}

// Prefer the named variable declaration to its anonymous function initializer.
function callableOwner(node) {
  if (node.parent && ts.isVariableDeclaration(node.parent)) return node.parent;
  return node;
}

// Resolve a target only if it belongs to the indexed declaration set.
function indexedId(node, ids) {
  if (!node) return null;
  const id = identity(node);
  return ids.has(id) ? id : null;
}

// Resolve calls with the checker rather than matching textual function names.
function callEdge(node, checker, ids) {
  const signature = checker.getResolvedSignature(node);
  const declaration = signature?.declaration;
  const resolved = declaration ? indexedId(callableOwner(declaration), ids) : null;
  const to = resolved ?? indexedId(target(checker, node.expression), ids);
  return { ...location(node), from: indexedId(caller(node), ids), to,
    callee: node.expression.getText().slice(0, 160), resolution: to ? "internal" : "external-or-unresolved" };
}

// Resolve identifier references through aliases and omit the defining identifier itself.
function referenceEdge(node, checker, ids) {
  const declaration = target(checker, node);
  if (!declaration || declaration.name === node) return null;
  const to = indexedId(declaration, ids);
  if (!to) return null;
  return { ...location(node), to, from: indexedId(caller(node), ids) };
}

// Gather direct semantic relationships in a single walk per source file.
export function relationships(file, checker, ids) {
  const calls = [];
  const references = [];
  visit(file, (node) => {
    if (ts.isCallExpression(node) || ts.isNewExpression(node)) calls.push(callEdge(node, checker, ids));
    if (!ts.isIdentifier(node)) return;
    const ref = referenceEdge(node, checker, ids);
    if (ref) references.push(ref);
  });
  return { calls, references };
}

// Resolve module specifiers via TypeScript, including paths aliases and re-exports.
function moduleEdge(node, specifier, options, files) {
  const name = specifier.text;
  const loc = location(node);
  const resolved = ts.resolveModuleName(name, node.getSourceFile().fileName, options, ts.sys).resolvedModule;
  const candidate = resolved ? displayPath(resolved.resolvedFileName) : null;
  const internal = files.has(candidate);
  return { ...loc, specifier: name, to: internal ? candidate : null,
    kind: ts.SyntaxKind[node.kind], typeOnly: Boolean(node.isTypeOnly || node.importClause?.isTypeOnly),
    resolution: internal ? "internal" : "external-or-unresolved" };
}

// Recognize static imports, re-exports, dynamic imports and require with literal arguments.
function specifierOf(node) {
  if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) return node.moduleSpecifier;
  if (!ts.isCallExpression(node)) return null;
  const name = node.expression.getText();
  if (name === "import" || name === "require") return node.arguments[0];
  return null;
}

// Record only literal module references; computed imports remain unresolved.
export function importsFor(file, options, files) {
  const edges = [];
  visit(file, (node) => {
    const spec = specifierOf(node);
    if (spec && ts.isStringLiteralLike(spec)) edges.push(moduleEdge(node, spec, options, files));
  });
  return edges;
}

// Resolve named, default and star re-exports using the compiler's module symbol table.
export function exportsFor(file, checker, ids) {
  const symbol = checker.getSymbolAtLocation(file);
  if (!symbol) return [];
  return checker.getExportsOfModule(symbol).map((entry) => {
    const actual = canonical(checker, entry);
    const declaration = actual?.valueDeclaration ?? actual?.declarations?.[0];
    return { file: displayPath(file.fileName), name: entry.getName(), target: indexedId(declaration, ids),
      typeOnly: Boolean(actual.flags & ts.SymbolFlags.Type) && !(actual.flags & ts.SymbolFlags.Value) };
  });
}

// Derive reverse references and source/test links from actual semantic edges.
export function testMappings(references, imports, symbols) {
  const test = /(^|\/)(tests?|test-d|__tests__)(\/|$)|\.(test|spec)\.[^.]+$/;
  const byId = new Map(symbols.map((item) => [item.id, item]));
  const symbolLinks = references.filter((edge) => test.test(edge.file) && !test.test(byId.get(edge.to).file))
    .map((edge) => ({ test: edge.file, source: byId.get(edge.to).file, symbol: edge.to }));
  const fileLinks = imports.filter((edge) => edge.to && test.test(edge.file) && !test.test(edge.to))
    .map((edge) => ({ test: edge.file, source: edge.to, symbol: null }));
  return [...new Map([...symbolLinks, ...fileLinks].map((link) => [JSON.stringify(link), link])).values()];
}

