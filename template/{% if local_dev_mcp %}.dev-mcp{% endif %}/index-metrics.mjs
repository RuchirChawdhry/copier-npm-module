import { ts } from "./index-source.mjs";
import { callable, declarationKind, identity, location, visit } from "./index-symbols.mjs";

const branches = new Set([ts.SyntaxKind.IfStatement, ts.SyntaxKind.ForStatement, ts.SyntaxKind.ForInStatement,
  ts.SyntaxKind.ForOfStatement, ts.SyntaxKind.WhileStatement, ts.SyntaxKind.DoStatement,
  ts.SyntaxKind.CaseClause, ts.SyntaxKind.CatchClause, ts.SyntaxKind.ConditionalExpression]);
const nested = new Set([...branches, ts.SyntaxKind.SwitchStatement, ts.SyntaxKind.TryStatement]);
const logical = new Set([ts.SyntaxKind.AmpersandAmpersandToken, ts.SyntaxKind.BarBarToken, ts.SyntaxKind.QuestionQuestionToken]);

// Count decision nodes and short-circuit operators; this is an AST estimate, not Oxlint's exact metric.
function decision(node) {
  if (branches.has(node.kind)) return 1;
  return Number(ts.isBinaryExpression(node) && logical.has(node.operatorToken.kind));
}

// Measure a callable without counting the bodies of nested functions twice.
function walkMetric(node, depth, metric) {
  if (ts.isFunctionLike(node)) return;
  const next = depth + Number(nested.has(node.kind));
  metric.complexity += decision(node);
  metric.nesting = Math.max(metric.nesting, next);
  ts.forEachChild(node, (child) => walkMetric(child, next, metric));
}

// Record complexity and nesting for named functions, methods and accessors with bodies.
export function metricsFor(file) {
  const records = [];
  visit(file, (node) => {
    const actual = callable(node);
    if (!declarationKind(node) || !actual?.body || !ts.isFunctionLike(actual)) return;
    const metric = { symbol: identity(node), ...location(node), complexity: 1, nesting: 0 };
    walkMetric(actual.body, 0, metric);
    records.push(metric);
  });
  return records;
}

// Keep only a symbolic callee name; do not include arguments or literal values.
function callee(node) {
  if (ts.isIdentifier(node)) return node.text;
  if (ts.isPropertyAccessExpression(node)) return callee(node.expression) + "." + node.name.text;
  return "<computed>";
}

const effects = [
  ["filesystem-write", /(?:^|\.)(?:writeFile|writeFileSync|appendFile|mkdir|mkdirSync|unlink|rm|rename|copyFile|createWriteStream)$/],
  ["filesystem-read", /(?:^|\.)(?:readFile|readFileSync|readdir|stat|access|createReadStream|existsSync)$/],
  ["network", /(?:^|\.)(?:fetch|request|connect|WebSocket|XMLHttpRequest)$/],
  ["database", /(?:^|\.)(?:DatabaseSync|Database|query|execute|prepare|transaction)$/],
  ["process", /(?:^|\.)(?:spawn|spawnSync|exec|execSync|execFile|execFileSync|fork|exit|kill)$/],
];

// Recognize common side-effect-shaped calls; name matches are explicitly heuristic.
function sideEffect(node) {
  if (!ts.isCallExpression(node) && !ts.isNewExpression(node)) return null;
  const name = callee(node.expression);
  const effect = effects.find(([, pattern]) => pattern.test(name));
  return effect ? { ...location(node), operation: effect[0], callee: name, confidence: "heuristic" } : null;
}

// Extract environment variable key names only, including bracket notation.
function envKey(node) {
  if (!ts.isPropertyAccessExpression(node) && !ts.isElementAccessExpression(node)) return null;
  if (node.expression.getText() !== "process.env" && node.expression.getText() !== "import.meta.env") return null;
  if (ts.isPropertyAccessExpression(node)) return node.name.text;
  return ts.isStringLiteralLike(node.argumentExpression) ? node.argumentExpression.text : "<computed>";
}

// Record errors and catch locations without copying thrown messages or source bodies.
function errorSite(node) {
  if (ts.isThrowStatement(node)) return { ...location(node), kind: "throw" };
  if (ts.isCatchClause(node)) return { ...location(node), kind: "catch" };
  return null;
}

// Extract evidence for side effects, exceptions and environment configuration in one walk.
export function observations(file) {
  const sideEffects = [];
  const errors = [];
  const configuration = [];
  visit(file, (node) => {
    const effect = sideEffect(node);
    const error = errorSite(node);
    const key = envKey(node);
    if (effect) sideEffects.push(effect);
    if (error) errors.push(error);
    if (key) configuration.push({ ...location(node), key, kind: "environment" });
  });
  return { sideEffects, errors, configuration };
}

// Scan actual compiler comment trivia, not string literals, for maintenance markers.
export function todoComments(file) {
  const scanner = ts.createScanner(ts.ScriptTarget.Latest, false, file.languageVariant, file.text);
  const results = [];
  for (let token = scanner.scan(); token !== ts.SyntaxKind.EndOfFileToken; token = scanner.scan()) {
    if (token !== ts.SyntaxKind.SingleLineCommentTrivia && token !== ts.SyntaxKind.MultiLineCommentTrivia) continue;
    const matches = scanner.getTokenText().matchAll(/\b(TODO|FIXME|HACK|XXX)\b/g);
    for (const match of matches) {
      const line = file.getLineAndCharacterOfPosition(scanner.getTokenPos() + match.index).line + 1;
      results.push({ line, marker: match[0] });
    }
  }
  return results;
}

