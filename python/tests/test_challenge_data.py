"""The code shown in the app (src/data/challenges/*.ts) must match the Python reference files."""

import ast
import pathlib
import re

import pytest

ROOT = pathlib.Path(__file__).resolve().parents[2]
PY = ROOT / "python"
FILES = {
    "rsvp": ("flawed.py", "fixed.py"),
    "bill": ("bill_flawed.py", "bill_fixed.py"),
    "grades": ("grades_flawed.py", "grades_fixed.py"),
}


def _ts(challenge_id):
    return (ROOT / "src" / "data" / "challenges" / f"{challenge_id}.ts").read_text()


def _code_lines(source):
    block = source[source.index("codeLines: [") : source.index("requirements:")]
    return [ast.literal_eval(ln.strip().rstrip(",")) for ln in block.splitlines()[1:] if ln.strip().startswith(("'", '"'))]


@pytest.mark.parametrize("challenge_id", FILES)
def test_code_lines_match_flawed_file(challenge_id):
    assert _code_lines(_ts(challenge_id)) == (PY / FILES[challenge_id][0]).read_text().rstrip("\n").split("\n")


@pytest.mark.parametrize("challenge_id", FILES)
def test_corrected_code_matches_fixed_file(challenge_id):
    match = re.search(r"correctedCode: `(.*?)`", _ts(challenge_id), re.S)
    assert match.group(1) == (PY / FILES[challenge_id][1]).read_text().rstrip("\n")


@pytest.mark.parametrize("challenge_id", FILES)
def test_answer_key_lines_exist_and_are_not_blank(challenge_id):
    source = _ts(challenge_id)
    code = _code_lines(source)
    groups = re.findall(r"\blines: \[([\d, ]+)\]", source)
    assert len(groups) == 3
    for group in groups:
        for n in (int(x) for x in group.split(",")):
            assert 1 <= n <= len(code) and code[n - 1].strip()
