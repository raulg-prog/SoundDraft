"""Export the December preview from the original offline caches."""

import json
from uuid import NAMESPACE_URL, uuid5

from collect import OLD, ROOT
from score import build, read


def export():
    if not read("songs")["feed"]["updated"].startswith("Sun, 27 Dec 2026"):
        raise ValueError("Expected original December 27 chart snapshot")
    source = {a["artist"]: a for a in json.loads((OLD / "snapshot.json").read_bytes())}
    data = {
        "snapshot": {
            "charts_and_deezer": "2026-12-27",
            "releases_and_views": ["2026-12-14", "2026-12-20"],
        },
        "artists": [],
        "weekly_scores": [],
    }
    for row in build():
        data["snapshot"]["youtube"] = row["youtube_date"]
        data["snapshot"]["youtube_basis"] = row["youtube_basis"]
        a = source[row["artist"]]
        uid = str(uuid5(NAMESPACE_URL, "https://musicbrainz.org/artist/" + a["mbid"]))
        data["artists"].append(
            {
                "id": uid,
                "name": row["artist"],
                "primary_genre": row["genre"],
                "eligible_genres": [row["genre"]],
                "mbid": a["mbid"],
                "deezer_id": row["deezer_id"],
                "wiki_slug": a["slug"],
                "youtube_channel_id": row["youtube_channel_id"],
            }
        )
        data["weekly_scores"].append(
            {
                "artist_id": uid,
                "week_start": "2026-12-14",
                "apple_pts": row["apple"],
                "deezer_pts": round(row["deezer"], 6)
                if row["deezer"] is not None
                else None,
                "release_pts": row["release"],
                "wiki_pts": row["wiki"],
                **{
                    k: row[k]
                    for k in (
                        "youtube_pts",
                        "youtube_views",
                        "youtube_subscribers",
                        "youtube_videos",
                        "delta_views",
                    )
                },
                "total_pts": row["total"],
                "status": "provisional",
                "scoring_version": "v2.2",
            }
        )
    path = ROOT.parents[1] / "shared" / "mock_seed.json"
    path.write_text(
        json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf8"
    )


if __name__ == "__main__":
    export()
