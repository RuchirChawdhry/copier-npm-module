import json
from pathlib import Path

import pytest
from copier import run_copy

ROOT = Path(__file__).resolve().parents[1]


@pytest.mark.parametrize("local_dev_mcp", [True, False])
@pytest.mark.parametrize("name", ["my-library", "@example/my-library"])
def test_render(tmp_path, local_dev_mcp, name):
    """Ensure package metadata and optional MCP stay independent."""
    dst = tmp_path / "generated"
    run_copy(
        str(ROOT),
        dst,
        vcs_ref="HEAD",
        defaults=True,
        data={"package_name": name, "local_dev_mcp": local_dev_mcp},
    )
    package = json.loads((dst / "package.json").read_text())
    assert package["name"] == name
    assert "dependencies" not in package
    assert package["files"] == ["dist", "README.md", "LICENSE"]
    assert (dst / ".copier-answers.yml").is_file()
    assert (dst / ".dev-mcp").exists() == local_dev_mcp
    assert (dst / ".mcp.json").exists() == local_dev_mcp
    tasks = (dst / "Taskfile.yml").read_text()
    assert ("task: mcp:init" in tasks) == local_dev_mcp
    assert not (dst / "server.mjs").exists()
