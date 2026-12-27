"""Compute the report tables from offline artifacts."""

import json
from statistics import median

from score import CACHE, snapshot


def summary():
    data = json.loads(snapshot().read_bytes())
    scores = json.loads((CACHE / "scores.json").read_bytes())["weeks"]
    print("Daily rows", sum(len(a["views"] or []) for a in data))
    print("Full scores", sum(r["raw_score"] is not None for r in scores))
    for g in dict.fromkeys(a["genre"] for a in data):
        sample = [a for a in data if a["genre"] == g]
        weeks = [r for r in scores if r["genre"] == g and r["raw_subtotal"] is not None]
        counts = [r["users"] for r in weeks]
        shares = [
            (p["max_listens"] / p["total_listen_count"], a["artist"])
            for a in sample
            for p in a["weeks"].values()
            if p["total_listen_count"] and p["max_listens"] is not None
        ]
        share, artist = max(shares)
        print(
            f"|{g}|{len(weeks) / 120:.1%}|{min(counts)}|{median(counts):g}|{artist} {share:.1%}|",
            end="",
        )
        for k in ["raw", "percentile", "log"]:
            key = k + "_subtotal"
            top = max(weeks, key=lambda r: r[key])
            print(f"{top['artist']} {top[key]:.2f}|", end="")
        print()
    print("events", len({e["id"] for a in data for e in a["events"]}))
    print(
        [
            (a["artist"], e["title"], e["kind"])
            for a in data
            for e in a["events"]
            if e["date"] >= "2026-12-14"
        ]
    )


if __name__ == "__main__":
    summary()
