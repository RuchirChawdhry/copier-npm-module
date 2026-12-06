import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const root = process.cwd();
const consumer = mkdtempSync(join(tmpdir(), "npm-consumer-"));
const manifest = JSON.parse(readFileSync("package.json", "utf8"));

// Invoke npm through its JS entrypoint, avoiding shell-specific npm.cmd behavior.
function npm(args, cwd = root) {
  return execFileSync(process.execPath, [process.env.npm_execpath, ...args], {
    cwd,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "inherit"],
  });
}

try {
  const [packed] = JSON.parse(npm(["pack", "--json", "--ignore-scripts", "--pack-destination", consumer]));
  const tarball = join(consumer, packed.filename);
  const forbidden = packed.files.filter(({ path }) => !/^(dist\/|package\.json$|README\.md$|LICENSE$|CHANGELOG\.md$)/.test(path));
  if (forbidden.length) throw new Error(`Unexpected package files: ${JSON.stringify(forbidden)}`);

  if (process.argv.includes("--check-only") || process.argv.includes("--check-and-test")) {
    // Both tools support a prepacked tarball; avoid their internal npm subprocesses.
    console.log(npm(["exec", "--offline", "--", "publint", "--strict", tarball]));
    console.log(npm(["exec", "--offline", "--", "attw", "--profile", "esm-only", tarball]));
  }
  if (!process.argv.includes("--check-only")) {
    writeFileSync(join(consumer, "package.json"), JSON.stringify({ private: true, type: "module" }));
    npm(["install", "--ignore-scripts", "--no-audit", "--no-fund", tarball], consumer);

    // Exercise the installed public API, not a source or workspace import.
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
} finally {
  rmSync(consumer, { recursive: true, force: true });
}
