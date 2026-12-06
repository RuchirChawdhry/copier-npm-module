import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const pkg = JSON.parse(readFileSync("package.json", "utf8"));
const registry = "https://registry.npmjs.org/";
const dir = ".artifacts/release";
const [command, arg] = process.argv.slice(2);

// Invoke the authenticated maintainer's native npm CLI interactively.
function npm(args) {
  execFileSync(process.execPath, [process.env.npm_execpath, ...args, "--registry", registry], { stdio: "inherit" });
}

// Require a compatible CLI before any staging or trust action.
function requireNpm() {
  const version = execFileSync(process.execPath, [process.env.npm_execpath, "--version"], { encoding: "utf8" });
  const [major, minor] = version.trim().split(".").map(Number);
  if (major < 11 || (major === 11 && minor < 15)) throw new Error("Install npm >=11.15.0 to use staged publishing.");
}

// Derive the configured GitHub owner/repo from the generated manifest.
function repository() {
  const url = new URL(pkg.repository.url.replace(/^git\+/, ""));
  if (url.hostname !== "github.com") throw new Error("Expected a GitHub repository URL");
  return url.pathname.slice(1).replace(/\.git$/, "");
}

// Check that a candidate really matches the package and recorded digest.
function candidate() {
  const receipt = JSON.parse(readFileSync(join(dir, "candidate.json"), "utf8"));
  const actual = "sha512-" + createHash("sha512").update(readFileSync(join(dir, "package.tgz"))).digest("base64");
  if (receipt.name !== pkg.name || receipt.version !== pkg.version || receipt.repository !== pkg.repository.url || receipt.integrity !== actual) {
    throw new Error("Candidate identity or integrity mismatch. Run task release:prepare again.");
  }
  return receipt;
}

// Use a non-latest tag for prereleases; stable releases default to latest.
function distTag() {
  return pkg.version.includes("-") ? "next" : "latest";
}

// Report local evidence without claiming the package is released or currently validated.
function status() {
  const exists = existsSync(join(dir, "candidate.json")) && existsSync(join(dir, "package.tgz"));
  console.log(JSON.stringify({ package: pkg.name, version: pkg.version, repository: repository(),
    candidate: exists ? candidate() : null, next: exists ? "Review candidate; request authorization" : "task release:prepare" }, null, 2));
}

// Stage the exact prepared distribution from an authenticated maintainer session.
function onboard() {
  requireNpm();
  const receipt = candidate();
  const head = execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim();
  if (receipt.dirty || receipt.commit !== head) throw new Error("Use a clean, committed candidate and check out its exact commit before staging.");
  npm(["stage", "publish", join(dir, "package.tgz"), "--access", "public", "--tag", distTag(), "--ignore-scripts"]);
}

// Create stage-only trust; native npm handles authentication and 2FA.
function trust() {
  requireNpm();
  npm(["trust", "github", pkg.name, "--repo", repository(), "--file", "release.yml", "--allow-stage-publish"]);
}

// Dispatch an explicitly authorized staging workflow using the existing GitHub CLI session.
function dispatch() {
  execFileSync("gh", ["workflow", "run", "release.yml", "--repo", repository(), "--ref", "main",
    "-f", "stage=true", "-f", "version=" + pkg.version], { stdio: "inherit" });
}

// Require an explicit stage ID before invoking a maintainer approval or rejection.
function decide(action) {
  requireNpm();
  if (!arg || arg.startsWith("-")) throw new Error("Provide the exact stage ID");
  npm(["stage", action, arg]);
}

// Verify an already published candidate against the local artifact receipt.
function verify() {
  candidate();
  execFileSync(process.execPath, [process.env.npm_execpath, "run", "release:verify-package", "--", join(dir, "candidate.json")], { stdio: "inherit" });
}

const commands = {
  status, onboard, trust, dispatch, verify,
  list: () => { requireNpm(); npm(["stage", "list", pkg.name]); },
  approve: () => decide("approve"),
  reject: () => decide("reject"),
};
if (!Object.hasOwn(commands, command)) throw new Error("Unknown release command");
commands[command]();
