import json
import subprocess
from pathlib import Path

import pytest
from copier import run_copy, run_update

ROOT = Path(__file__).resolve().parents[1]
BASE = "a24f97875ca6ea79c1f44addc13625631134e380"


def git(cwd, *args):
    """Run Git against an isolated test repository."""
    return subprocess.check_output(["git", "-C", str(cwd), *args], text=True).strip()


@pytest.mark.parametrize("retain_mcp", [True, False])
def test_update_preserves_user_code_and_supports_mcp_removal(tmp_path, monkeypatch, retain_mcp):
    """Exercise a real versioned Copier update from the previous merged template."""
    monkeypatch.setenv("GIT_AUTHOR_NAME", "Copier Test")
    monkeypatch.setenv("GIT_AUTHOR_EMAIL", "copier@example.invalid")
    monkeypatch.setenv("GIT_COMMITTER_NAME", "Copier Test")
    monkeypatch.setenv("GIT_COMMITTER_EMAIL", "copier@example.invalid")
    source = tmp_path / "source"
    target = tmp_path / "generated"
    git(ROOT, "clone", "--no-hardlinks", str(ROOT), str(source))
    git(source, "tag", "-f", "v900.1.0", BASE)
    git(source, "tag", "-f", "v900.2.0", git(ROOT, "rev-parse", "HEAD"))
    run_copy(str(source), target, defaults=True, vcs_ref="v900.1.0",
             data={"package_name": "@example/update-test", "local_dev_mcp": True})
    git(target, "init", "-b", "main")
    git(target, "add", ".")
    git(target, "commit", "-m", "Initial scaffold")
    custom = 'export const custom = "user-owned";\n'
    (target / "src/index.ts").write_text(custom)
    (target / "src/custom.ts").write_text(custom)
    lock = {"name": "@example/update-test", "lockfileVersion": 3, "packages": {}}
    (target / "package-lock.json").write_text(json.dumps(lock))
    git(target, "add", ".")
    git(target, "commit", "-m", "Custom user implementation")
    run_update(target, defaults=True, overwrite=True, vcs_ref="v900.2.0",
               data={"local_dev_mcp": retain_mcp})
    assert (target / "src/index.ts").read_text() == custom
    assert (target / "src/custom.ts").read_text() == custom
    assert json.loads((target / "package-lock.json").read_text()) == lock
    assert (target / ".dev-mcp").exists() == retain_mcp
    assert (target / ".mcp.json").exists() == retain_mcp
    assert ("task: mcp:init" in (target / "Taskfile.yml").read_text()) == retain_mcp
    assert not list(target.rglob("*.rej"))
    assert "<<<<<<<" not in (target / "Taskfile.yml").read_text()
    assert json.loads((target / "package.json").read_text())["name"] == "@example/update-test"
    assert (target / "scripts/project-status.mjs").is_file()
