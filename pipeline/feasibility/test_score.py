import unittest

from score import backtest, growth, points


class Scoring(unittest.TestCase):
    def test_thresholds(self):
        prior = [{"listens": 100, "users": 50}] * 4
        self.assertEqual(
            [growth(x, prior) for x in [109, 110, 125, 150, 200, 300]],
            [0, 2, 5, 10, 15, 20],
        )
        self.assertIsNone(growth(400, prior[:3]))
        self.assertEqual(growth(400, [{"listens": 100, "users": 49}] * 4), 0)

    def test_tie_and_event_deduplication(self):
        row = {
            "listens": 300,
            "users": 100,
            "views": 5000,
            "events": [{"id": "a", "kind": "EP"}] * 2,
            "growth": 5,
        }
        points(row, [row, row, {"listens": 50}])
        self.assertEqual(row["percentile"], 75)
        self.assertEqual(row["raw_score"], 41)
        self.assertEqual(row["percentile_score"], 113)

    def test_null_propagation(self):
        row = {"listens": 1, "users": 1, "views": None, "events": [], "growth": None}
        points(row, [row, {"listens": None}])
        self.assertIsNone(row["raw_score"])
        self.assertIsNone(row["chart"])
        self.assertIsNone(row["percentile"])

    def test_week_boundary(self):
        a = {
            "artist": "A",
            "genre": "POP",
            "mbid": "1",
            "weeks": {},
            "views": None,
            "events": [{"id": "a", "kind": "Feature", "date": "2026-10-05"}],
        }
        weeks = backtest([a])["weeks"]
        self.assertEqual([w["release"] for w in weeks[:2]], [0, 3])
        self.assertIsNone(weeks[1]["users"])
        self.assertIsNone(weeks[1]["views"])


if __name__ == "__main__":
    unittest.main()
