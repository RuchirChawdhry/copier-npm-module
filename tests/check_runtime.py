"""Run against an initialized generated repository, never the template itself."""
import json
import subprocess
import sys
from pathlib import Path

ROOT = Path(sys.argv[1]).resolve()


def run(*args, expected=0):
    """Check the actual command's exit status, including intentional failures."""
    completed = subprocess.run(args, cwd=ROOT, check=False)
    if expected == 0:
        assert completed.returncode == 0, (args, completed.returncode)
    else:
        assert completed.returncode != 0, (args, completed.returncode)


def result(name):
    """Read a native Vitest JSON report and return the selected files."""
    report = json.loads((ROOT / ".artifacts" / f"{name}.json").read_text())
    return {Path(test["name"]).name for test in report["testResults"]}


def main():
    """Prove frozen installs and native test selection with controlled changes."""
    locks = [ROOT / "package-lock.json"]
    if (ROOT / ".dev-mcp").exists():
        locks.append(ROOT / ".dev-mcp/package-lock.json")
    if "--frozen-install-verified" not in sys.argv[2:]:
        before = {path: path.read_bytes() for path in locks}
        run("task", "init")
        assert all(path.read_bytes() == value for path, value in before.items())
    assert all(path.is_file() for path in locks)
    run("task", "doctor")
    run("task", "status")
    for kind in ["doctor", "status"]:
        assert json.loads((ROOT / ".artifacts" / f"{kind}.json").read_text())["ok"]
    run("task", "deps:check")
    probe = ROOT / "tests/selection-probe.test.ts"
    good = 'import { expect, it } from "vitest";\nit("probe", () => expect(1).toBe(1));\n'
    probe.write_text(good)
    run("git", "add", ".")
    run("git", "commit", "-m", "test: establish selection baseline")
    good = probe.read_text()
    run("task", "test")
    probe.write_text(good.replace("toBe(1)", "toBe(2)"))
    run("task", "test", expected=1)
    probe.write_text(good)
    run("task", "test:failed")
    assert result("test-failed") == {"selection-probe.test.ts"}
    source = ROOT / "src/index.ts"
    original = source.read_text()
    source.write_text(original + "\n// Exercise the changed-file selector.\n")
    run("task", "test:changed")
    assert result("test-changed") == {"index.test.ts"}
    run("task", "test:related", "--", "src/index.ts")
    assert result("test-related") == {"index.test.ts"}
    run("task", "test:select", "--", "selection-probe")
    assert result("test-select") == {"selection-probe.test.ts"}
    source.write_text(original)
    probe.unlink()


if __name__ == "__main__":
    main()
