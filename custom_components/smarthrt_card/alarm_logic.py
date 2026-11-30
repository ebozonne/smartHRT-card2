"""Pure decision rules for "target hour follows the phone alarm".

No Home Assistant import on purpose: this module is unit-tested on its own
(tests/test_alarm_logic.py, stdlib unittest) and is meant to be portable as-is
into a future SmartHRT v2.

Rules (validated with the YAML prototype, see dev-private/smartHRT-card/PLAN.md):
- An alarm is usable only if it is in the future AND falls today or tomorrow
  (local calendar days). Anything later (e.g. Monday's alarm seen on Saturday)
  is ignored for now and picked up by a later re-check.
- No usable alarm -> no change: the caller keeps the last target hour.
- The target hour is the alarm wall-clock time minus an optional offset,
  truncated to the minute (snoozes such as 06:52:36 give 06:52).
"""

from __future__ import annotations

from datetime import datetime, time, timedelta


def compute_target_time(
    alarm: datetime | None, now: datetime, offset_minutes: int = 0
) -> time | None:
    """Return the target hour to apply for ``alarm``, or None to keep the current one.

    Both datetimes must be timezone-aware; ``now`` carries the local timezone.
    """
    if alarm is None:
        return None
    if alarm.tzinfo is None or now.tzinfo is None:
        raise ValueError("alarm and now must be timezone-aware")
    alarm_local = alarm.astimezone(now.tzinfo)
    if alarm_local <= now:
        return None
    today = now.date()
    if alarm_local.date() not in (today, today + timedelta(days=1)):
        return None
    target = alarm_local - timedelta(minutes=offset_minutes)
    return target.time().replace(second=0, microsecond=0)


def next_occurrence(at: time, now: datetime) -> datetime:
    """Next local datetime strictly after ``now`` whose wall-clock time is ``at``."""
    candidate = now.replace(
        hour=at.hour, minute=at.minute, second=at.second, microsecond=0
    )
    if candidate <= now:
        candidate += timedelta(days=1)
    return candidate


def parse_time(value: str | None) -> time | None:
    """Parse a Home Assistant ``time`` entity state ("HH:MM:SS" or "HH:MM")."""
    if not value:
        return None
    try:
        return time.fromisoformat(value)
    except ValueError:
        return None


def is_calendar_reminder(package: str | None) -> bool:
    """True when a phone's next alarm was set by a calendar app (an event reminder).

    The Companion app's *_next_alarm sensor reports the app that set the alarm in
    its "Package" attribute (e.g. com.urbandroid.sleep for Sleep as Android,
    com.google.android.calendar for a Google Calendar reminder). A reminder must
    not move the target hour.
    """
    return bool(package) and "calendar" in package.lower()
