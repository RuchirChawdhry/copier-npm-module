"""Run the installed tools against an isolated generated project."""
import json
import subprocess
import sys
from pathlib import Path

ROOT = Path(sys.argv[1]).resolve()


def run(*args, expected=0, input_text=None):
    """Check tool exit status without echoing potentially sensitive scanner input."""
    result = subprocess.run(args, cwd=ROOT, input=input_text, text=True,
                            stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
    if result.returncode != expected:
        raise AssertionError(f"{args}: expected {expected}, got {result.returncode}")
    return result.stdout


def api_contract():
    """Compare the generated baseline and verify actual API drift is rejected."""
    run("npm", "run", "api:update")
    baseline = ROOT / "api/index.api.md"
    original = baseline.read_bytes()
    assert b"greet" in original
    run("npm", "run", "api:check")
    declaration = ROOT / "dist/index.d.ts"
    before = declaration.read_bytes()
    try:
        declaration.write_bytes(before + b"\n/** @public */\nexport declare function addedForContractTest(): void;\n")
        run("npm", "run", "api:check", expected=1)
        assert baseline.read_bytes() == original
    finally:
        declaration.write_bytes(before)
    run("npm", "run", "api:check")
    assert json.loads((ROOT / ".artifacts/api-model.api.json").read_text())


def documentation():
    """Require actual HTML and reflection JSON for the sample export."""
    run("npm", "run", "docs")
    assert (ROOT / ".artifacts/api-docs/index.html").is_file()
    data = json.loads((ROOT / ".artifacts/typedoc.json").read_text())
    assert any(item["name"] == "greet" for item in data["children"])


def secret_scan():
    """Exercise the real CLI using a deliberately synthetic npm-shaped token."""
    run("npm", "run", "secrets")
    fake = "npm_" + "A1b2C3" * 6
    output = run("npm", "exec", "--offline", "--", "secretlint", "--stdinFileName=fixture.txt",
                 expected=1, input_text=fake + "\n")
    assert fake not in output
    assert "npm" in output.lower()
    print("API-independent synthetic credential rejected and masked.")


if __name__ == "__main__":
    api_contract()
    documentation()
    secret_scan()
    print("API contract drift, documentation output and Secretlint verified.")
