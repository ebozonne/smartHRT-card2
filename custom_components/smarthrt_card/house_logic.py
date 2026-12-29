"""Rules of the house mode and its return date (pure functions, no Home Assistant import).

week: mode of each weekday (0 = Monday), None = no usual mode that day.
The return date is the first day that follows the typical week again.
"""

from __future__ import annotations

from collections import Counter
from datetime import date, timedelta

Week = list[str | None]

# Return date proposed for a mode outside the typical week (e.g. away)
AWAY_DAYS = 7


# Evening: stop hours postponed to EVENING_STOP, back to normal at EVENING_END_HOUR
EVENING_STOP = "23:59:00"
EVENING_END_HOUR = 5


def can_postpone(now: str, target: str | None, stop: str | None) -> bool:
    """Stop hour still to come today and ending the day (not a stop after midnight nor in the
    morning, which 23:59 would not postpone). Hours are "HH:MM:SS"."""
    return target is not None and stop is not None and target < stop and now < stop < EVENING_STOP


def missed_stop(now: str, stop: str) -> bool:
    """Evening ended by hand after the normal stop hour: this stop has to be applied now."""
    return stop <= now < EVENING_STOP


def next_change(week: Week, today: date, mode: str | None) -> date | None:
    """First day whose usual mode differs from today's (in a week at most)."""
    if not any(week):
        return None
    current = week[today.weekday()] or mode
    for n in range(1, 7):
        usual = week[(today.weekday() + n) % 7]
        if usual and usual != current:
            return today + timedelta(days=n)
    return today + timedelta(days=7)


def chosen(week: Week, today: date, old: str | None, new: str, back: date | None) -> date | None:
    """Return date after a mode chosen by hand.

    Usual mode of the day: next change of the typical week. Other mode: tomorrow, or
    AWAY_DAYS for a mode outside the typical week. Between two modes that are not the main
    one (e.g. home <-> away), the date is kept: only the reason to be off changes.
    """
    if not any(week):
        return back
    main = Counter(m for m in week if m).most_common(1)[0][0]
    if back is not None and back > today and main not in (old, new):
        return back
    if new == week[today.weekday()]:
        return next_change(week, today, new)
    return today + timedelta(days=1 if new in week else AWAY_DAYS)


def new_day(week: Week, today: date, mode: str, back: date | None) -> tuple[str, date | None]:
    """(mode, return date) at midnight: the typical week applies from the return date."""
    if not any(week) or (back is not None and back > today):
        return mode, back
    mode = week[today.weekday()] or mode
    return mode, next_change(week, today, mode)
