import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const mode = process.argv[2];
const manifest = JSON.parse(readFileSync("package.json", "utf8"));
const mcpEnabled = existsSync(".dev-mcp/package.json");

// Collect command status without network access or shell interpolation.
function probe(command, args, cwd = ".") {
  const { status, stdout, stderr, error } = spawnSync(command, args, {
    cwd, encoding: "utf8", maxBuffer: 8 * 1024 * 1024,
  });
  return {
    ok: status === 0,
    exitCode: status,
    stdout: String(stdout || "").trim(),
    stderr: String(stderr || error || "").trim(),
  };
}

// Use npm's native dependency-tree check, including its exit status.
function dependencies(cwd) {
  const result = probe(process.execPath, [process.env.npm_execpath, "ls", "--depth=0", "--json"], cwd);
  const { stdout, ...state } = result;
  let tree = null;
  try { tree = JSON.parse(stdout); } catch { /* npm may fail before emitting JSON. */ }
  return { ...state, tree, lockfile: existsSync(join(cwd, "package-lock.json")) };
}

// List last-run evidence without claiming that it covers the current source.
function evidence() {
  if (!existsSync(".artifacts")) return [];
  return readdirSync(".artifacts").filter((name) => !["doctor.json", "status.json"].includes(name))
    .map((name) => ({ path: join(".artifacts", name), modifiedAt: statSync(join(".artifacts", name)).mtime.toISOString() }));
}

const tools = {
  node: { ok: Number(process.versions.node.split(".")[0]) === 24, version: process.version },
  npm: probe(process.execPath, [process.env.npm_execpath, "--version"]),
  git: probe("git", ["--version"]),
  task: probe("task", ["--version"]),
};
const root = dependencies(".");
const mcp = mcpEnabled ? dependencies(".dev-mcp") : null;
const git = { branch: probe("git", ["branch", "--show-current"]), changes: probe("git", ["status", "--porcelain"]) };
const issues = [];
if (!tools.node.ok) issues.push({ check: "node", action: "Install Node.js 24 LTS." });
for (const name of ["npm", "git", "task"]) {
  if (!tools[name].ok) issues.push({ check: name, action: `Install or expose ${name} on PATH.` });
}
if (!git.changes.ok) issues.push({ check: "git-repository", action: "Initialize Git or run from the repository root." });
if (!root.ok || !root.lockfile) issues.push({ check: "dependencies", action: "Run task init; if the manifest intentionally changed, run task deps:lock first." });
if (mcp && (!mcp.ok || !mcp.lockfile)) issues.push({ check: "local-dev-mcp", action: "Run task mcp:init; refresh its lock explicitly with task mcp:lock if needed." });
const report = {
  schemaVersion: 1, kind: mode, observedAt: new Date().toISOString(),
  ok: issues.length === 0, project: { name: manifest.name, version: manifest.version, engines: manifest.engines },
  tools, git, dependencies: root, localDevMcp: { enabled: mcpEnabled, dependencies: mcp },
  build: { entry: existsSync("dist/index.js"), declarations: existsSync("dist/index.d.ts") },
  copier: { answersFile: existsSync(".copier-answers.yml") }, evidence: evidence(), issues,
};
mkdirSync(".artifacts", { recursive: true });
const json = JSON.stringify(report, null, 2) + "\n";
writeFileSync(`.artifacts/${mode}.json`, json);
process.stdout.write(json);
if (mode === "doctor" && !report.ok) process.exitCode = 1;
