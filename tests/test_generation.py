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
    assert package["files"] == ["dist", "README.md", "LICENSE", "CHANGELOG.md"]
    assert (dst / ".copier-answers.yml").is_file()
    assert (dst / ".dev-mcp").exists() == local_dev_mcp
    assert (dst / ".mcp.json").exists() == local_dev_mcp
    tasks = (dst / "Taskfile.yml").read_text()
    assert ("task: mcp:init" in tasks) == local_dev_mcp
    assert not (dst / "server.mjs").exists()

    for dependency in ["@changesets/cli", "lint-staged", "tinybench", "fast-check", "tsd", "pkg-size", "@microsoft/api-extractor", "typedoc", "secretlint"]:
        assert dependency in package["devDependencies"]
    for filename in [".changeset/config.json", ".lintstagedrc.json", ".githooks/pre-commit", "test-d/index.test-d.ts", "benchmarks/greet.bench.ts", "api-extractor.json", "typedoc.json", ".secretlintrc.json", "api/README.md"]:
        assert (dst / filename).is_file()

    assert not (dst / "renovate.json").exists()

    if local_dev_mcp:
        mcp = json.loads((dst / ".dev-mcp/package.json").read_text())
        assert mcp["dependencies"]["@modelcontextprotocol/server"] == "2.4.0"
        assert mcp["devDependencies"]["@modelcontextprotocol/client"] == "2.4.0"
        assert "@modelcontextprotocol/sdk" not in mcp["dependencies"]
        assert "@modelcontextprotocol/server" not in package["devDependencies"]
        for dependency in ["@ast-grep/napi", "@ast-grep/cli", "@phenomnomnominal/tsquery", "oxc-parser", "ts-morph"]:
            assert dependency in mcp["dependencies"]
            assert dependency not in package["devDependencies"]
        assert (dst / ".dev-mcp/syntax.mjs").is_file()
        assert (dst / ".dev-mcp/semantic.mjs").is_file()

def test_variants_share_root_dependency_contract(tmp_path):
    """The MCP-free smoke test can reuse the exact root lockfile safely."""
    manifests = []
    for enabled in (True, False):
        dst = tmp_path / str(enabled)
        run_copy(str(ROOT), dst, vcs_ref="HEAD", defaults=True,
                 data={"package_name": "@example/template-smoke", "local_dev_mcp": enabled})
        manifests.append(json.loads((dst / "package.json").read_text()))
    for key in ("name", "version", "devDependencies", "engines", "exports", "files"):
        assert manifests[0][key] == manifests[1][key]

def test_index_tooling_is_optional(tmp_path):
    """Index implementation follows the standalone MCP component."""
    for enabled in (True, False):
        dst = tmp_path / str(enabled)
        run_copy(str(ROOT), dst, vcs_ref="HEAD", defaults=True,
                 data={"local_dev_mcp": enabled})
        assert (dst / ".dev-mcp/index.mjs").exists() == enabled
        assert ("task: mcp:index" in (dst / "Taskfile.yml").read_text()) == enabled
        assert not (dst / "INDEX.md").exists()

def test_release_workflows_are_generated_and_isolated(tmp_path):
    """Validate the actual rendered workflow contracts without dispatching a publish."""
    import yaml
    dst = tmp_path / "release-project"
    run_copy(str(ROOT), dst, vcs_ref="HEAD", defaults=True,
             data={"package_name": "@example/release-test", "local_dev_mcp": False})
    workflows = dst / ".github/workflows"
    stage = yaml.safe_load((workflows / "release.yml").read_text())
    verify = yaml.safe_load((workflows / "release-verify.yml").read_text())
    ci = yaml.safe_load((workflows / "ci.yml").read_text())
    triggers = stage.get("on", stage.get(True))
    assert set(triggers) == {"workflow_dispatch"}
    assert triggers["workflow_dispatch"]["inputs"]["stage"]["default"] is False
    assert stage["permissions"] == {"contents": "read"}
    assert stage["jobs"]["stage"]["permissions"]["id-token"] == "write"
    assert "id-token" not in str(stage["jobs"]["prepare"])
    assert "npm stage publish" in (workflows / "release.yml").read_text()
    assert "npm publish " not in (workflows / "release.yml").read_text()
    assert "id-token" not in str(ci)
    assert "id-token" not in str(verify)
    assert (dst / "docs/PUBLISHING.md").is_file()
