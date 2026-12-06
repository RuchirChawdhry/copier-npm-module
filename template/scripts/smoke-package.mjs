import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const root = process.cwd();
const consumer = mkdtempSync(join(tmpdir(), "npm-consumer-"));
const manifest = JSON.parse(readFileSync("package.json", "utf8"));
const mode = process.argv[2];
const registry = "https://registry.npmjs.org/";

// Invoke npm through its JS entrypoint, avoiding shell-specific npm.cmd behavior.
function npm(args, cwd = root) {
  return execFileSync(process.execPath, [process.env.npm_execpath, ...args], {
    cwd, encoding: "utf8", stdio: ["ignore", "pipe", "inherit"],
  });
}

// Compute an integrity value directly from the actual distribution bytes.
function integrity(file) {
  return "sha512-" + createHash("sha512").update(readFileSync(file)).digest("base64");
}

// Pack either the local distribution or the exact published version.
function pack() {
  const spec = mode === "--published" ? [manifest.name + "@" + manifest.version, "--registry", registry, "--prefer-online"] : [];
  const [packed] = JSON.parse(npm(["pack", ...spec, "--json", "--ignore-scripts", "--pack-destination", consumer]));
  const tarball = join(consumer, packed.filename);
  const forbidden = packed.files.filter(({ path }) => !/^(dist\/|package\.json$|README\.md$|LICENSE$|CHANGELOG\.md$)/.test(path));
  if (forbidden.length) throw new Error("Unexpected package files: " + JSON.stringify(forbidden));
  return tarball;
}

// Validate the exact tarball, not an independent repack of the working tree.
function validators(tarball) {
  console.log(npm(["exec", "--offline", "--", "publint", "--strict", tarball]));
  console.log(npm(["exec", "--offline", "--", "attw", "--profile", "esm-only", tarball]));
}

// Exercise installed JavaScript and TypeScript APIs in an independent consumer.
function smoke(tarball) {
  writeFileSync(join(consumer, "package.json"), JSON.stringify({ private: true, type: "module" }));
  const spec = mode === "--published" ? manifest.name + "@" + manifest.version : tarball;
  npm(["install", "--ignore-scripts", "--no-audit", "--no-fund", "--registry", registry, spec], consumer);
  if (mode === "--published") verifyInstalled(tarball);
  const name = JSON.stringify(manifest.name);
  const source = `import { greet } from ${name};\nif (greet("npm") !== "Hello, npm!") throw new Error("Invalid greeting");\n`;
  writeFileSync(join(consumer, "smoke.mjs"), source);
  writeFileSync(join(consumer, "smoke.mts"), source);
  execFileSync(process.execPath, [join(consumer, "smoke.mjs")], { cwd: consumer, stdio: "inherit" });
  execFileSync(process.execPath, [
    resolve(root, "node_modules/typescript/bin/tsc"),
    "--ignoreConfig", "--noEmit", "--strict", "--module", "NodeNext", "smoke.mts"
  ], { cwd: consumer, stdio: "inherit" });
  console.log("Installed JavaScript and TypeScript package smoke tests passed.");
}

// Confirm the consumer resolved the same integrity before executing published code.
function verifyInstalled(tarball) {
  const lock = JSON.parse(readFileSync(join(consumer, "package-lock.json"), "utf8"));
  const installed = lock.packages["node_modules/" + manifest.name];
  if (installed.integrity !== integrity(tarball)) throw new Error("Installed registry integrity mismatch");
}

// Record the source revision even for an unborn checkout; dirty candidates are local-only.
function sourceRevision() {
  const head = spawnSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" });
  const status = execFileSync("git", ["status", "--porcelain"], { encoding: "utf8" });
  return { commit: head.status === 0 ? head.stdout.trim() : null, dirty: Boolean(status.trim()) };
}

// Persist only the validated candidate and its exact source and content identity.
function saveCandidate(tarball) {
  const dir = ".artifacts/release";
  mkdirSync(dir, { recursive: true });
  copyFileSync(tarball, join(dir, "package.tgz"));
  const receipt = { schemaVersion: 1, name: manifest.name, version: manifest.version,
    repository: manifest.repository.url, ...sourceRevision(), integrity: integrity(tarball) };
  writeFileSync(join(dir, "candidate.json"), JSON.stringify(receipt, null, 2) + "\n");
  console.log(JSON.stringify(receipt));
}

// Reject any registry distribution that differs from the prepared candidate.
function verifyCandidate(tarball) {
  const receipt = JSON.parse(readFileSync(process.argv[3], "utf8"));
  if (receipt.name !== manifest.name || receipt.version !== manifest.version) throw new Error("Candidate identity mismatch");
  if (receipt.integrity !== integrity(tarball)) throw new Error("Published tarball integrity mismatch");
  return receipt;
}

try {
  const tarball = pack();
  if (mode === "--published") verifyCandidate(tarball);
  if (["--check-only", "--check-and-test", "--release"].includes(mode)) validators(tarball);
  if (mode !== "--check-only") smoke(tarball);
  if (mode === "--release") saveCandidate(tarball);
  if (mode === "--published") console.log(npm(["audit", "signatures", "--registry", registry], consumer));
} finally {
  rmSync(consumer, { recursive: true, force: true });
}
