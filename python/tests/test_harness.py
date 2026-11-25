"""The browser harness must fail each flawed draft once per issue and pass each fix."""

import json
import pathlib
import sys

import pytest

ROOT = pathlib.Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "src" / "lab"))
from harness import CHALLENGE_CHECKS, run_checks  # noqa: E402

PY = ROOT / "python"

# challenge id -> (flawed file, fixed file, function name)
FILES = {
    "rsvp": ("flawed.py", "fixed.py", "allocate_event_spots"),
    "bill": ("bill_flawed.py", "bill_fixed.py", "split_bill"),
    "grades": ("grades_flawed.py", "grades_fixed.py", "course_average"),
}


def _run(challenge_id, name):
    return json.loads(run_checks(challenge_id, (PY / name).read_text()))


def test_every_challenge_has_files_and_checks():
    assert set(FILES) == set(CHALLENGE_CHECKS)


@pytest.mark.parametrize("challenge_id", FILES)
def test_flawed_fails_exactly_one_check_per_issue(challenge_id):
    result = _run(challenge_id, FILES[challenge_id][0])
    assert result["ok"]
    failed = sorted(c["issue"] for c in result["checks"] if not c["passed"])
    assert failed == ["issue1", "issue2", "issue3"]


@pytest.mark.parametrize("challenge_id", FILES)
def test_fixed_passes_everything(challenge_id):
    result = _run(challenge_id, FILES[challenge_id][1])
    assert result["ok"] and all(c["passed"] for c in result["checks"])


@pytest.mark.parametrize("challenge_id", FILES)
def test_every_challenge_runs_eight_checks(challenge_id):
    assert len(_run(challenge_id, FILES[challenge_id][1])["checks"]) == 8


@pytest.mark.parametrize("challenge_id", FILES)
def test_syntax_error_is_reported_not_raised(challenge_id):
    result = json.loads(run_checks(challenge_id, f"def {FILES[challenge_id][2]}(:"))
    assert not result["ok"] and "SyntaxError" in result["error"]


@pytest.mark.parametrize("challenge_id", FILES)
def test_missing_function_is_reported(challenge_id):
    result = json.loads(run_checks(challenge_id, "x = 1"))
    assert not result["ok"] and FILES[challenge_id][2] in result["error"]


def test_unknown_challenge_is_reported():
    result = json.loads(run_checks("nope", "x = 1"))
    assert not result["ok"] and "Unknown challenge" in result["error"]
