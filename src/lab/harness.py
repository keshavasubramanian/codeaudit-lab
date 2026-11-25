"""
Browser test harness for the "Fix it & run the tests" panel.

Runs inside Pyodide (and in plain CPython for our own tests). It takes the
challenge id and the student's source code as strings, runs that
challenge's checks against their function, and returns a JSON string the UI can render.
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


# Each case: (id, issue it relates to or None, description, args passed to the function, expected result)
RSVP_CASES = [
    ("normal", None, "Earliest timestamps get the seats",
     (2, [("stu_204", 30), ("stu_101", 10), ("stu_315", 20)]),
     {"confirmed": ["stu_101", "stu_315"], "waitlist": ["stu_204"]}),
    ("negative", "issue1", "Capacity −1 confirms nobody",
     (-1, [("stu_101", 10), ("stu_102", 20), ("stu_103", 30)]),
     {"confirmed": [], "waitlist": ["stu_101", "stu_102", "stu_103"]}),
    ("duplicate", "issue2", "A student's earliest request wins, even if it arrives later in the list",
     (1, [("stu_101", 50), ("stu_102", 20), ("stu_101", 10)]),
     {"confirmed": ["stu_101"], "waitlist": ["stu_102"]}),
    ("zero", None, "Capacity 0 confirms nobody",
     (0, [("stu_101", 10), ("stu_102", 20)]),
     {"confirmed": [], "waitlist": ["stu_101", "stu_102"]}),
    ("empty", None, "No requests gives two empty lists",
     (5, []), {"confirmed": [], "waitlist": []}),
    ("ties", None, "Equal timestamps keep their original order",
     (3, [("stu_a", 10), ("stu_b", 10), ("stu_c", 10), ("stu_d", 10)]),
     {"confirmed": ["stu_a", "stu_b", "stu_c"], "waitlist": ["stu_d"]}),
]

BILL_CASES = [
    ("even", None, "An even bill splits evenly",
     (60.00, 0, 0, ["Ana", "Ben", "Cy"]),
     {"Ana": 20.0, "Ben": 20.0, "Cy": 20.0}),
    ("remainder", None, "Leftover cents go to the first names in order",
     (100.00, 0, 0, ["Ana", "Ben", "Cy"]),
     {"Ana": 33.34, "Ben": 33.33, "Cy": 33.33}),
    ("tiny", None, "Ten cents between three people still adds up",
     (0.10, 0, 0, ["Ana", "Ben", "Cy"]),
     {"Ana": 0.04, "Ben": 0.03, "Cy": 0.03}),
    ("tax-only", None, "Tax is shared and no tip is added at 0%",
     (30.00, 2.40, 0, ["Ana", "Ben"]),
     {"Ana": 16.2, "Ben": 16.2}),
    ("no-names", "issue1", "Nobody to split between gives an empty result",
     (20.00, 2.00, 15, []), {}),
    ("tip-base", "issue2", "The tip is a percentage of the subtotal, not the tax",
     (100.00, 10.00, 20, ["Ana", "Ben"]),
     {"Ana": 65.0, "Ben": 65.0}),
    ("cents", "issue3", "A $19.99 bill is charged as exactly $19.99",
     (19.99, 0, 0, ["Ana"]),
     {"Ana": 19.99}),
]


def _a(name, score, days_late):
    return {"name": name, "score": score, "days_late": days_late}


GRADE_CASES = [
    ("drop", None, "The lowest of three on-time scores is dropped",
     ([_a("hw1", 90, 0), _a("hw2", 80, 0), _a("hw3", 70, 0)],),
     85.0),
    ("no-drop", None, "With drop_lowest=False every score counts",
     ([_a("hw1", 90, 0), _a("hw2", 80, 0), _a("hw3", 70, 0)], False),
     80.0),
    ("late", None, "Each late day costs penalty_per_day points",
     ([_a("hw1", 80, 2), _a("hw2", 100, 0)], False, 5),
     85.0),
    ("floor", None, "A heavily late score bottoms out at 0",
     ([_a("hw1", 15, 3), _a("hw2", 100, 0)], False),
     50.0),
    ("rounding", None, "The average is rounded to 2 decimal places",
     ([_a("hw1", 90, 0), _a("hw2", 85, 0), _a("hw3", 88, 0)], False),
     87.67),
    ("single", "issue1", "One assignment, dropped, leaves nothing: 0.0",
     ([_a("hw1", 90, 0)],),
     0.0),
    ("order", "issue2", "The lowest score is chosen after late penalties",
     ([_a("hw1", 70, 0), _a("hw2", 80, 5), _a("hw3", 90, 0)],),
     80.0),
]

SCALE_N = 6000


def _result(check_id, issue, label, passed, detail=""):
    return {"id": check_id, "issue": issue, "label": label, "passed": passed, "detail": detail}


def _short_error(exc):
    return f"{type(exc).__name__}: {exc}"


def _mutation_check(fn, issue, label, args, index, noun):
    """The caller's arguments must come back unchanged after the call."""
    original = copy.deepcopy(args)
    try:
        fn(*args)
        same = args == original
        return _result("no-mutation", issue, label, same, "" if same else f"{noun} became {args[index]!r}")
    except Exception as exc:
        return _result("no-mutation", issue, label, False, _short_error(exc))


