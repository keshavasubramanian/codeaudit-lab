"""
Tests for the CodeAudit Lab RSVP allocation challenge.

`flawed.allocate_event_spots` is the exact intentionally-buggy function shown
to students. It is expected to FAIL the negative-capacity and
out-of-order-duplicate correctness tests below (that's the point of the
exercise). `fixed.allocate_event_spots` is the corrected implementation and
must pass every test.
"""

import copy

import pytest
from fixed import allocate_event_spots as fixed_allocate
from flawed import allocate_event_spots as flawed_allocate


# ---------------------------------------------------------------------------
# Fixed implementation: must satisfy every requirement.
# ---------------------------------------------------------------------------


def test_fixed_normal_order():
    capacity = 2
    requests = [("stu_204", 30), ("stu_101", 10), ("stu_315", 20)]
    result = fixed_allocate(capacity, requests)
    assert result == {"confirmed": ["stu_101", "stu_315"], "waitlist": ["stu_204"]}


def test_fixed_negative_capacity():
    capacity = -1
    requests = [("stu_101", 10), ("stu_102", 20), ("stu_103", 30)]
    result = fixed_allocate(capacity, requests)
    assert result == {"confirmed": [], "waitlist": ["stu_101", "stu_102", "stu_103"]}


def test_fixed_out_of_order_duplicate():
    capacity = 1
    requests = [("stu_101", 50), ("stu_102", 20), ("stu_101", 10)]
    result = fixed_allocate(capacity, requests)
    assert result == {"confirmed": ["stu_101"], "waitlist": ["stu_102"]}


def test_fixed_zero_capacity():
    capacity = 0
    requests = [("stu_101", 10), ("stu_102", 20)]
    result = fixed_allocate(capacity, requests)
    assert result == {"confirmed": [], "waitlist": ["stu_101", "stu_102"]}


def test_fixed_empty_requests():
    result = fixed_allocate(5, [])
    assert result == {"confirmed": [], "waitlist": []}


def test_fixed_stable_timestamp_ties():
    capacity = 3
    requests = [("stu_a", 10), ("stu_b", 10), ("stu_c", 10), ("stu_d", 10)]
    result = fixed_allocate(capacity, requests)
    assert result == {"confirmed": ["stu_a", "stu_b", "stu_c"], "waitlist": ["stu_d"]}


def test_fixed_does_not_mutate_input():
    requests = [("stu_204", 30), ("stu_101", 10), ("stu_315", 20)]
    original = copy.deepcopy(requests)
    fixed_allocate(2, requests)
    assert requests == original


@pytest.mark.parametrize(
    "capacity,requests,expected",
    [
        (2, [("stu_204", 30), ("stu_101", 10), ("stu_315", 20)],
         {"confirmed": ["stu_101", "stu_315"], "waitlist": ["stu_204"]}),
        (-1, [("stu_101", 10), ("stu_102", 20), ("stu_103", 30)],
         {"confirmed": [], "waitlist": ["stu_101", "stu_102", "stu_103"]}),
        (1, [("stu_101", 50), ("stu_102", 20), ("stu_101", 10)],
         {"confirmed": ["stu_101"], "waitlist": ["stu_102"]}),
        (0, [("stu_101", 10), ("stu_102", 20)],
         {"confirmed": [], "waitlist": ["stu_101", "stu_102"]}),
        (5, [], {"confirmed": [], "waitlist": []}),
    ],
)
def test_fixed_matches_all_required_cases(capacity, requests, expected):
    assert fixed_allocate(capacity, requests) == expected


# ---------------------------------------------------------------------------
# Flawed implementation: demonstrates the two bugs students are meant to find.
# ---------------------------------------------------------------------------


def test_flawed_fails_negative_capacity():
    """Negative slicing bug: capacity=-1 should confirm nobody, but doesn't."""
    capacity = -1
    requests = [("stu_101", 10), ("stu_102", 20), ("stu_103", 30)]
    correct = {"confirmed": [], "waitlist": ["stu_101", "stu_102", "stu_103"]}
    result = flawed_allocate(capacity, requests)
    assert result != correct
    assert result["confirmed"] != []  # negative slice wrongly "confirms" someone


def test_flawed_fails_out_of_order_duplicate():
    """Dedup-before-sort bug: a later duplicate request wins over the earlier one."""
    capacity = 1
    requests = [("stu_101", 50), ("stu_102", 20), ("stu_101", 10)]
    correct = {"confirmed": ["stu_101"], "waitlist": ["stu_102"]}
    result = flawed_allocate(capacity, requests)
    assert result != correct
    # The flawed version keeps the FIRST-seen entry (timestamp 50), not the earliest.
    assert result["confirmed"] == ["stu_102"]


def test_flawed_passes_simple_normal_case():
    """The bugs are edge cases — the flawed version still works on simple input."""
    capacity = 2
    requests = [("stu_204", 30), ("stu_101", 10), ("stu_315", 20)]
    result = flawed_allocate(capacity, requests)
    assert result == {"confirmed": ["stu_101", "stu_315"], "waitlist": ["stu_204"]}
