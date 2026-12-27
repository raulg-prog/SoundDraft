# Phase 0 v2 • Mainstream scoring feasibility

**Deezer mapping passed at 100/100 against a 95% target.** Every seed returned a distinct ID, a fan count and five numeric track ranks. Apple covered **11/100** artists across six genres. Use Deezer as the baseline and keep Apple as a bonus. Test synchronized weekly snapshots before adopting these weights.

## Coverage and leaders

The US feeds updated December 27, 2026 at 08:46 UTC. Both returned 100 distinct items. Deezer was collected in the same session. MusicBrainz and Wikipedia use December 14–20, the last complete week in the existing snapshot. These mixed dates make this a prototype, not a finalized weekly result.

Each genre has ten mapped artists. Chart columns count distinct artists, including named collaborators. Six artists appeared on both lists.

| Genre | Songs | Albums | Either | Leader | Apple | Deezer | Release | Wiki | Total | Runner-up |
|---|---:|---:|---:|---|---:|---:|---:|---:|---:|---|
| RAP | 1 | 2 | 2 | Drake | 30 | 37.78 | 0 | 6.97 | **74.75** | Eminem 48.14 |
| POP | 2 | 2 | 2 | Ariana Grande | 30 | 40 | 0 | 16.39 | **86.39** | Taylor Swift 60.04 |
| RNB | 2 | 2 | 3 | The Weeknd | 6 | 40 | 0 | 5.86 | **51.86** | SZA 42.39 |
| RCK | 0 | 0 | 0 | Queen | 0 | 40 | 0 | 5.03 | **45.03** | Linkin Park 39.46 |
| LAT | 1 | 2 | 2 | Bad Bunny | 12 | 35.56 | 0 | 4.13 | **51.68** | Shakira 39.57 |
| CTY | 1 | 1 | 1 | Dolly Parton | 0 | 37.78 | 0 | 14.71 | **52.49** | Morgan Wallen 51.78 |
| EDM | 0 | 0 | 0 | David Guetta | 0 | 37.78 | 5 | 1.46 | **44.24** | Calvin Harris 39.29 |
| ALT | 1 | 0 | 1 | Lana Del Rey | 6 | 33.33 | 0 | 7.49 | **46.82** | Radiohead 37.25 |
| KPOP | 0 | 0 | 0 | BTS | 0 | 40 | 0 | 9.48 | **49.48** | Blackpink 36.97 |
| WLD | 0 | 0 | 0 | Burna Boy | 0 | 40 | 0 | 1.04 | **41.04** | Tems 31.99 |
| **Total** | **8** | **9** | **11** | | | | | | | |

### Apple matches

Best ranks are shown as song / album. A dash means no credited appearance.

| Artist | Song | Album |
|---|---:|---:|
| Kendrick Lamar | — | 95 |
| Drake | 33 | 6 |
| Taylor Swift | 38 | 34 |
| Ariana Grande | 9 | 42 |
| The Weeknd | 57 | — |
| SZA | 92 | 49 |
| Frank Ocean | — | 54 |
| Bad Bunny | — | 30 |
| Karol G | 45 | 35 |
| Morgan Wallen | 37 | 13 |
| Lana Del Rey | 91 | — |

## Scoring v2.0

- **Apple, up to 30.** Match normalized artistName credits in the [songs](https://rss.marketingtools.apple.com/api/v2/us/music/most-played/100/songs.json) and [albums](https://rss.marketingtools.apple.com/api/v2/us/music/most-played/100/albums.json) feeds, splitting comma and ampersand collaborations. Ignore names mentioned only in titles. Use the best rank across both lists. Positions 1–10 earn 30, 11–25 earn 20, 26–50 earn 12 and 51–100 earn 6. Confirmed absence earns zero. An incomplete feed stops scoring.
- **Deezer, up to 40.** Search by seed name and prefer the largest fan count among normalized exact matches. Score fan count and mean rank of the five returned tracks separately. Each contributes 20 times its within-genre percentile, with average tied ranks and endpoints 0 and 1. Higher rank values earn more. Fans measure accumulated popularity, not growth.
- **Cached releases and views.** Count each eligible MusicBrainz group once per artist at 5/10/20 for single/EP/album. Only David Guetta qualified in this week. The original study used albums without secondary types as a studio proxy. Award one point per 5,000 English Wikipedia user views, capped at 20. Missing inputs keep the total unknown. Round only for display.

The cached Wikidata P2722 values agreed with 95 selected Deezer IDs. Four lacked a cached value. JID's selected profile 8409650 includes Surround Sound and Dance Now from The Forever Story, while Wikidata listed 8395892. Mammoth WVH was matched to Mammoth 112937382 after checking Mammoth II and Distance. Mapping coverage measures successful matches, not independently audited accuracy.

## Balance and next trial

Drake's 17 placements yield just one 30-point award. BTS scores 49.48 without a per-play multiplier. The model has no direct individual listen input. Aggregate data cannot rule out manipulation of upstream charts or ranks.

The strongest concern is cross-genre balance. Ariana Grande earned more than twice Burna Boy's total. Four genres had no chart exposure during this holiday snapshot. Test a 15-point Apple cap against 30 over eight synchronized weeks, including non-holiday weeks. Compare FLEX winners and emerging-artist representation. Dolly Parton led Morgan Wallen by just 0.70 points before display rounding, so aligning pageviews with the chart week matters.

## Reproduction

From pipeline/feasibility_v2, install requirements.txt in a Python 3.13 environment. Run python collect.py, python score.py and python -m unittest in order. The collector serializes requests at up to four per second with backoff. The ignored cache contains raw responses, request metadata and scores.json with all 100 IDs, ranks, chart entries and component scores. The scorer reads only local files including the original feasibility/snapshot.json for releases and views. Three tests passed, including identical repeated offline scoring.

For a fresh collection set SOUNDDRAFT_DATE to a new YYYY-MM-DD folder key for both commands. This labels the cache and cannot retrieve past charts. The historical release and view window remains fixed until a synchronized dataset is available.

