"""Rules of the house mode and its return date (pure functions, no Home Assistant import).

week: mode of each weekday (0 = Monday), None = no usual mode that day.
The return date is the first day that follows the typical week again.
"""

from __future__ import annotations

from collections import Counter
from datetime import date, datetime, timedelta

Week = list[str | None]

# Return date proposed for a mode outside the typical week (e.g. away)
AWAY_DAYS = 7


# Evening: stop hours postponed to an hour chosen in the settings, back to normal EVENING_MARGIN
# later, once this stop is done
EVENING_STOP = "23:59:00"  # default
EVENING_MARGIN = timedelta(minutes=6)


def _until(start: str, end: str) -> int:
    """Seconds from an hour to the next occurrence of another one ("HH:MM:SS")."""
    a, b = (sum(int(x) * k for x, k in zip(h.split(":"), (3600, 60, 1))) for h in (start, end))
    return (b - a) % 86400


def can_postpone(now: str, target: str | None, stop: str | None, until: str) -> bool:
    """The normal stop hour comes first, then the postponed one, then the next target hour."""
    if target is None or stop is None:
        return False
    return 0 < _until(now, stop) < _until(now, until) and _until(stop, until) < _until(stop, target)


def before_target(now: str, target: str | None, until: str) -> bool:
    """Evening already on: it can still be moved to this hour."""
    return target is not None and 0 < _until(now, until) < _until(now, target)


def missed_stop(now: str, stop: str, until: str) -> bool:
    """Evening ended by hand after the normal stop hour: this stop has to be applied now."""
    return _until(stop, now) < _until(stop, until)


def evening_end(now: datetime, until: str) -> datetime:
    """When the normal stop hours come back: just after the next occurrence of the postponed stop."""
    hour, minute = int(until[:2]), int(until[3:5])
    stop = now.replace(hour=hour, minute=minute, second=0, microsecond=0)
    return (stop if stop > now else stop + timedelta(days=1)) + EVENING_MARGIN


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
