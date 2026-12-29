"""Unit tests for fixed_logic (stdlib only): python -m unittest discover -s tests -v"""

import importlib.util
import pathlib
import unittest
from datetime import datetime, time, timedelta, timezone
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

_MOD = pathlib.Path(__file__).resolve().parents[1] / "custom_components" / "smarthrt_card" / "fixed_logic.py"
_spec = importlib.util.spec_from_file_location("fixed_logic", _MOD)
logic = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(logic)

TZ = timezone(timedelta(hours=1))


def window(now, target="05:00", minutes=240, tz=TZ):
    start, end = logic.next_window(datetime.fromisoformat(now).replace(tzinfo=tz), time.fromisoformat(target), minutes)
    return start.strftime("%d %H:%M"), end.strftime("%d %H:%M")


class NextWindow(unittest.TestCase):
    def test_before_during_after(self):
        self.assertEqual(window("2027-01-05 00:30"), ("05 01:00", "05 05:00"))
        self.assertEqual(window("2027-01-05 03:00"), ("05 01:00", "05 05:00"))
        self.assertEqual(window("2027-01-05 05:00"), ("06 01:00", "06 05:00"))  # target reached: next day

    def test_across_midnight(self):
        self.assertEqual(window("2027-01-05 23:00", minutes=480), ("05 21:00", "06 05:00"))

    def test_change_of_clocks(self):
        try:
            paris = ZoneInfo("Europe/Paris")
        except ZoneInfoNotFoundError:
            self.skipTest("no time zone data")
        # 02:00 -> 03:00 on 2027-03-28, 03:00 -> 02:00 on 2027-10-31: still 4 real hours
        self.assertEqual(window("2027-03-27 23:00", tz=paris), ("28 00:00", "28 05:00"))
        self.assertEqual(window("2027-10-30 23:00", tz=paris), ("31 02:00", "31 05:00"))


if __name__ == "__main__":
    unittest.main()
