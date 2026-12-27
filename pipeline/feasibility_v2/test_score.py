import unittest

from score import apple, build, percentile


class TestPrototype(unittest.TestCase):
    def test_brackets(self):
        self.assertEqual(
            [apple(x) for x in [1, 10, 11, 25, 26, 50, 51, 100, None]],
            [15, 15, 10, 10, 6, 6, 3, 3, 0],
        )

    def test_percentiles(self):
        self.assertEqual(percentile(4, [3, 4, 4, 5]), 0.5)
        self.assertIsNone(percentile(None, [1, 2]))

    def test_cached_sample(self):
        rows = build()
        self.assertEqual(len({r["deezer_id"] for r in rows if r["deezer_id"]}), 100)
        self.assertTrue(
            all(r["total"] is not None and len(r["ranks"]) == 5 for r in rows)
        )
        self.assertEqual(rows, build())

