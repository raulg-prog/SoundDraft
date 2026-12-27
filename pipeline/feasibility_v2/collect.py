import csv
import json
import os
import re
import time
import unicodedata
from datetime import UTC, datetime
from pathlib import Path

import requests

ROOT = Path(__file__).resolve().parent
OLD = ROOT.parent / "feasibility"
CACHE = ROOT / "cache"
if os.getenv("SOUNDDRAFT_DATE"):
    CACHE = (
        CACHE
        / datetime.strptime(os.environ["SOUNDDRAFT_DATE"], "%Y-%m-%d")
        .date()
        .isoformat()
    )
CACHE.mkdir(exist_ok=True, parents=True)
artists = list(csv.DictReader((OLD / "seed_artists.csv").open(encoding="utf8")))
session = requests.Session()
session.headers["User-Agent"] = (
    "SoundDraft/0.1 (https://github.com/raulg-prog/SoundDraft)"
)
last = 0


def norm(name):
    return re.sub("[^a-z0-9]", "", unicodedata.normalize("NFKD", name.casefold()))


def fetch(key, url, **params):
    global last
    path = CACHE / (key + ".json")
    if path.exists():
        return json.loads(path.read_bytes())
    for i in range(5):
        time.sleep(max(0, last + 0.25 - time.monotonic()))
        last = time.monotonic()
        try:
            r = session.get(url, params=params, timeout=18, allow_redirects=False)
            stamp = datetime.now(UTC).isoformat()
            prefix = CACHE / (key + "_" + str(time.time_ns()))
            prefix.with_suffix(".meta").write_text(
                json.dumps([stamp, r.url, r.status_code])
            )
            prefix.with_suffix(".raw").write_bytes(r.content)
            data = r.json() if r.status_code == 200 else {}
            if data and "error" not in data:
                path.write_bytes(r.content)
                return data
            print(key, r.status_code, r.content[:100])
            if r.status_code == 404:
                return {}
            time.sleep(max(2**i, float(r.headers.get("Retry-After", 0))))
        except (requests.RequestException, ValueError) as e:
            print(e)
            time.sleep(2**i)
    return {}


def resolve(name, result):
    # Reviewed alias for the renamed band. Do not accept other namesakes.
    if name == "Mammoth WVH":
        return next(
            (
                x
                for x in result.get("data", [])
                if x["id"] == 112937382 and x["name"] == "Mammoth"
            ),
            {},
        )
    matches = [x for x in result.get("data", []) if norm(x["name"]) == norm(name)]
    return max(matches, key=lambda t: t.get("nb_fan") or -1, default={})


def collect():
    for kind in ["songs", "albums"]:
        feed = fetch(
            kind,
            "https://rss.marketingtools.apple.com/api/v2/us/music/most-played/100/"
            + kind
            + ".json",
        )
        print(kind, len(feed.get("feed", {}).get("results", [])))
    for a in artists:
        name = a["artist"]
        key = norm(name)
        result = fetch(key + "_search", "https://api.deezer.com/search/artist", q=name)
        x = resolve(name, result)
        if not x:
            print(name, "unmatched")
            continue
        top = fetch(
            str(x["id"]),
            "https://api.deezer.com/artist/" + str(x["id"]) + "/top",
            limit=5,
        )
        print(
            name,
            x["id"],
            x.get("nb_fan"),
            [(t["title"], t.get("rank")) for t in top.get("data", [])[:1]],
        )


if __name__ == "__main__":
    collect()
