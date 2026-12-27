# AGENTS.md — SoundDraft

## Project Overview
SoundDraft is a free-to-play, $0-budget Fantasy Music League web app (mobile-first PWA, later expandable to iOS/Android). Players manage fictional record labels, draft real artists across genre positions, and compete in weekly head-to-head matchups based on mainstream music chart activity, fan growth, releases, and public interest.

Full product rules and scoring specs live in `docs/SPEC.md`.

## Hard Guardrails (NEVER VIOLATE)
- **$0 Cash Budget & Zero Approval:** Use only free, public, no-approval endpoints. No paid APIs, no Chartmetric, no ListenBrainz, and no scraping Spotify/YouTube/Billboard.
- **Approved Data Sources:**
  - **Apple Music Public RSS Feeds:** Daily Top 100 Most-Played Songs & Albums (US/Global JSON).
  - **YouTube Data API v3:** Official API only. Default 10,000 units/day for regular endpoints and a separate 100-call/day search.list bucket. Use cached Wikidata P2397 first, batch statistics, and keep the API key server-side.
  - **Deezer Public API (`https://api.deezer.com`):** Artist fan counts (`nb_fan`), top track popularity ranks, and global charts (respect rate limits: <=50 req / 5 sec).
  - **MusicBrainz Core Data (CC0 only):** Artist MBIDs, release groups, releases. Do NOT use MusicBrainz genre tags.
  - **Wikimedia Analytics & Wikidata (CC0):** Daily artist pageviews and identity links.
- **Data Integrity:** Missing data is `null`/unknown, never `0`. Cache raw API responses locally so scoring runs are 100% deterministic.

## Repository Structure & Agent Ownership
- `pipeline/` — **[Owner: OpenAI Codex]** Python data ingestion, feasibility scripts, and scoring engine.
- `supabase/` — **[Owner: OpenAI Codex]** PostgreSQL migrations, RLS policies, and schema definitions.
- `shared/` — **[Owner: OpenAI Codex]** Shared TypeScript types, genre enums, and scoring constants.
- `web/` — **[Owner: Google Antigravity]** Vite + React + TypeScript + Tailwind + shadcn/ui mobile-first PWA deployed to Cloudflare Pages/Workers.
- `docs/` — **[Shared, Read-Only unless asked]** Product specs and Phase 0 reports.

*Rule:* Never modify files outside your assigned directories without explicit user approval.

## Current Phase: Phase 1 & 2 (Schema & Shared Types)
Build the Supabase schema and shared frontend contracts. Leave web/ untouched until requested.

## Locked Scoring v2.2
- Apple Music US Top 100 songs and albums, highest placement only across both feeds. Ranks 1–10 earn 15 points, 11–25 earn 10, 26–50 earn 6 and 51–100 earn 3. Maximum 15.
- Deezer awards up to 40 points. Within each genre, award 20 times the fan-count percentile plus 20 times the percentile of mean top-five track rank, using fractional percentiles and average tied ranks.
- MusicBrainz awards 5 per single, 10 per EP and 20 per album, deduplicated by release group per artist.
- Wikimedia awards 1 point per 5,000 weekly pageviews, prorated and capped at 20.
- YouTube awards up to 20 points by within-genre percentile of baseline channel views, switching to seven-day view deltas when paired snapshots exist.
- Sum all five components. Missing components leave the total unknown. This version supersedes earlier experimental scoring in docs/SPEC.md.

