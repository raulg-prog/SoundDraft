import csv
from urllib.parse import quote
from uuid import UUID

from api import CACHE, LB, MB, ROOT, WD, WV, get, save

rows = list(csv.DictReader((ROOT / "seed_artists.csv").open(encoding="utf8")))
assert len(rows) == len({r["artist"] for r in rows}) == 100


def identities():
    for i in range(0, 100, 10):
        batch = rows[i : i + 10]
        titles = "|".join(r["enwiki_candidate"] for r in batch)
        entities = get(
            WD,
            action="wbgetentities",
            sites="enwiki",
            titles=titles,
            props="claims|sitelinks|descriptions",
            sitefilter="enwiki",
            languages="en",
            format="json",
        )["entities"]
        for e in entities.values():
            slug = (
                e.get("sitelinks", {})
                .get("enwiki", {})
                .get("title", "")
                .replace(" ", "_")
            )
            ids = {
                c["mainsnak"]["datavalue"]["value"]
                for c in e.get("claims", {}).get("P434", [])
                if c["rank"] != "deprecated" and "datavalue" in c["mainsnak"]
            }
            if e.get("id") == "Q16233663":
                # Deprecated P434. Reviewed Nigerian artist MBID in core search.
                results = get(
                    MB + "artist", query='artist:"Wizkid"', fmt="json", limit=4
                )
                ids = {
                    x["id"]
                    for x in results["artists"]
                    if x["id"] == "efc5d365-a448-4e2f-9b5f-4a7c84be725c"
                }
            if e.get("id") == "Q3111214":
                ids &= {"02e5d1fe-db84-450d-b58f-b4f5a34a7a35"}
            if len(ids) > 1:
                ids &= {
                    c["mainsnak"]["datavalue"]["value"]
                    for c in e["claims"]["P434"]
                    for v in c.get("qualifiers", {}).get("P1810", [])
                    if v["datavalue"]["value"].split(" (")[0].lower()
                    == slug.replace("_", " ").split(" (")[0].lower()
                }
            for row in batch:
                if row["enwiki_candidate"] == slug and len(ids) == 1:
                    row.update(
                        slug=slug,
                        mbid=str(UUID(ids.pop())),
                        qid=e["id"],
                        description=e["descriptions"]["en"]["value"],
                    )
        print(i, [r["artist"] for r in batch if "mbid" not in r])
    assert len({r["mbid"] for r in rows}) == 100
    save(CACHE / "artists.json", rows)


def collect():
    identities()
    for source in ["listeners", "views"]:
        for r in rows:
            if not r.get("mbid"):
                continue
            mid = r["mbid"]
            if source == "listeners":
                r[source] = get(
                    LB + "/1/stats/artist/" + mid + "/listeners", range="week"
                ).get("payload")
            elif source == "views":
                r[source] = get(
                    WV + quote(r["slug"], safe="") + "/daily/2026092800/2026122000"
                ).get("items")

            save(CACHE / "observations.json", rows)
        print(source, sum(bool(r.get(source)) for r in rows))


if __name__ == "__main__":
    collect()
