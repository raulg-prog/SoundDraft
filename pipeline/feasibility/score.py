"""Offline backtest. All weeks are half-open UTC intervals."""

import hashlib
import json
from collections import defaultdict
from datetime import date, timedelta
from math import log10
from pathlib import Path

ROOT = Path(__file__).resolve().parent
CACHE = ROOT / "cache"
VERSION = "phase0-0.1.0"
START = date(2026, 9, 28)
WEEK = timedelta(days=7)
BONUS = {"Single": 5, "EP": 10, "Album": 20, "Feature": 3}


def growth(current, previous):
    if current is None or len(previous) != 4:
        return None
    if any(p[k] is None for p in previous for k in ("listens", "users")):
        return None
    baseline = sum(p["listens"] for p in previous)
    if baseline < 400 or sum(p["users"] for p in previous) < 200:
        return 0
    for percent, award in [(200, 20), (100, 15), (50, 10), (25, 5), (10, 2)]:
        if current * 400 >= baseline * (100 + percent):
            return award
    return 0


def points(row, cohort):
    listens, users, views = (row[k] for k in ("listens", "users", "views"))
    events = row["events"]
    row.update(raw=None, percentile=None, log=None, chart=None, release=None)
    if events is not None:
        row["release"] = sum({e["id"]: BONUS[e["kind"]] for e in events}.values())
    counts = [p["listens"] for p in cohort]
    if None not in counts and len(counts) > 1:
        rank = 1 + sum(n > listens for n in counts)
        row["chart"] = (
            20 if rank == 1 else 10 if rank <= 10 else 5 if rank <= 100 else 0
        )
        below = sum(n < listens for n in counts)
        ties = counts.count(listens)
        row["percentile"] = 100 * (below + (ties - 1) / 2) / (len(counts) - 1)
    if listens is not None:
        row["raw"] = listens / 100
        row["log"] = 10 * log10(1 + listens / 100)
    for variant in ("raw", "percentile", "log"):
        parts = [row[variant], row["chart"], row["release"], users, views]
        subtotal = None
        if None not in parts:
            subtotal = round(sum(parts[:3]) + users / 50 + views / 5000, 6)
        row[variant + "_subtotal"] = subtotal
        row[variant + "_score"] = (
            None
            if subtotal is None or row["growth"] is None
            else round(subtotal + row["growth"], 6)
        )


def backtest(artists):
    groups = defaultdict(list)
    for a in artists:
        history = []
        daily = {v["timestamp"][:8]: v["views"] for v in a["views"] or []}
        for i in range(12):
            start = START + i * WEEK
            end = start + WEEK
            values = [
                daily.get((start + timedelta(days=j)).strftime("%Y%m%d"))
                for j in range(7)
            ]
            stats = a["weeks"].get(str(start), {})
            events = a["events"]
            row = {
                "genre": a["genre"],
                "artist": a["artist"],
                "mbid": a["mbid"],
                "week": str(start),
                "listens": stats.get("total_listen_count"),
                "users": stats.get("total_user_count"),
                "views": None if None in values else sum(values),
                "updated": stats.get("last_updated"),
                "events": None
                if events is None
                else [e for e in events if str(start) <= e["date"] < str(end)],
            }
            row["growth"] = growth(row["listens"], history[-4:])
            history.append(row)
            groups[a["genre"], start].append(row)
    output = []
    for key in sorted(groups):
        cohort = groups[key]
        for row in sorted(cohort, key=lambda r: r["artist"]):
            points(row, cohort)
            output.append(row)
    return {"version": VERSION, "weeks": output}


def snapshot():
    path = CACHE / "snapshot.json"
    return path if path.exists() else ROOT / "snapshot.json"


if __name__ == "__main__":
    CACHE.mkdir(exist_ok=True)
    source = snapshot().read_bytes()
    result = backtest(json.loads(source))
    result["input_sha256"] = hashlib.sha256(source).hexdigest()
    data = json.dumps(
        result, sort_keys=True, ensure_ascii=False, allow_nan=False
    ).encode()
    (CACHE / "scores.json").write_bytes(data)
    print(hashlib.sha256(data).hexdigest())
