import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { root } from "./source.mjs";

// Run the already-installed root Knip CLI directly, preserving its native diagnostics.
export function dependencyStatus() {
  const dir = join(root, "node_modules", "knip");
  const manifest = JSON.parse(readFileSync(join(dir, "package.json"), "utf8"));
  const bin = typeof manifest.bin === "string" ? manifest.bin : manifest.bin.knip;
  const child = spawnSync(process.execPath, [join(dir, bin), "--reporter", "json"], {
    cwd: root, encoding: "utf8", maxBuffer: 8 * 1024 * 1024,
  });
  if (child.error) throw child.error;
  return { engine: "knip", exitCode: child.status, stdout: child.stdout, stderr: child.stderr };
}
