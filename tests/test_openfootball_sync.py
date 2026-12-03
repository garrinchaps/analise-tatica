import unittest
from datetime import date
from pathlib import Path

from scripts.sync_openfootball import (
    MirrorError, current_seasons, safe_destination, validate_dataset,
)


class ValidateDatasetTests(unittest.TestCase):
    def test_valid_dataset_with_dict_and_list_scores(self):
        payload = {
            "name": "Competition 2026/27",
            "matches": [
                {
                    "date": "2026-08-21",
                    "team1": "Club A",
                    "team2": "Club B",
                    "score": {"ht": [1, 0], "ft": [2, 1]},
                },
                {
                    "date": "2026-08-22",
                    "team1": "Club C",
                    "team2": "Club D",
                    "score": [0, 0],
                },
                {
                    "date": "2026-08-23",
                    "team1": "Club E",
                    "team2": "Club F",
                },
            ],
        }
        result = validate_dataset(payload, "2026-27/en.1.json")
        self.assertEqual(result["matches"], 3)
        self.assertEqual(result["matches_with_full_time_score"], 2)

    def test_rejects_missing_competition_name(self):
        with self.assertRaises(MirrorError):
            validate_dataset({"matches": []}, "2026-27/en.1.json")

    def test_rejects_invalid_date(self):
        payload = {
            "name": "Invalid",
            "matches": [{"date": "not-a-date", "team1": "A", "team2": "B"}],
        }
        with self.assertRaises(MirrorError):
            validate_dataset(payload, "2026-27/en.1.json")

    def test_rejects_missing_team(self):
        payload = {
            "name": "Invalid",
            "matches": [{"date": "2026-12-03", "team1": "A", "team2": ""}],
        }
        with self.assertRaises(MirrorError):
            validate_dataset(payload, "2026-27/en.1.json")

    def test_rejects_negative_score(self):
        payload = {
            "name": "Invalid",
            "matches": [{
                "date": "2026-12-03",
                "team1": "A",
                "team2": "B",
                "score": {"ft": [-1, 0]},
            }],
        }
        with self.assertRaises(MirrorError):
            validate_dataset(payload, "2026-27/en.1.json")


class SeasonSelectionTests(unittest.TestCase):
    def test_football_and_calendar_seasons_are_derived_from_date(self):
        self.assertEqual(current_seasons(date(2026, 12, 3)), ("2026-27", "2026"))
        self.assertEqual(current_seasons(date(2027, 2, 1)), ("2026-27", "2027"))
        self.assertEqual(current_seasons(date(2027, 8, 1)), ("2027-28", "2027"))


class SafePathTests(unittest.TestCase):
    def test_allows_only_configured_seasons_and_simple_filenames(self):
        root = Path("/tmp/repo")
        self.assertEqual(
            safe_destination(root, "2026-27", "en.1.json"),
            root / "public-data" / "openfootball" / "2026-27" / "en.1.json",
        )
        with self.assertRaises(MirrorError):
            safe_destination(root, "../.env", "en.1.json")
        with self.assertRaises(MirrorError):
            safe_destination(root, "2026-27", "../../.env")


if __name__ == "__main__":
    unittest.main()
