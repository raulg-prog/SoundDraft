import hashlib
import json
import time
from datetime import UTC, datetime
from pathlib import Path

import liblistenbrainz
import musicbrainzngs
import requests

ROOT = Path(__file__).resolve().parent
CACHE = ROOT / "cache"
CACHE.mkdir(exist_ok=True)
UA = "SoundDraft/0.1 (https://github.com/raulg-prog/SoundDraft)"
client = liblistenbrainz.ListenBrainz()
LB = client.api_base_url
MB = "https://" + musicbrainzngs.hostname + "/ws/2/"
WD = "https://www.wikidata.org/w/api.php"
WV = "https://wikimedia.org/api/rest_v1/metrics/pageviews/per-article/en.wikipedia/all-access/user/"
DUMPS = "https://data.metabrainz.org/pub/musicbrainz/listenbrainz/"
session = requests.Session()
session.headers.update({"User-Agent": UA})
next_call = time.monotonic() + 1.1


def save(path, data):
    temp = path.with_suffix(".tmp")
    temp.write_text(
        json.dumps(data, ensure_ascii=False, sort_keys=True), encoding="utf8"
    )
    temp.replace(path)


def fetch(url, **params):
    global next_call
    url = requests.Request("GET", url, params=params).prepare().url
    key = hashlib.sha256(url.encode()).hexdigest()
    meta = CACHE / (key + ".json")
    body = CACHE / (key + ".raw")
    if meta.exists() and json.loads(meta.read_text(encoding="utf8"))["status"] == 200:
        return body.read_bytes()
    time.sleep(max(0, next_call - time.monotonic()))
    if url.startswith(LB):
        client._wait_until_rate_limit()
    start = time.monotonic()
    try:
        r = session.get(url, timeout=30, allow_redirects=False)
    finally:
        next_call = max(start + 1.1, time.monotonic() + 0.05)
    if url.startswith(LB):
        client._update_rate_limit_variables(r)
    if meta.exists():
        old = key + "-" + str(time.time_ns())
        meta.rename(CACHE / (old + ".json"))
        body.rename(CACHE / (old + ".raw"))
    body.write_bytes(r.content)
    save(
        meta,
        {
            "url": url,
            "status": r.status_code,
            "headers": dict(r.headers),
            "retrieved": datetime.now(UTC).isoformat(),
        },
    )
    if "Retry-After" in r.headers and r.headers["Retry-After"].isdigit():
        next_call = max(next_call, time.monotonic() + int(r.headers["Retry-After"]) + 1)
    elif r.status_code == 429 or "Retry-After" in r.headers:
        raise RuntimeError("Stop and respect server cooldown: " + str(r.headers))
    if r.status_code != 200:
        print(r.status_code, url, r.content[:120])
        return None
    return r.content


def get(url, **params):
    raw = fetch(url, **params)
    return json.loads(raw) if raw else {}
