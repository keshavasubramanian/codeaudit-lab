"""Tests for the late-penalised grade average challenge."""

import copy

import pytest
from grades_fixed import course_average as fixed_avg
from grades_flawed import course_average as flawed_avg


def work(*triples):
    return [{"name": f"hw{i}", "score": s, "days_late": d} for i, (s, d) in enumerate(triples, 1)]


def test_fixed_drops_the_lowest_on_time_score():
    assert fixed_avg(work((90, 0), (80, 0), (70, 0))) == 85.0


def test_fixed_without_drop_counts_everything():
    assert fixed_avg(work((90, 0), (80, 0), (70, 0)), drop_lowest=False) == 80.0


def test_fixed_late_penalty_uses_penalty_per_day():
    assert fixed_avg(work((80, 2), (100, 0)), drop_lowest=False, penalty_per_day=5) == 85.0


def test_fixed_penalised_score_never_goes_below_zero():
    assert fixed_avg(work((15, 3), (100, 0)), drop_lowest=False) == 50.0


def test_fixed_rounds_to_two_places():
    assert fixed_avg(work((90, 0), (85, 0), (88, 0)), drop_lowest=False) == 87.67


def test_fixed_drops_the_lowest_after_penalties():
    assert fixed_avg(work((70, 0), (80, 5), (90, 0))) == 80.0


@pytest.mark.parametrize("data", [[], work((90, 0))])
def test_fixed_nothing_left_gives_zero(data):
    assert fixed_avg(data) == 0.0


def test_fixed_does_not_mutate_input():
    data = work((80, 2), (100, 0), (60, 1))
    before = copy.deepcopy(data)
    fixed_avg(data)
    assert data == before


@pytest.mark.parametrize("data", [[], work((90, 0))])
def test_flawed_crashes_when_nothing_is_left(data):
    with pytest.raises(ZeroDivisionError):
        flawed_avg(data)


def test_flawed_drops_before_penalties():
    assert flawed_avg(work((70, 0), (80, 5), (90, 0))) == 60.0


def test_flawed_overwrites_the_callers_scores():
    data = work((80, 2), (100, 0), (60, 1))
    flawed_avg(data)
    assert data[0]["score"] == 60
