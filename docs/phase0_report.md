# SoundDraft Phase 0 feasibility report

**Hold Phase 1.** On December 27, 2026, the collector mapped all 100 artists and retrieved 12 weeks of Wikipedia and MusicBrainz history. ListenBrainz supplied one complete week for all 100 artists. The remaining 1,100 artist-weeks lack listens and distinct listeners, so no artist has the four prior weeks needed for growth.

## Exit gates

| Gate | Decision | Evidence |
|---|---|---|
| 1. At least 90% mapped | PASS | 100 distinct MBIDs, 100 English Wikipedia titles and 100 matching ListenBrainz identities. |
| 2. At least 80% usable weekly coverage per genre | FAIL | Every genre had 10/10 artists for December 14–20, but 0/10 with eight usable weeks. Each had 10/120 usable artist-weeks. |
| 3. Measure minimum unique listeners by genre | PASS | All ten minima measured for December 14–20. One week cannot establish a season-long floor. |
| 4. At least 95% of days available within 48 hours | FAIL | No contemporaneous first-availability observations. The timely fraction is unknown. Backfilled dates and latest update times cannot establish latency. |
| 5. Identical scores on repeat processing | FAIL | Two offline runs matched byte for byte across 1,200 rows and 100 numeric subtotals per variant. No complete growth-inclusive scores were available to validate. |
| 6. Zero paid or unapproved dependencies | PASS | Only Wikidata, MusicBrainz core fields, ListenBrainz and Wikimedia Analytics. Local Python, no paid services or MusicBrainz tags. |

FAIL includes insufficient evidence. There was no observed scoring mismatch or demonstrated provider outage.

## Coverage and concentration

The study covers September 28 through December 20, 2026, in 12 Monday–Sunday UTC weeks aligned to ListenBrainz. These boundaries differ from the Thursday ET lineup lock. Each genre has five established selections and five comparison acts from the [seed list](../pipeline/feasibility/seed_artists.csv). This is a purposive sample.

Weekly coverage requires listens, distinct listeners, seven daily pageviews and a completed release search. Listener statistics cover ten acts per genre in the one observed week. The final column gives the largest share of an artist's plays attributable to one listener in each genre. Concentration alone cannot establish manipulation.

| Genre | MBID | Weekly coverage | Release credits, 12 weeks | Min listeners | Median | Highest single-listener share |
|---|---:|---:|---:|---:|---:|---|
| RAP | 100% | 8.3% | 9 | 178 | 1,286 | Eminem 18.5% |
| POP | 100% | 8.3% | 1 | 127 | 2,208 | Holly Humberstone 20.9% |
| RNB | 100% | 8.3% | 7 | 93 | 871 | Cleo Sol 17.8% |
| RCK | 100% | 8.3% | 1 | 46 | 1,496.5 | Mammoth WVH 11.8% |
| LAT | 100% | 8.3% | 6 | 72 | 767 | Villano Antillano 25.5% |
| CTY | 100% | 8.3% | 7 | 15 | 183.5 | Morgan Wallen 50.5% |
| EDM | 100% | 8.3% | 10 | 204 | 1,222.5 | Skrillex 8.6% |
| ALT | 100% | 8.3% | 2 | 187 | 1,477.5 | Alvvays 31.2% |
| KPOP | 100% | 8.3% | 5 | 112 | 652 | Seventeen 18.6% |
| WLD | 100% | 8.3% | 3 | 21 | 94 | Seun Kuti 29.5% |

## December 14–20 leaders before growth

Each cell gives the leader and point subtotal. Growth and final scores remain null. Raw uses listens divided by 100. Percentile replaces that term with 0–100 points using average tied ranks within genre. Log uses 10 × log10(1 + listens/100). These alternative scales are experimental choices. All variants keep fractional listener and pageview points, release credits and the same chart ranked by listens. With ten acts, first earns 20 and everyone else earns 10. The top-100 tier cannot be evaluated.

