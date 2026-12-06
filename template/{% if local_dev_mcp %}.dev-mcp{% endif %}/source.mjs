import { globSync, readFileSync, realpathSync } from "node:fs";
import { isAbsolute, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const root = realpathSync(fileURLToPath(new URL("../", import.meta.url)));
const sourceExtension = /\.(?:[cm]?[jt]s|[jt]sx)$/;

// Restrict reads to real project source files, including against symlink traversal.
export function sourcePath(path) {
  const file = realpathSync(resolve(root, path));
  const name = relative(root, file);
  if (name.startsWith("..") || isAbsolute(name) || !sourceExtension.test(name)) {
    throw new Error("Expected a JS/TS source file within the project.");
  }
  if (name.split(/[\\/]/).some((part) => [".git", ".dev-mcp", "node_modules", "dist", "coverage"].includes(part))) {
    throw new Error("Generated, dependency and MCP source directories are excluded.");
  }
  return file;
}

// Return portable project-relative paths.
export function displayPath(file) {
  return relative(root, file).replaceAll("\\", "/");
}

// Read source without importing or executing it.
export function readSource(path) {
  const file = sourcePath(path);
  return { file, text: readFileSync(file, "utf8") };
}

// Enumerate only the conventional library/test/benchmark trees when no file is selected.
export function sourceFiles(path) {
  if (path) return [sourcePath(path)];
  return globSync(["src/**/*", "tests/**/*", "benchmarks/**/*"], { cwd: root })
    .filter((file) => sourceExtension.test(file))
    .map(sourcePath);
}

// Limit returned snippets, not the source used for analysis.
export function excerpt(text) {
  return text.slice(0, 500);
}
