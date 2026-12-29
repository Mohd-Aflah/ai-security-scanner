"""Checked against values worked out by hand or with SciPy."""

import pytest

from scanner.stats import chance_of_luck, holm, likely_range


def test_wilson_range():
    assert likely_range(0.5, 20) == pytest.approx((0.2993, 0.7007), abs=1e-4)
    assert likely_range(0, 20) == pytest.approx((0, 0.1611), abs=1e-4)
    assert likely_range(0, 0) == (0, 1)


def test_paired_test():
    assert chance_of_luck([1] * 5, [0] * 5) == 2 / 32
    assert chance_of_luck([3, 0, 2], [3, 0, 2]) == 1
    # Gaps of 3, 1 and -1: totals of at least 3 either way are 3+1-1, 3-1+1 and 3+1+1, and their mirrors.
    assert chance_of_luck([3, 1, 0], [0, 0, 1]) == 6 / 8


def test_paired_test_needs_the_same_wordings():
    with pytest.raises(ValueError):
        chance_of_luck([1, 2], [1])


def test_holm_keeps_order_and_stops_at_one():
    assert holm([0.01, 0.04, 0.03]) == pytest.approx([0.03, 0.06, 0.06])
    assert holm([0.6, 0.9]) == [1, 1]
