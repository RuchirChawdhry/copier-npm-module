import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { join } from "node:path";
import { currentModel } from "./index.mjs";
import { manifest } from "./index-source.mjs";
import { tasksFor } from "./index-quality.mjs";
import { page } from "./index-queries.mjs";
import { root } from "./source.mjs";

// Use Go Task's actual JSON inventory; do not execute task bodies.
export function listTasks(args = {}) {
  const tasks = tasksFor();
  if (!tasks) return { available: false, reason: "Go Task inventory unavailable" };
  const query = (args.query ?? "").toLowerCase();
  return { available: true, ...page(tasks.filter((task) => task.name.toLowerCase().includes(query)), args) };
}

// Keep compact-context samples short even for unusually long declarations or comments.
function shorten(value, length = 180) {
  return typeof value === "string" ? value.slice(0, length) : value;
}

// Select high-value public symbols without returning implementation text.
function publicSample(model, limit) {
  const byId = new Map(model.symbols.map((item) => [item.id, item]));
  return model.publicApi.symbols.slice(0, limit).map((entry) => {
    const item = byId.get(entry.target);
    return { name: shorten(entry.name), file: shorten(item?.file), signature: shorten(item?.signature),
      purpose: shorten(item?.purpose) };
  });
}

// Summarize counts and quality availability independently of the preview length.
function counts(model) {
  return { files: model.files.length, symbols: model.symbols.length, publicExports: model.publicApi.symbols.length,
    calls: model.calls.length, dependencies: model.dependencyGraph.length, tests: new Set(model.testMappings.map((link) => link.test)).size,
    undocumented: model.quality.undocumented.length, circularImports: model.quality.cycles.length };
}

// Return a concise snapshot with explicit preview counts, not the complete index.
export function compactContext({ limit = 8 } = {}, model = currentModel()) {
  const { name, version, format, runtime } = model.project;
  return { project: { name, version, format, runtime }, git: model.git, counts: counts(model),
    publicApi: publicSample(model, limit), files: model.files.slice(0, limit).map((item) => shorten(item.file)),
    tasks: (model.tasks ?? []).slice(0, limit).map((item) => shorten(item.name)),
    qualityAvailable: { knip: model.quality.unused.available, oxlint: model.quality.lint.available },
    previewLimit: limit, next: ["symbols", "file_outline", "call_graph", "related_tests", "get_index"] };
}

// Invoke only fixed Git commands, never user-supplied shell expressions.
function git(args) {
  const child = spawnSync("git", args, { cwd: root, encoding: "utf8", timeout: 5000 });
  return { ok: child.status === 0, output: String(child.stdout || "").trim() };
}

// Report changeset filenames only; no release notes or arbitrary file contents.
function pendingChangesets() {
  const dir = join(root, ".changeset");
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter((name) => name.endsWith(".md") && name !== "README.md").sort();
}

// Check build and diagnostic artifact presence, not whether they prove current-source success.
function artifacts() {
  const paths = ["dist/index.js", "dist/index.d.ts", "package-lock.json", ".artifacts/lint.json",
    ".artifacts/typecheck.json", ".artifacts/test-results.json", ".artifacts/knip.json"];
  return Object.fromEntries(paths.map((file) => [file, existsSync(join(root, file))]));
}

// Check a local receipt without executing release commands or exposing credentials.
function candidateStatus(pkg) {
  try {
    const dir = join(root, ".artifacts/release");
    const receipt = JSON.parse(readFileSync(join(dir, "candidate.json"), "utf8"));
    const digest = "sha512-" + createHash("sha512").update(readFileSync(join(dir, "package.tgz"))).digest("base64");
    const valid = receipt.integrity === digest && receipt.name === pkg.name && receipt.version === pkg.version;
    return { state: valid ? "present" : "mismatch", version: receipt.version,
      commit: receipt.commit, dirty: receipt.dirty, integrity: receipt.integrity };
  } catch {
    return { state: "missing-or-unreadable" };
  }
}

// Provide observable local release facts without running builds, publishing or registry requests.
export function releaseStatus() {
  const pkg = manifest();
  const status = git(["status", "--porcelain"]);
  const tag = git(["tag", "--list", "v" + pkg.version, pkg.version]);
  return { package: pkg.name, version: pkg.version, private: Boolean(pkg.private),
    git: { available: status.ok, clean: status.ok ? !status.output : null, versionTags: tag.ok ? tag.output.split("\n").filter(Boolean) : null },
    pendingChangesets: pendingChangesets(), artifacts: artifacts(), candidate: candidateStatus(pkg),
    readiness: "unverified", publication: "not-checked", next: ["task release:prepare", "registry_info"],
    note: "Artifact presence is not proof of freshness or successful validation. No publish or release action was executed." };
}

