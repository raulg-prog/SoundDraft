"""Offline scoring, using the v1 snapshot solely for release groups and pageviews."""

import json
import re
from statistics import mean
from datetime import date, timedelta
from youtube import BASE

from collect import CACHE, OLD, artists, norm, resolve


def read(key):
    p = CACHE / (key + ".json")
    return json.loads(p.read_bytes()) if p.exists() else {}


def chart(kind):
    feed = read(kind).get("feed", {})
    entries = feed.get("results", [])
    if len(entries) != 100 or len({e["id"] for e in entries}) != 100:
        raise ValueError("Incomplete chart " + kind)
    credits = {}
    for rank, e in enumerate(entries, 1):
        for name in re.split(r", | & ", e["artistName"]):
            credits.setdefault(norm(name), []).append([rank, e["id"], e["name"]])
    return credits, feed["updated"]


def apple(rank):
    if rank is None:
        return 0  # confirmed absence from two complete lists
    return 15 if rank <= 10 else 10 if rank <= 25 else 6 if rank <= 50 else 3


def percentile(x, values):
    if x is None or len(values) < 2:
        return None
    return (sum(v < x for v in values) + (values.count(x) - 1) / 2) / (len(values) - 1)


def youtube_metrics(rows, base=BASE):
    files = sorted(base.glob("????-??-??/stats.json"))
    latest = files[-1] if files else None
    day = date.fromisoformat(latest.parent.name) if latest else None
    current = json.loads(latest.read_bytes()) if latest else {}
    prior = base / str(day - timedelta(days=7)) / "stats.json" if day else None
    past = json.loads(prior.read_bytes()) if prior and prior.exists() else {}
    baseline = len(files) == 1
    for r in rows:
        item = current.get(r["artist"], {})
        old = past.get(r["artist"], {})
        views = item.get("viewCount")
        previous = old.get("viewCount") if old.get("id") == item.get("id") else None
        delta = None if None in (views, previous) else views - previous
        r.update(
            youtube_channel_id=item.get("id"),
            youtube_views=views,
            youtube_subscribers=item.get("subscriberCount"),
            youtube_videos=item.get("videoCount"),
            delta_views=delta,
            youtube_date=day.isoformat() if day else None,
            youtube_basis="baseline" if baseline else "weekly",
        )
    metric = "youtube_views" if baseline else "delta_views"
    for r in rows:
        values = [
            a[metric]
            for a in rows
            if a["genre"] == r["genre"] and a[metric] is not None
        ]
        pct = percentile(r[metric], values)
        r["youtube_pts"] = None if pct is None else round(20 * pct, 6)


def build():
    old = {a["artist"]: a for a in json.loads((OLD / "snapshot.json").read_bytes())}
    songs, ts = chart("songs")
    albums, ta = chart("albums")
    rows = []
    for seed in artists:
        name = seed["artist"]
        key = norm(name)
        a = old[name]
        artist = resolve(name, read(key + "_search"))
        mid = artist.get("id")
        tracks = read(str(mid)).get("data", [])[:5]
        ranks = [t.get("rank") for t in tracks]
        popularity = mean(ranks) if len(ranks) == 5 and None not in ranks else None
        s, b = songs.get(key, []), albums.get(key, [])
        position = min((item[0] for item in s + b), default=None)
        views = {v["timestamp"][:8]: v["views"] for v in a["views"] or []}
        daily = [views.get(str(d)) for d in range(20261214, 20261221)]
        awards = {"Single": 5, "EP": 10, "Album": 20}
        events = a["events"]
        points = (
            None
            if events is None
            else sum(
                {
                    e["id"]: awards[e["kind"]]
                    for e in events
                    if e["kind"] in awards and "2026-12-14" <= e["date"] <= "2026-12-20"
                }.values()
            )
        )
        rows.append(
            {
                "artist": name,
                "genre": seed["genre"],
                "deezer_id": mid,
                "fans": artist.get("nb_fan"),
                "ranks": ranks or None,
                "average": popularity,
                "songs": s,
                "albums": b,
                "apple": apple(position),
                "release": points,
                "views": None if None in daily else sum(daily),
            }
        )
    youtube_metrics(rows)
    for r in rows:
        group = [a for a in rows if a["genre"] == r["genre"]]
        for k in ["fans", "average"]:
            values = [a[k] for a in group if a[k] is not None]
            r[k + "_pct"] = percentile(r[k], values)
        r["deezer"] = (
            None
            if None in (r["fans_pct"], r["average_pct"])
            else 20 * (r["fans_pct"] + r["average_pct"])
        )
        r["wiki"] = None if r["views"] is None else min(20, r["views"] / 5000)
        if r["deezer"] is not None:
            r["deezer"] = round(r["deezer"], 6)
        parts = [r[k] for k in ("apple", "deezer", "release", "wiki", "youtube_pts")]
        r["total"] = None if None in parts else round(sum(parts), 6)
    assert len(rows) == len({r["artist"] for r in rows}) == 100
    (CACHE / "scores.json").write_text(
        json.dumps(
            {
                "version": "v2.2",
                "songs_updated": ts,
                "albums_updated": ta,
                "rows": rows,
            },
            ensure_ascii=False,
            indent=2,
        ),
        encoding="utf8",
    )
    return rows


if __name__ == "__main__":
    rows = build()
    print(
        "Mapped, complete, songs, albums, either:",
        *[
            sum(bool(r[k]) for r in rows)
            for k in ("deezer_id", "total", "songs", "albums")
        ],
        sum(bool(r["songs"] or r["albums"]) for r in rows),
    )
    for g in dict.fromkeys(r["genre"] for r in rows):
        group = [r for r in rows if r["genre"] == g]
        ranked = sorted(
            (r for r in group if r["total"] is not None), key=lambda r: -r["total"]
        )
        if ranked:
            r = ranked[0]
            print(
                g,
                len(ranked),
                sum(bool(a["songs"]) for a in group),
                sum(bool(a["albums"]) for a in group),
                sum(bool(a["songs"] or a["albums"]) for a in group),
                r["artist"],
                r["apple"],
                round(r["deezer"], 2),
                r["release"],
                r["views"],
                round(r["wiki"], 2),
                round(r["total"], 2),
                ranked[1]["artist"],
                round(ranked[1]["total"], 2),
            )
    print("Incomplete:", [r["artist"] for r in rows if r["total"] is None])