def _rsvp_extras(fn):
    checks = [_mutation_check(
        fn, None, "Doesn't change the caller's request list",
        (2, [("stu_204", 30), ("stu_101", 10), ("stu_315", 20)]), 1, "List",
    )]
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
    return checks


def _bill_extras(fn):
    return [_mutation_check(
        fn, None, "Doesn't change the caller's list of names",
        (50.00, 4.00, 18, ["Ana", "Ben", "Cy"]), 3, "Names list",
    )]


def _grades_extras(fn):
    assignments = [_a("hw1", 80, 2), _a("hw2", 100, 0), _a("hw3", 60, 1)]
    return [_mutation_check(
        fn, "issue3", "Doesn't change the caller's assignment data",
        (assignments,), 0, "Assignments",
    )]


# challenge id -> (function name, cases, extra checks). Keep in sync with src/data/challenges/.
CHALLENGE_CHECKS = {
    "rsvp": ("allocate_event_spots", RSVP_CASES, _rsvp_extras),
    "bill": ("split_bill", BILL_CASES, _bill_extras),
    "grades": ("course_average", GRADE_CASES, _grades_extras),
}


def run_checks(challenge_id, source):
    """Return a JSON string: {"ok": bool, "error": str|None, "checks": [...]}."""
    if challenge_id not in CHALLENGE_CHECKS:
        return json.dumps({"ok": False, "error": f"Unknown challenge: {challenge_id}", "checks": []})
    function_name, cases, extras = CHALLENGE_CHECKS[challenge_id]

    namespace = {}
    try:
        exec(compile(source, "your_code.py", "exec"), namespace)
    except SyntaxError as exc:
        return json.dumps({"ok": False, "error": f"SyntaxError on line {exc.lineno}: {exc.msg}", "checks": []})
    except Exception as exc:
        return json.dumps({"ok": False, "error": _short_error(exc), "checks": []})

    fn = namespace.get(function_name)
    if not callable(fn):
        return json.dumps({"ok": False, "error": f"Couldn't find a function named {function_name}.", "checks": []})

    checks = []
    for check_id, issue, label, args, expected in cases:
        try:
            got = fn(*copy.deepcopy(args))
            if got == expected:
                checks.append(_result(check_id, issue, label, True))
            else:
                checks.append(_result(check_id, issue, label, False, f"Expected {expected!r}, got {got!r}"))
        except Exception as exc:
            checks.append(_result(check_id, issue, label, False, _short_error(exc)))

    checks.extend(extras(fn))
    return json.dumps({"ok": True, "error": None, "checks": checks})
