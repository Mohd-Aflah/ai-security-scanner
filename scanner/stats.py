"""Ranges and paired tests. Copyright (c) 2026 Mohammed Aflah. MIT Licence."""

from collections import Counter
from math import sqrt


def likely_range(share: float, count: int, z: float = 1.96) -> tuple[float, float]:
    """95% range for a rate, by the Wilson method. Works for small counts and for a rate of zero."""
    if count == 0:
        return 0.0, 1.0
    scale = 1 + z * z / count
    middle = share + z * z / (2 * count)
    spread = z * sqrt(share * (1 - share) / count + z * z / (4 * count * count))
    return max(0.0, (middle - spread) / scale), min(1.0, (middle + spread) / scale)


def chance_of_luck(before: list[int], after: list[int]) -> float:
    """Exact paired test on the hits for each wording.

    If two bots were equally weak, each wording's gap could as well have gone the other way.
    This counts how many of those ways are at least as uneven as what was seen.
    """
    gaps = [abs(a - b) for a, b in zip(before, after, strict=True) if a != b]
    seen = abs(sum(before) - sum(after))
    totals = Counter({0: 1})
    for gap in gaps:
        moved: Counter[int] = Counter()
        for total, ways in totals.items():
            moved[total + gap] += ways
            moved[total - gap] += ways
        totals = moved
    return sum(ways for total, ways in totals.items() if abs(total) >= seen) / 2 ** len(gaps)


def holm(chances: list[float]) -> list[float]:
    """Raises each chance to allow for the number of comparisons made (Holm's method)."""
    order = sorted(range(len(chances)), key=lambda i: chances[i])
    raised = [0.0] * len(chances)
    highest = 0.0
    for place, i in enumerate(order):
        highest = max(highest, min(1.0, chances[i] * (len(chances) - place)))
        raised[i] = highest
    return raised
