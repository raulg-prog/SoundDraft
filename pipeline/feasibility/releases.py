"""Date-bounded official MusicBrainz release groups, using only core fields."""

import json
import re
from datetime import UTC, datetime

import musicbrainzngs

from api import CACHE, MB, get, save
from score import BONUS


def search(batch):
    fields = musicbrainzngs.musicbrainz.VALID_SEARCH_FIELDS["release-group"]
    if not {"arid", "status"}.issubset(fields):
        raise ValueError("Unsupported MusicBrainz search fields")
    terms = " OR ".join("arid:" + r["mbid"] for r in batch)
    query = (
        f"({terms}) AND status:official AND firstreleasedate:[2026-09-28 TO 2026-12-20]"
    )
    found = {}
    offset = 0
    while True:
        for attempt in range(5):
            data = get(
                MB + "release-group", query=query, limit=100, offset=offset, fmt="json"
            )
            if "release-groups" in data:
                break
        else:
            raise RuntimeError("Incomplete MusicBrainz search")
        page = data["release-groups"]
        for group in page:
            found[group["id"]] = group
        offset += len(page)
        if offset >= data["count"]:
            assert len(found) == data["count"]
            return list(found.values())
        if not page:
            raise ValueError("Incomplete search page")


def events(mid, groups):
    for g in groups:
        day = g.get("first-release-date", "")
        kind = g.get("primary-type")
        if kind not in BONUS or g.get("secondary-types"):
            continue
        if len(day) != 10 or not "2026-09-28" <= day <= "2026-12-20":
            continue
        credit = g["artist-credit"]
        for i, artist in enumerate(credit):
            if artist["artist"]["id"] != mid:
                continue
            if i and re.search(
                r"\b(feat|ft|featuring)\b",
                credit[i - 1].get("joinphrase", ""),
                re.IGNORECASE,
            ):
                kind = "Feature"
            yield {"id": g["id"], "date": day, "title": g["title"], "kind": kind}
            break


def build():
    rows = json.loads((CACHE / "observations.json").read_bytes())
    for i in range(0, 100, 10):
        batch = rows[i : i + 10]
        groups = search(batch)
        print(batch[0]["genre"], len(groups))
        for r in batch:
            p = r.pop("listeners")
            r["weeks"] = {}
            if p:
                assert (
                    p["artist_mbid"] == r["mbid"]
                    and p["to_ts"] - p["from_ts"] == 604800
                )
                start = datetime.fromtimestamp(p["from_ts"], UTC)
                assert start.weekday() == 0 and start.hour == 0
                p["max_listens"] = max(
                    (l["listen_count"] for l in p.pop("listeners")), default=None
                )
                r["weeks"][str(start.date())] = p
            r["events"] = list(events(r["mbid"], groups))
    save(CACHE / "study.json", rows)
    # Compact, account-free copy for offline replay after a clean checkout.
    for a in rows:
        a.pop("description")
        a.pop("enwiki_candidate")
        if a["views"] is not None:
            a["views"] = [{k: v[k] for k in ("timestamp", "views")} for v in a["views"]]
    save(CACHE / "snapshot.json", rows)


if __name__ == "__main__":
    build()
