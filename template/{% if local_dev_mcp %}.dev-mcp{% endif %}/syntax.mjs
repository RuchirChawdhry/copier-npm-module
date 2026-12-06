import { Lang, parse } from "@ast-grep/napi";
import { ast, query } from "@phenomnomnominal/tsquery";
import { parseSync } from "oxc-parser";
import { displayPath, excerpt, readSource, sourceFiles } from "./source.mjs";
import { extname } from "node:path";

const languages = {
  ".ts": Lang.TypeScript, ".mts": Lang.TypeScript, ".cts": Lang.TypeScript,
  ".tsx": Lang.Tsx, ".jsx": Lang.JavaScript, ".js": Lang.JavaScript,
  ".mjs": Lang.JavaScript, ".cjs": Lang.JavaScript,
};

// Use tree-sitter structural patterns rather than text matching.
function structuralMatches(path, pattern) {
  const { file, text } = readSource(path);
  const tree = parse(languages[extname(file)], text).root();
  return tree.findAll(pattern).map((node) => ({
    file: displayPath(file), kind: node.kind(), range: node.range(), text: excerpt(node.text()),
  }));
}

// Search selected code and stop as soon as the requested result budget is exceeded.
export function searchCode({ pattern, path, limit }) {
  const matches = [];
  for (const file of sourceFiles(path)) {
    matches.push(...structuralMatches(file, pattern).slice(0, limit + 1 - matches.length));
    if (matches.length > limit) break;
  }
  return { engine: "ast-grep", matches: matches.slice(0, limit), truncated: matches.length > limit };
}

// Query TypeScript syntax using CSS-like selectors; offsets are UTF-16.
export function queryAst({ path, selector, limit }) {
  const { file, text } = readSource(path);
  const source = ast(text, file);
  const nodes = query(source, selector);
  return {
    engine: "tsquery", file: displayPath(file), truncated: nodes.length > limit,
    matches: nodes.slice(0, limit).map((node) => ({
      start: node.getStart(source), end: node.getEnd(), text: excerpt(node.getText(source)),
    })),
  };
}

// Extract fast parser diagnostics and module metadata without returning a huge AST.
export function inspectAst({ path, limit }) {
  const { file, text } = readSource(path);
  const result = parseSync(file, text);
  return {
    engine: "oxc-parser", file: displayPath(file), errors: result.errors,
    module: result.module,
    statements: result.program.body.slice(0, limit).map(({ type, start, end }) => ({ type, start, end })),
    truncated: result.program.body.length > limit,
  };
}
