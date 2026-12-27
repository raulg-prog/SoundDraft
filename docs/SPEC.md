# SoundDraft — Product Concept & Zero-Budget Development Plan
**Working title:** SoundDraft (not approved or trademark-checked) | **Status:** Pre-development

## 01 / Product Vision
Free-to-play fantasy sports experience for the entire music industry. Players run fictional record labels, draft real artists, set weekly lineups, and compete against friends using measurable real-world music activity.

- **Direction:** All music genres eligible (genres act like fantasy football positions). Target $0 incremental cash spending. No paid data subscriptions, no mandatory paid infrastructure, no real-money wagering in v1.
- **Core Loop:** Create/join private league -> live snake draft -> set starting lineup before Thursday 11:59 PM ET ("New Music Friday" lock) -> follow releases & breakout momentum -> earn weekly points -> bid fictional Label Budget (FAAB) on free agents or trade -> playoffs -> label championship.

### v1 League Rules (Updated)
- **League size:** 4–8 managers (expand to 12 after testing)
- **Draft:** Live snake draft; exclusive artist ownership per league
- **Season:** 8 regular-season weeks + 2 playoff weeks
- **Roster (9 total):** 5 core genre starters (`RAP`, `POP`, `RNB`, `RCK`, `ALT/EDM`), 1 `FLEX` (any eligible genre), 3 bench (`BN`). *Commissioners may swap or expand genre slots.*
- **Lineup Lock:** Weekly lock every Thursday at 11:59 PM ET ahead of New Music Friday releases.
- **Matchups:** Weekly head-to-head; bench scores do not count.
- **Transactions:** Weekly FAAB (Free Agent Acquisition Budget) waivers using fictional "Label Budget" + manager-to-manager trades.

## 02 / Genre Positions & Navigation
- **v1 Core Slots:** `RAP` (Hip-hop/rap), `POP` (Pop), `RNB` (R&B/soul), `RCK` (Rock/metal), `ALT/EDM` (Alternative/indie & Electronic/dance).
- **FLEX / Commissioner-Optional Slots:** `LAT` (Latin), `CTY` (Country), `KPOP` (K-pop), `WLD` (World/other).
- **Eligibility:** Artists may qualify for multiple positions but occupy only one slot. Eligibility is locked before each season.
- **Primary Tabs:** Home, Roster, Matchup, Artists, League.

## 03 / Free Data Strategy
- **ListenBrainz:** Listening counts & unique listeners (daily/incremental). Open data; watch for sample bias and thin-volume manipulation.
- **MusicBrainz:** Artist IDs (MBIDs), releases, credits (Core Data CC0 only; do NOT use CC BY-NC-SA genre tags).
- **Wikimedia Analytics:** Daily artist pageviews (interest proxy, not consumption).
- **Wikidata:** Identity links, genres, awards (CC0; verify event dates).
- **Excluded:** Spotify, YouTube, Billboard, Apple Music, Last.fm (do not scrape or use for scoring).

## 04 / Experimental Scoring (Test Model Only)
*Design goal: Reward verified New Music Friday releases and week-over-week breakout momentum so active scouting beats dormant legacy catalogs.*
- 100 eligible recorded listens: `1 pt`
- 100 unique weekly listeners: `2 pts`
- 5,000 Wikipedia pageviews: `1 pt`
- Internal genre chart: Top 100 (`5`), Top 10 (`10`), #1 (`20`) — highest only
- Verified release: Single (`5`), EP (`10`), Studio album (`20`) — deduplicated
- Verified featured appearance: `3 pts`
- Growth vs. prior 4-week mean (min baseline 100 listens & 50 unique listeners): 10–24% (`2`), 25–49% (`5`), 50–99% (`10`), 100–199% (`15`), 200%+ (`20`)
- **Integrity:** Test within-genre percentile scoring and capped/log-scaled listens vs. raw counts. Store source timestamps, scoring versions, and event IDs. Recompute deterministically; finalize after a 48-hour correction window. Missing data is `null`/unknown, never `0`.

## 05 / Zero-Dollar Architecture
- **Frontend:** Mobile-first React + TypeScript PWA (`vite-plugin-pwa`, Tailwind, shadcn/ui) hosted free on Cloudflare Pages/Workers.
- **Backend / Data:** Python collectors & scoring engine (GitHub Actions daily cron or local Docker) writing to Supabase PostgreSQL free tier.
- **Live Drafts:** Database-backed state with Supabase Realtime.

## 06 / Phase 0 Feasibility Gates (Must Pass Before App Dev)
Sample 100 artists across all 10 genres (established + emerging) with 8–12 weeks of historical observations:
1. >=90% of sampled artists mapped to stable MBIDs.
2. >=80% per genre have usable weekly observations.
3. Measure the **minimum unique listener floor** per genre on ListenBrainz to identify single-user looping/manipulation risk (especially in `CTY`, `LAT`, `KPOP`).
4. Daily data available within 48 hours on >=95% of observed days.
5. Repeat processing produces identical deterministic scores.
6. Zero paid or unapproved data dependencies.
