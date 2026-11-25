"""Tests for the shared-bill challenge: the fix meets every requirement, the draft has three known defects."""

import copy

import pytest
from bill_fixed import split_bill as fixed_split
from bill_flawed import split_bill as flawed_split

NAMES = ["Ana", "Ben", "Cy"]


def test_fixed_even_split():
    assert fixed_split(60.00, 0, 0, NAMES) == {"Ana": 20.0, "Ben": 20.0, "Cy": 20.0}


def test_fixed_leftover_cents_go_to_first_names():
    assert fixed_split(100.00, 0, 0, NAMES) == {"Ana": 33.34, "Ben": 33.33, "Cy": 33.33}


def test_fixed_tip_is_on_subtotal_only():
    assert fixed_split(100.00, 10.00, 20, ["Ana", "Ben"]) == {"Ana": 65.0, "Ben": 65.0}


def test_fixed_no_names_gives_empty_dict():
    assert fixed_split(20.00, 2.00, 15, []) == {}


def test_fixed_does_not_lose_a_cent_to_float_error():
    assert fixed_split(19.99, 0, 0, ["Ana"]) == {"Ana": 19.99}


def test_fixed_does_not_mutate_names():
    names = list(NAMES)
    fixed_split(50.00, 4.00, 18, names)
    assert names == NAMES


@pytest.mark.parametrize("subtotal", [0.10, 19.99, 47.35, 103.07])
@pytest.mark.parametrize("people", [1, 2, 3, 7])
def test_fixed_shares_add_up_to_the_bill(subtotal, people):
    names = [f"p{i}" for i in range(people)]
    shares = fixed_split(subtotal, 1.13, 18, names)
    expected_cents = round((subtotal + 1.13 + subtotal * 18 / 100) * 100)
    assert round(sum(shares.values()) * 100) == expected_cents
    assert max(shares.values()) - min(shares.values()) <= 0.01 + 1e-9


def test_flawed_crashes_with_no_names():
    with pytest.raises(ZeroDivisionError):
        flawed_split(20.00, 2.00, 15, [])


def test_flawed_adds_tip_on_top_of_tax():
    assert flawed_split(100.00, 10.00, 20, ["Ana", "Ben"]) == {"Ana": 66.0, "Ben": 66.0}


def test_flawed_truncates_a_cent():
    assert flawed_split(19.99, 0, 0, ["Ana"]) == {"Ana": 19.98}


def test_flawed_does_not_mutate_names():
    names = copy.deepcopy(NAMES)
    flawed_split(50.00, 4.00, 18, names)
    assert names == NAMES
