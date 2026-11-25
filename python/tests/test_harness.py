"""The browser harness must fail the flawed code once per issue and pass the fix."""

import json
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "src" / "lab"))
from harness import run_checks  # noqa: E402

PY = ROOT / "python"


def _run(name):
    return json.loads(run_checks((PY / name).read_text()))


def test_flawed_fails_exactly_one_check_per_issue():
    result = _run("flawed.py")
    failed = sorted(c["issue"] for c in result["checks"] if not c["passed"])
    assert failed == ["issue1", "issue2", "issue3"]


def test_fixed_passes_everything():
    result = _run("fixed.py")
    assert result["ok"] and all(c["passed"] for c in result["checks"])


def test_syntax_error_is_reported_not_raised():
    result = json.loads(run_checks("def allocate_event_spots(:"))
    assert not result["ok"] and "SyntaxError" in result["error"]


def test_missing_function_is_reported():
    result = json.loads(run_checks("x = 1"))
    assert not result["ok"] and "allocate_event_spots" in result["error"]
