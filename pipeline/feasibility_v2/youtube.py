"""Quota-conscious YouTube snapshots. Running again on the same UTC date reuses responses."""

import json
import os
import re
from datetime import UTC, datetime, date, timedelta
from hashlib import sha256

import requests
from dotenv import load_dotenv
from collect import ROOT, OLD, norm

BASE = ROOT / "cache" / "youtube"
PATTERN = r"UC[\w-]{22}"


def save(path, value):
    tmp = path.with_suffix(".tmp")
    tmp.write_text(json.dumps(value, indent=2, ensure_ascii=False), encoding="utf8")
    tmp.replace(path)


def wikidata():
    entities = {}
    for path in (OLD / "cache").glob("*.raw"):
        raw = path.read_bytes()
        if raw.startswith(b'{"entities"'):
            entities.update(json.loads(raw)["entities"])
    return entities


def candidate(entity, name):
    options = []
    for claim in entity.get("claims", {}).get("P2397", []):
        value = claim["mainsnak"].get("datavalue", {}).get("value", "")
        if claim["rank"] == "deprecated" or not re.fullmatch(PATTERN, value):
            continue
        labels = [
            norm(x["datavalue"]["value"])
            for x in claim.get("qualifiers", {}).get("P1810", [])
        ]
        priority = (
            claim["rank"] == "preferred",
            norm(name) in labels,
            any(norm(name) in s for s in labels),
            not any("vevo" in s or "topic" in s or "japan" in s for s in labels),
        )
        options.append((priority, value))
    return max(options, default=(None, None))[1]


def collect():
    load_dotenv(ROOT.parents[1] / ".env", encoding="utf-8-sig")
    day = BASE / str(datetime.now(UTC).date())
    day.mkdir(parents=True, exist_ok=True)
    calls = {"search": 0, "channels": 0}

    def api(path, method, **params):
        if path.exists():
            return json.loads(path.read_bytes())
        calls[method] += 1
        try:
            response = requests.get(
                "https://www.googleapis.com/youtube/v3/" + method,
                headers={"X-Goog-Api-Key": os.environ["YOUTUBE_API_KEY"]},
                params=params,
                timeout=30,
                allow_redirects=False,
            )
        except requests.RequestException:
            raise SystemExit(f"{method} transport error, attempted {calls}") from None
        if response.status_code != 200:
            raise SystemExit(f"{method} HTTP {response.status_code}, attempted {calls}")
        data = response.json()
        path.write_bytes(response.content)
        return data

    mp = BASE / "mapping.json"
    mapping = json.loads(mp.read_bytes()) if mp.exists() else {}
    seeds = json.loads((OLD / "snapshot.json").read_bytes())
    entities = wikidata()
    for a in seeds:
        q = a["qid"]
        if q in mapping:
            continue
        name = a["artist"]
        cid = candidate(entities[q], name)
        source = "P2397"
        if not cid:
            source = "search"
            query = "Saba Pivot rapper" if name == "Saba" else name + " official music"
            hits = api(
                BASE / (q + ".json"),
                "search",
                part="snippet",
                type="channel",
                maxResults=1,
                q=query,
            )["items"]
            if not hits:
                continue
            cid = hits[0]["id"]["channelId"]
            print(name, hits[0]["snippet"]["title"])
        assert re.fullmatch(PATTERN, cid)
        mapping[q] = {"id": cid, "source": source}
        save(mp, mapping)

    # Reviewed alternatives to stale labels, regional, and auto-generated channels.
    reviewed = {
        "BTS": ("UCLkAepWjdylmXSltofFvsYQ", "P2397"),
        "Kendrick Lamar": ("UC3lBXcrKFnFAFkfVk5WuKcQ", "P2397"),
        "Wizkid": ("UCE0-Bxu88d4bsGCv34zvtbA", "P2397"),
        "Cleo Sol": ("UCWidoOTxhIgG8zNW1iID_nQ", "handle"),
        "Sierra Ferrell": ("UCbjFZTjyAveA2dOTCmkZ3ng", "handle"),
        "Japanese Breakfast": ("UC7RgHJCaozoM7mdjmJmca4Q", "handle"),
        "Seventeen": ("UCfkXDY7vwkcJ8ddFGz8KusA", "handle"),
        "Mdou Moctar": ("UCpGx1YQ4KbGGBcOca3lr0gw", "search"),
        "Mammoth WVH": ("UCIzomCKpD_K71FGHvoljNFg", "search"),
    }
    for a in seeds:
        if a["artist"] in reviewed:
            cid, source = reviewed[a["artist"]]
            mapping[a["qid"]] = {"id": cid, "source": source}
    save(mp, mapping)
    channels = {}
    for path in day.glob("*.json"):
        if path.name != "stats.json":
            channels.update(
                {item["id"]: item for item in json.loads(path.read_bytes())["items"]}
            )
    ids = sorted({m["id"] for m in mapping.values()} - channels.keys())
    for i in range(0, len(ids), 50):
        batch = ",".join(ids[i : i + 50])
        raw = api(
            day / (sha256(batch.encode()).hexdigest() + ".json"),
            "channels",
            part="statistics,snippet",
            id=batch,
            maxResults=50,
            fields="items(id,snippet/title,statistics)",
        )
        channels.update({item["id"]: item for item in raw["items"]})
    result = {}
    for a in seeds:
        name = a["artist"]
        channel = mapping.get(a["qid"], {}).get("id")
        item = channels.get(channel, {})
        stats = item.get("statistics", {})
        title = item.get("snippet", {}).get("title", "")
        if norm(title) != norm(name):
            print(name, title, stats.get("viewCount"))
        result[name] = {
            "id": channel,
            "title": title,
            **{
                k: int(stats[k]) if k in stats else None
                for k in ("viewCount", "subscriberCount", "videoCount")
            },
        }
    save(day / "stats.json", result)
    print(len(mapping), sum(r["viewCount"] is not None for r in result.values()), calls)


if __name__ == "__main__":
    collect()
