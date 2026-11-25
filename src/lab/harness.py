"""
Browser test harness for the "Fix it & run the tests" panel.

Runs inside Pyodide (and in plain CPython for our own tests). It takes the
student's source code as a string, runs every check against their
`allocate_event_spots`, and returns a JSON string the UI can render.
No pytest: Pyodide doesn't ship it, and plain functions are easier to explain.
"""

import copy
import json
import time
import traceback


def _reference(capacity, requests):
    # Known-good version, used only as the speed baseline for the scaling check.
    ordered = sorted(requests, key=lambda item: item[1])
    seen, ids = set(), []
    for student_id, _ in ordered:
        if student_id not in seen:
            seen.add(student_id)
            ids.append(student_id)
    cap = max(0, capacity)
    return {"confirmed": ids[:cap], "waitlist": ids[cap:]}


# (id, issue it relates to or None, description, capacity, requests, expected)
CASES = [
    ("normal", None, "Earliest timestamps get the seats",
     2, [("stu_204", 30), ("stu_101", 10), ("stu_315", 20)],
     {"confirmed": ["stu_101", "stu_315"], "waitlist": ["stu_204"]}),
    ("negative", "issue1", "Capacity −1 confirms nobody",
     -1, [("stu_101", 10), ("stu_102", 20), ("stu_103", 30)],
     {"confirmed": [], "waitlist": ["stu_101", "stu_102", "stu_103"]}),
    ("duplicate", "issue2", "A student's earliest request wins, even if it arrives later in the list",
     1, [("stu_101", 50), ("stu_102", 20), ("stu_101", 10)],
     {"confirmed": ["stu_101"], "waitlist": ["stu_102"]}),
    ("zero", None, "Capacity 0 confirms nobody",
     0, [("stu_101", 10), ("stu_102", 20)],
     {"confirmed": [], "waitlist": ["stu_101", "stu_102"]}),
    ("empty", None, "No requests gives two empty lists",
     5, [], {"confirmed": [], "waitlist": []}),
    ("ties", None, "Equal timestamps keep their original order",
     3, [("stu_a", 10), ("stu_b", 10), ("stu_c", 10), ("stu_d", 10)],
     {"confirmed": ["stu_a", "stu_b", "stu_c"], "waitlist": ["stu_d"]}),
]

SCALE_N = 6000


def _result(check_id, issue, label, passed, detail=""):
    return {"id": check_id, "issue": issue, "label": label, "passed": passed, "detail": detail}


def _short_error(exc):
    return f"{type(exc).__name__}: {exc}"


def run_checks(source):
    """Return a JSON string: {"ok": bool, "error": str|None, "checks": [...]}."""
    namespace = {}
    try:
        exec(compile(source, "your_code.py", "exec"), namespace)
    except SyntaxError as exc:
        return json.dumps({"ok": False, "error": f"SyntaxError on line {exc.lineno}: {exc.msg}", "checks": []})
    except Exception as exc:
        return json.dumps({"ok": False, "error": _short_error(exc), "checks": []})

    fn = namespace.get("allocate_event_spots")
    if not callable(fn):
        return json.dumps({"ok": False, "error": "Couldn't find a function named allocate_event_spots.", "checks": []})

    checks = []
    for check_id, issue, label, capacity, requests, expected in CASES:
        try:
            got = fn(capacity, copy.deepcopy(requests))
            if got == expected:
                checks.append(_result(check_id, issue, label, True))
            else:
                checks.append(_result(check_id, issue, label, False, f"Expected {expected!r}, got {got!r}"))
        except Exception as exc:
            checks.append(_result(check_id, issue, label, False, _short_error(exc)))

    # Mutation check: the caller's list must come back unchanged.
    label = "Doesn't change the caller's request list"
    requests = [("stu_204", 30), ("stu_101", 10), ("stu_315", 20)]
    original = copy.deepcopy(requests)
    try:
        fn(2, requests)
        same = requests == original
        checks.append(_result("no-mutation", None, label, same, "" if same else f"List became {requests!r}"))
    except Exception as exc:
        checks.append(_result("no-mutation", None, label, False, _short_error(exc)))

    # Scaling check: compare against the reference on the same machine, so a slow
    # laptop doesn't fail a correct answer. Quadratic code is ~100x slower here.
    label = f"Handles {SCALE_N:,} unique students quickly"
    big = [(f"stu_{i}", i) for i in range(SCALE_N)]
    try:
        start = time.perf_counter()
        _reference(10, big)
        ref_s = time.perf_counter() - start
        their_copy = copy.deepcopy(big)  # copied before the stopwatch starts
        start = time.perf_counter()
        fn(10, their_copy)
        yours_s = time.perf_counter() - start
        fast = yours_s < max(0.05, ref_s * 15)
        detail = f"Yours: {yours_s * 1000:.0f} ms vs reference {ref_s * 1000:.1f} ms"
        checks.append(_result("scale", "issue3", label, fast, detail))
    except Exception as exc:
        checks.append(_result("scale", "issue3", label, False, _short_error(exc)))

    return json.dumps({"ok": True, "error": None, "checks": checks})
