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

    def test_youtube_total(self):
        for r in build():
            self.assertAlmostEqual(
                r["total"],
                r["apple"] + r["deezer"] + r["release"] + r["wiki"] + r["youtube_pts"],
            )

    def test_weekly_delta(self):
        import tempfile
        import json
        from pathlib import Path
        from score import youtube_metrics

        with tempfile.TemporaryDirectory() as folder:
            rows = [{"artist": n, "genre": "POP"} for n in ("a", "b")]
            for day, values in [("01", [100, 50]), ("08", [101, 70])]:
                path = Path(folder) / ("2026-12-" + day)
                path.mkdir()
                (path / "stats.json").write_text(
                    json.dumps(
                        {n: {"viewCount": v, "id": n} for n, v in zip("ab", values)}
                    )
                )
                youtube_metrics(rows, Path(folder))
                self.assertEqual(rows[0]["youtube_pts"], 20 if day == "01" else 0)
            self.assertEqual(rows[1]["delta_views"], 20)
