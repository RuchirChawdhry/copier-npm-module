import { spawnSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";

const [name, ...args] = process.argv.slice(2);
const startedAt = new Date().toISOString();
const child = spawnSync(process.execPath, [process.env.npm_execpath, "--silent", ...args], {
  encoding: "utf8",
  maxBuffer: 32 * 1024 * 1024,
});

// Keep native JSON where provided, and preserve text diagnostics otherwise.
function parseOutput(stdout) {
  try {
    return JSON.parse(stdout);
  } catch {
    return null;
  }
}

const stdout = child.stdout ?? "";
const stderr = child.stderr ?? "";
const exitCode = child.status ?? 1;
const report = {
  schemaVersion: 1, name, startedAt, finishedAt: new Date().toISOString(),
  exitCode, signal: child.signal, error: child.error?.message ?? null,
  diagnostics: parseOutput(stdout), stdout, stderr,
};
mkdirSync(".artifacts", { recursive: true });
writeFileSync(`.artifacts/${name}.json`, JSON.stringify(report, null, 2) + "\n");
process.stdout.write(stdout);
process.stderr.write(stderr);
if (child.error) console.error(child.error.message);
process.exitCode = exitCode;