| Genre | Raw | Percentile | Log |
|---|---|---|---|
| RAP | Kendrick Lamar 299.81 | Drake 190.87 | Kendrick Lamar 121.28 |
| POP | Taylor Swift 366.69 | Taylor Swift 203.73 | Taylor Swift 127.94 |
| RNB | The Weeknd 358.97 | The Weeknd 216.16 | The Weeknd 140.03 |
| RCK | Linkin Park 535.05 | Linkin Park 244.95 | Linkin Park 170.87 |
| LAT | Bad Bunny 191.52 | Bad Bunny 164.43 | Bad Bunny 85.50 |
| CTY | Morgan Wallen 83.29 | Morgan Wallen 134.81 | Dolly Parton 54.93 |
| EDM | Porter Robinson 113.29 | Porter Robinson 146.66 | David Guetta 74.20 |
| ALT | Radiohead 442.54 | Radiohead 228.66 | Radiohead 153.64 |
| KPOP | BTS 13,066.09 | BTS 163.46 | BTS 104.60 |
| WLD | Burna Boy 40.79 | Burna Boy 129.90 | Burna Boy 40.65 |

Percentiles changed one leader. Drake led Kendrick Lamar by 158 listens but trailed by 991 listeners. The percentile rank gap tipped the subtotal to Drake. A 20-point growth award could still change the percentile leaders in RAP, POP, CTY and EDM. The other six leads exceeded 20 points.

## Decisions for the next trial

1. **Keep CTY, LAT, KPOP and WLD optional.** Hailey Whitters had 15 listeners and 42 plays. One account supplied 2,448 of Morgan Wallen's 4,848 plays. LAT's smallest audience had 72 listeners, with one supplying 25.5% of plays. Flag artist-weeks below 50 listeners or above 20% single-account share for review. Test these thresholds before excluding any act, including in core genres.
2. **Test a 20-point ceiling on the listen percentile** alongside log scoring. BTS received 1,300,263 listens from 1,699 listeners, about 765 per listener. Its raw lead was 12,979.62 points. A bounded listen term gives a 20-point album or growth award meaningful weight. Also test removing the chart bonus to avoid rewarding rank twice.
3. **Capture 12 dated weekly snapshots**, four for baseline and eight for scoring. Key the rolling API cache by observation week before collecting prospectively. Separately poll daily inputs from day close through 48 hours, retain first-success timestamps and freeze corrected snapshots at 48 hours. Require at least 80 of 84 days to pass. If daily listening data remains unavailable through small requests, revisit the daily requirement before approving the feed.

## Collection and reproducibility

Wikidata P434 and English sitelinks supplied identities. Multiple IDs were resolved by credited name or reviewed selection. Wizkid's deprecated claim was replaced using the Nigerian artist's MusicBrainz core ID. Mammoth WVH maps to Mammoth (band). The [normalized snapshot](../pipeline/feasibility/snapshot.json) excludes listener names.

Wikimedia returned 8,400 distinct artist-days of English all-access user views. [MusicBrainz release-group searches](https://musicbrainz.org/doc/MusicBrainz_API/Search/ReleaseGroupSearch) required official status and an in-window first release date. Deduplication by artist and group left 51 credits across 50 groups, including 40 singles, three EPs, two albums and six explicit featured credits. Albums without secondary types serve as a studio proxy. The method omits secondary types and features visible only on tracks. Only David Guetta had an eligible release in the covered listening week.

The [ListenBrainz artist endpoint](https://listenbrainz.readthedocs.io/en/latest/users/api/statistics.html) supplied total_user_count and total_listen_count for the previous week. The top-listener list was used only for concentration. The [incremental archive](https://data.metabrainz.org/pub/musicbrainz/listenbrainz/incremental/) began December 13 at collection. The [full export](https://data.metabrainz.org/pub/musicbrainz/listenbrainz/fullexport/) listed 107 GiB compressed and 111 GiB Spark alternatives. A small metadata probe found no timestamp bounds in the sampled Parquet row group. The study stayed within the small-response limit and skipped bulk downloads.

From pipeline/feasibility with Python 3.13, run the following offline. The scorer prefers cache/snapshot.json and falls back to the included snapshot. Both copies matched at verification.

~~~powershell
python -m unittest
python score.py
python score.py
python -X utf8 summary.py
~~~

Model phase0-0.1.0 produced the same SHA-256 on both runs of cache/scores.json, aba44b49d35428b24c6664b95e1a06df475beb42afd4dfa4b84371a1b3b05c09. Four tests covered growth thresholds, ties, deduplication, nulls and week boundaries.

To rebuild from raw cache, install requirements.txt in a virtual environment and run collect.py then releases.py sequentially. Cache misses make live calls. The fixed study dates and rolling ListenBrainz endpoint mean a fresh live pull cannot reproduce this historical week. Raw bodies and metadata, including retrieval times, stay under ignored cache/. The clients share a serialized requests transport with the project User-Agent, at least 1.1 seconds between request starts and server cooldown handling.
