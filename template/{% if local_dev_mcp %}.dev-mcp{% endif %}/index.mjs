import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { buildIndex } from "./index-model.mjs";
import { fingerprint, inventory, revision } from "./index-source.mjs";
import { renderIndex } from "./index-render.mjs";
import { root } from "./source.mjs";

const markdown = join(root, "INDEX.md");
const data = join(root, ".dev-mcp", "data", "index.json");

// Persist the two generated representations; application sources are never modified.
export function generateIndex() {
  const model = buildIndex();
  mkdirSync(join(root, ".dev-mcp", "data"), { recursive: true });
  writeFileSync(data, JSON.stringify(model, null, 2) + "\n");
  writeFileSync(markdown, renderIndex(model));
  return { files: ["INDEX.md", ".dev-mcp/data/index.json"], git: model.git,
    sourceFiles: model.files.length, symbols: model.symbols.length,
    qualityAvailable: model.quality.unused.available && model.quality.lint.available };
}

// Compare source revision and fingerprint independently of artifact integrity.
function sameSnapshot(model, git) {
  return model.git.commit === git.commit && model.git.fingerprint === git.fingerprint;
}

// Distinguish missing and stale artifacts without running expensive semantic analysis.
export function indexStatus() {
  const git = { commit: revision(), fingerprint: fingerprint(inventory()) };
  if (!existsSync(data) || !existsSync(markdown)) return { state: "missing", git };
  try {
    const model = JSON.parse(readFileSync(data, "utf8"));
    const same = sameSnapshot(model, git);
    const valid = renderIndex(model) === readFileSync(markdown, "utf8");
    return { state: same && valid ? "current" : "stale", git, indexed: model.git };
  } catch {
    return { state: "invalid", git };
  }
}

// Refresh once on demand; read-only targeted queries can reuse a current snapshot.
export function currentModel() {
  if (indexStatus().state !== "current") generateIndex();
  return JSON.parse(readFileSync(data, "utf8"));
}

// Retrieve the complete index or a bounded, section-specific record slice.
export function getIndex({ section, limit = 30, offset = 0 }) {
  const model = currentModel();
  const value = model[section];
  if (!Array.isArray(value)) return { section, value };
  return { section, total: value.length, offset, records: value.slice(offset, offset + limit) };
}

// Use the common index for file-level navigation and relationships.
export function fileOutline({ path, limit = 30 }) {
  const model = currentModel();
  return {
    path, file: model.files.find((item) => item.file === path) ?? null,
    symbols: model.symbols.filter((item) => item.file === path).slice(0, limit),
    imports: model.imports.filter((item) => item.file === path).slice(0, limit),
    exports: model.exports.filter((item) => item.file === path).slice(0, limit),
  };
}

// Remove only generated artifacts, leaving source and other MCP data intact.
export function cleanIndex() {
  rmSync(markdown, { force: true });
  rmSync(data, { force: true });
  return { state: "missing" };
}

