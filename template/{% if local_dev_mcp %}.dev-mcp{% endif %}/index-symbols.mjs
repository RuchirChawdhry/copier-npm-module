import { ts } from "./index-source.mjs";
import { displayPath } from "./source.mjs";

// Convert a node into a portable, one-based source range and UTF-16 offset.
export function location(node) {
  const file = node.getSourceFile();
  const start = node.getStart(file);
  return { file: displayPath(file.fileName), start, end: node.getEnd(),
    line: file.getLineAndCharacterOfPosition(start).line + 1,
    endLine: file.getLineAndCharacterOfPosition(node.getEnd()).line + 1 };
}

const kinds = new Map([
    [ts.SyntaxKind.FunctionDeclaration, "function"], [ts.SyntaxKind.MethodDeclaration, "method"],
    [ts.SyntaxKind.Constructor, "constructor"], [ts.SyntaxKind.GetAccessor, "getter"],
    [ts.SyntaxKind.SetAccessor, "setter"], [ts.SyntaxKind.ClassDeclaration, "class"],
    [ts.SyntaxKind.InterfaceDeclaration, "interface"], [ts.SyntaxKind.TypeAliasDeclaration, "type"],
    [ts.SyntaxKind.EnumDeclaration, "enum"], [ts.SyntaxKind.PropertyDeclaration, "property"],
    [ts.SyntaxKind.PropertySignature, "property"], [ts.SyntaxKind.MethodSignature, "method"],
    [ts.SyntaxKind.VariableDeclaration, "variable"], [ts.SyntaxKind.EnumMember, "enum-member"],
    [ts.SyntaxKind.TypeParameter, "type-parameter"],
  ]);

// Identify named declarations, including variable-assigned functions and class members.
export function declarationKind(node) {
  if (ts.isVariableDeclaration(node) && node.initializer && ts.isFunctionLike(node.initializer)) return "function";
  if (ts.isVariableDeclaration(node) && (node.parent.flags & ts.NodeFlags.Const)) return "constant";
  return kinds.get(node.kind);
}

// Return the actual function body node for a named arrow or function expression.
export function callable(node) {
  if (ts.isVariableDeclaration(node)) return node.initializer;
  return node;
}

// Use declaration locations as stable identity within a source snapshot.
export function identity(node) {
  const loc = location(node);
  return loc.file + ":" + loc.start;
}

// Follow import and re-export aliases to the underlying semantic symbol.
export function canonical(checker, symbol) {
  if (symbol && (symbol.flags & ts.SymbolFlags.Alias)) return checker.getAliasedSymbol(symbol);
  return symbol;
}

// Resolve an identifier or expression to an actual compiler declaration.
export function target(checker, node) {
  const symbol = canonical(checker, checker.getSymbolAtLocation(node));
  return symbol?.valueDeclaration ?? symbol?.declarations?.[0];
}

// Read a preceding source comment when the compiler has no JSDoc description.
function leadingPurpose(node) {
  const owner = ts.isVariableDeclaration(node) ? node.parent.parent : node;
  const file = owner.getSourceFile();
  const ranges = ts.getLeadingCommentRanges(file.text, owner.pos) ?? [];
  const last = ranges.at(-1);
  if (!last) return null;
  return file.text.slice(last.pos, last.end).replace(/^\/[/*]+|\*\/$/g, "").trim().split("\n")[0].trim();
}

// Keep source comments concise without inventing a purpose from the name.
function purpose(node, checker) {
  const symbol = node.name && checker.getSymbolAtLocation(node.name);
  const docs = symbol && ts.displayPartsToString(symbol.getDocumentationComment(checker));
  return docs ? docs.split("\n")[0] : leadingPurpose(node);
}

// Derive overload-aware type signatures directly from compiler types.
function signature(node, checker) {
  const actual = callable(node);
  const sig = actual && ts.isFunctionLike(actual) && checker.getSignatureFromDeclaration(actual);
  if (sig) return checker.signatureToString(sig);
  if (node.name) return checker.typeToString(checker.getTypeAtLocation(node.name));
  return null;
}

// Record modifier names without evaluating source code.
function modifiers(node) {
  return ts.canHaveModifiers(node) ? (ts.getModifiers(node) ?? []).map((item) => ts.tokenToString(item.kind)) : [];
}

// Represent class heritage and generic parameters as syntax, not source bodies.
function structure(node) {
  return { heritage: (node.heritageClauses ?? []).map((item) => item.getText()),
    generics: (node.typeParameters ?? []).map((item) => item.getText()),
    members: (node.members ?? []).map((item) => item.name?.getText() ?? ts.SyntaxKind[item.kind]) };
}

// Summarize declarations without copying implementations or constant values.
export function describe(node, checker) {
  const kind = declarationKind(node);
  const name = node.name?.getText() ?? ts.SyntaxKind[node.kind];
  return { id: identity(node), name, kind, ...location(node), signature: signature(node, checker),
    purpose: purpose(node, checker), modifiers: modifiers(node), ...structure(node),
    deprecated: ts.getJSDocTags(node).some((tag) => tag.tagName.text === "deprecated") };
}

// Recursively enumerate compiler nodes using its native visitor.
export function visit(node, fn) {
  fn(node);
  ts.forEachChild(node, (child) => visit(child, fn));
}

// Include nested named declarations without inventing names for anonymous callbacks.
export function symbolsFor(file, checker) {
  const records = [];
  visit(file, (node) => {
    if (declarationKind(node)) records.push(describe(node, checker));
  });
  return records;
}

