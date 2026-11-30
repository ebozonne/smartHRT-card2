"""Unit tests for alarm_logic (stdlib only).

Run from dev-private/smartHRT-card/integration:
    python -m unittest discover -s tests -v
"""

import importlib.util
import pathlib
import unittest
from datetime import datetime, time, timezone
from zoneinfo import ZoneInfo

_MOD = pathlib.Path(__file__).resolve().parents[1] / "custom_components" / "smarthrt_card" / "alarm_logic.py"
_spec = importlib.util.spec_from_file_location("alarm_logic", _MOD)
alarm_logic = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(alarm_logic)

PARIS = ZoneInfo("Europe/Paris")
compute = alarm_logic.compute_target_time


def at(y, mo, d, h, mi, s=0, tz=PARIS):
    return datetime(y, mo, d, h, mi, s, tzinfo=tz)


class ComputeTargetTime(unittest.TestCase):
    def test_tomorrow_alarm_is_applied(self):
        # Saturday evening, Sunday 08:35 alarm
        self.assertEqual(compute(at(2026, 11, 29, 8, 35), at(2026, 11, 28, 22, 0)), time(8, 35))

    def test_later_today_alarm_is_applied(self):
        # After midnight, alarm the same morning
        self.assertEqual(compute(at(2026, 11, 29, 7, 0), at(2026, 11, 29, 1, 0)), time(7, 0))

    def test_alarm_in_two_days_is_ignored(self):
        # Saturday: Monday alarm already set -> keep last value
        self.assertIsNone(compute(at(2026, 11, 30, 7, 0), at(2026, 11, 28, 22, 0)))

    def test_after_cycle_recheck_picks_next_day(self):
        # Sunday 08:36 (target reached), next_alarm moved to Monday 07:00
        self.assertEqual(compute(at(2026, 11, 30, 7, 0), at(2026, 11, 29, 8, 36)), time(7, 0))

    def test_past_or_now_alarm_is_ignored(self):
        now = at(2026, 11, 29, 8, 35)
        self.assertIsNone(compute(at(2026, 11, 29, 8, 35), now))
        self.assertIsNone(compute(at(2026, 11, 29, 6, 0), now))

    def test_missing_alarm_keeps_value(self):
        self.assertIsNone(compute(None, at(2026, 11, 28, 22, 0)))

    def test_utc_alarm_converted_to_local(self):
        # sensor.s25_next_alarm publishes UTC: 06:00Z = 07:00 Paris (winter)
        alarm = datetime(2026, 11, 30, 6, 0, tzinfo=timezone.utc)
        self.assertEqual(compute(alarm, at(2026, 11, 29, 21, 0)), time(7, 0))

    def test_snooze_seconds_truncated(self):
        self.assertEqual(compute(at(2026, 11, 29, 6, 52, 36), at(2026, 11, 29, 6, 40)), time(6, 52))

    def test_offset(self):
        self.assertEqual(compute(at(2026, 11, 29, 7, 0), at(2026, 11, 28, 22, 0), offset_minutes=15), time(6, 45))

    def test_dst_change_night(self):
        # Night of 2027-03-28 (Europe/Paris switches to summer time at 02:00)
        self.assertEqual(compute(at(2027, 3, 28, 7, 30), at(2027, 3, 27, 23, 0)), time(7, 30))

    def test_naive_datetimes_rejected(self):
        with self.assertRaises(ValueError):
            compute(datetime(2026, 11, 29, 7, 0), at(2026, 11, 28, 22, 0))


class NextOccurrence(unittest.TestCase):
    def test_later_today(self):
        self.assertEqual(alarm_logic.next_occurrence(time(8, 35), at(2026, 11, 29, 7, 0)), at(2026, 11, 29, 8, 35))

    def test_already_passed_goes_tomorrow(self):
        self.assertEqual(alarm_logic.next_occurrence(time(8, 35), at(2026, 11, 29, 8, 35)), at(2026, 11, 30, 8, 35))


class ParseTime(unittest.TestCase):
    def test_values(self):
        self.assertEqual(alarm_logic.parse_time("09:00:00"), time(9, 0))
        self.assertEqual(alarm_logic.parse_time("07:05"), time(7, 5))
        self.assertIsNone(alarm_logic.parse_time("unknown"))
        self.assertIsNone(alarm_logic.parse_time(None))


class TestCalendarReminder(unittest.TestCase):
    def test_calendar_apps_are_reminders(self):
        for pkg in ("com.google.android.calendar", "com.samsung.android.calendar", "Com.Android.Calendar"):
            self.assertTrue(alarm_logic.is_calendar_reminder(pkg), pkg)

    def test_alarm_apps_are_not(self):
        for pkg in ("com.urbandroid.sleep", "com.google.android.deskclock", "com.sec.android.app.clockpackage", "", None):
            self.assertFalse(alarm_logic.is_calendar_reminder(pkg), pkg)


if __name__ == "__main__":
    unittest.main()
