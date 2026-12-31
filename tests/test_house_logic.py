"""Unit tests for house_logic (stdlib only): python -m unittest discover -s tests -v"""

import importlib.util
import pathlib
import unittest
from datetime import date, datetime

_MOD = pathlib.Path(__file__).resolve().parents[1] / "custom_components" / "smarthrt_card" / "house_logic.py"
_spec = importlib.util.spec_from_file_location("house_logic", _MOD)
logic = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(logic)

W, H, A = "WORK", "HOME", "AWAY"
WEEK = [W] * 5 + [H] * 2
MON, WED, FRI, SAT, SUN = (date(2027, 1, d) for d in (4, 6, 8, 9, 10))


class NextChange(unittest.TestCase):
    def test_usual_week(self):
        self.assertEqual(logic.next_change(WEEK, MON, W), SAT)
        self.assertEqual(logic.next_change(WEEK, SAT, H), date(2027, 1, 11))

    def test_wednesday_at_home(self):
        self.assertEqual(logic.next_change([W, W, H, W, W, H, H], MON, W), WED)

    def test_single_mode_or_no_week(self):
        self.assertEqual(logic.next_change([W] * 7, MON, W), date(2027, 1, 11))
        self.assertIsNone(logic.next_change([None] * 7, MON, W))

    def test_days_without_mode_keep_the_current_one(self):
        self.assertEqual(logic.next_change([W, None, None, None, None, H, None], MON, W), SAT)


class Chosen(unittest.TestCase):
    def test_day_off(self):
        self.assertEqual(logic.chosen(WEEK, WED, W, H, SAT), date(2027, 1, 7))

    def test_away_from_work(self):
        self.assertEqual(logic.chosen(WEEK, WED, W, A, SAT), date(2027, 1, 13))

    def test_home_and_away_keep_the_date(self):
        self.assertEqual(logic.chosen(WEEK, WED, H, A, date(2027, 1, 20)), date(2027, 1, 20))
        self.assertEqual(logic.chosen(WEEK, SAT, A, H, date(2027, 1, 20)), date(2027, 1, 20))

    def test_back_to_the_usual_mode(self):
        self.assertEqual(logic.chosen(WEEK, WED, A, W, date(2027, 1, 20)), SAT)

    def test_work_on_a_weekend(self):
        self.assertEqual(logic.chosen(WEEK, SAT, H, W, date(2027, 1, 11)), SUN)

    def test_no_week(self):
        self.assertIsNone(logic.chosen([None] * 7, WED, W, H, None))


class NewDay(unittest.TestCase):
    def test_not_yet(self):
        self.assertEqual(logic.new_day(WEEK, WED, A, SAT), (A, SAT))

    def test_return_reached(self):
        self.assertEqual(logic.new_day(WEEK, SAT, W, SAT), (H, date(2027, 1, 11)))

    def test_date_passed_while_stopped(self):
        self.assertEqual(logic.new_day(WEEK, SUN, A, FRI), (H, date(2027, 1, 11)))

    def test_no_week_changes_nothing(self):
        self.assertEqual(logic.new_day([None] * 7, SAT, W, FRI), (W, FRI))


class Evening(unittest.TestCase):
    def can(self, now, target, stop, until="23:59:00"):
        return logic.can_postpone(now, target, stop, until)

    def test_stop_still_to_come(self):
        self.assertTrue(self.can("20:00:00", "06:30:00", "22:00:00"))
        self.assertTrue(self.can("05:30:00", "06:30:00", "22:00:00"))

    def test_stop_already_over(self):
        self.assertFalse(self.can("22:10:00", "06:30:00", "22:00:00"))
        self.assertFalse(self.can("01:00:00", "06:30:00", "22:00:00", "02:00:00"))

    def test_morning_or_later_stop_left_alone(self):
        self.assertFalse(self.can("07:00:00", "18:00:00", "08:00:00"))
        self.assertFalse(self.can("20:00:00", "06:30:00", "01:00:00"))

    def test_after_midnight(self):
        self.assertTrue(self.can("20:00:00", "06:30:00", "22:00:00", "02:00:00"))
        self.assertTrue(self.can("20:00:00", "06:30:00", "01:00:00", "02:00:00"))
        self.assertTrue(self.can("00:30:00", "06:30:00", "01:00:00", "02:00:00"))
        self.assertFalse(self.can("20:00:00", "05:30:00", "22:00:00", "06:00:00"))  # target hour first

    def test_unknown_hour(self):
        self.assertFalse(self.can("20:00:00", None, "22:00:00"))

    def test_moved_during_the_evening(self):
        self.assertTrue(logic.before_target("23:00:00", "06:30:00", "03:00:00"))
        self.assertFalse(logic.before_target("23:00:00", "06:30:00", "22:30:00"))  # over
        self.assertFalse(logic.before_target("23:00:00", None, "03:00:00"))

    def test_missed_stop(self):
        self.assertTrue(logic.missed_stop("22:30:00", "22:00:00", "23:59:00"))
        self.assertFalse(logic.missed_stop("21:00:00", "22:00:00", "23:59:00"))
        self.assertFalse(logic.missed_stop("05:00:00", "22:00:00", "23:59:00"))
        self.assertTrue(logic.missed_stop("00:30:00", "22:00:00", "02:00:00"))
        self.assertFalse(logic.missed_stop("02:06:00", "22:00:00", "02:00:00"))

    def test_end(self):
        self.assertEqual(logic.evening_end(datetime(2027, 1, 8, 20), "23:59:00"), datetime(2027, 1, 9, 0, 5))
        self.assertEqual(logic.evening_end(datetime(2027, 1, 8, 20), "02:00:00"), datetime(2027, 1, 9, 2, 6))
        self.assertEqual(logic.evening_end(datetime(2027, 1, 9, 0, 30), "02:00:00"), datetime(2027, 1, 9, 2, 6))


if __name__ == "__main__":
    unittest.main()
