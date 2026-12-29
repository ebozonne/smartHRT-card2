"""Rules of a fixed-duration recovery (pure functions, no Home Assistant import)."""

from __future__ import annotations

from datetime import UTC, datetime, time, timedelta

MIN_MINUTES, MAX_MINUTES, STEP_MINUTES = 5, 720, 5

# The heater does not follow (radio lost, plug tripped): seconds before each new attempt; the
# last one is repeated until the target hour, with a fault shown on the card
RETRY_DELAYS = (10, 60, 300, 900)


def next_window(now: datetime, target: time, minutes: int) -> tuple[datetime, datetime]:
    """(start, target) of the heating running now, or of the next one.

    `now` is a local, aware datetime. The duration is a real one, even on the night of a
    change of clocks.
    """
    end = datetime.combine(now.date(), target, now.tzinfo)
    if end <= now:
        end = datetime.combine(now.date() + timedelta(days=1), target, now.tzinfo)
    start = (end.astimezone(UTC) - timedelta(minutes=minutes)).astimezone(now.tzinfo)
    return start, end
