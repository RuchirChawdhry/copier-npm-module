import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { lstatSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { createRequire } from "node:module";
import { root } from "./source.mjs";

export const ts = createRequire(new URL("../package.json", import.meta.url))("typescript");
// Read package metadata without importing the library.
export const manifest = () => JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
const excluded = /(^|\/)(node_modules|dist|coverage|\.artifacts|\.git|\.dev-mcp|build)(\/|$)/;
const sensitive = /(^|\/)(\.env[^/]*|[^/]*(?:secret|credential|private[-_]?key)[^/]*|\.npmrc|\.netrc)(\/|$)|\.(pem|key|p12|pfx|jks)$/i;
const sourcePattern = /\.(?:[cm]?[jt]s|[jt]sx)$/;

// Enumerate Git-visible regular files; never follow symlinks or include generated or secret inputs.
export function inventory() {
  const output = execFileSync("git", ["ls-files", "-z", "--cached", "--others", "--exclude-standard"], { cwd: root, encoding: "utf8" });
  return [...new Set(output.split("\0").filter(Boolean))].filter(isInput).sort();
}

// Deleted tracked files and symlinks are not readable index inputs.
function isInput(file) {
  if (excluded.test(file) || sensitive.test(file) || file === "INDEX.md") return false;
  try {
    return lstatSync(join(root, file)).isFile();
  } catch {
    return false;
  }
}

// Hash input contents, not mtimes or absolute paths, for deterministic freshness.
export function fingerprint(files) {
  const hash = createHash("sha256");
  for (const file of files) {
    hash.update(file).update("\0").update(readFileSync(join(root, file))).update("\0");
  }
  return hash.digest("hex");
}

// Keep the revision separate from the source fingerprint; support unborn repositories.
export function revision() {
  try {
    return execFileSync("git", ["rev-parse", "HEAD"], { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
  } catch {
    return null;
  }
}

// Analyze all Git-visible JS/TS files with the library's compiler and actual configuration.
export function createAnalysis(files) {
  const config = ts.readConfigFile(join(root, "tsconfig.json"), ts.sys.readFile);
  const parsed = ts.parseJsonConfigFileContent(config.config, ts.sys, root);
  const names = files.filter((file) => sourcePattern.test(file)).map((file) => join(root, file));
  const program = ts.createProgram(names, { ...parsed.options, allowJs: true, noEmit: true });
  return { program, checker: program.getTypeChecker(), options: parsed.options,
    sources: names.map((file) => program.getSourceFile(file)).filter(Boolean) };
}

