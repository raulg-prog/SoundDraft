# AGENTS.md — SoundDraft

## Project Overview
SoundDraft is a free-to-play, $0-budget Fantasy Music League web app (mobile-first PWA, later expandable to iOS/Android). Players manage fictional record labels, draft real artists across genre positions, and compete in weekly head-to-head matchups based on mainstream music chart activity, fan growth, releases, and public interest.

Full product rules and scoring specs live in `docs/SPEC.md`.

## Hard Guardrails (NEVER VIOLATE)
- **$0 Cash Budget & Zero Approval:** Use only free, public, no-approval endpoints. No paid APIs, no Chartmetric, no ListenBrainz, and no scraping Spotify/YouTube/Billboard.
- **Approved Data Sources:**
  - **Apple Music Public RSS Feeds:** Daily Top 100 Most-Played Songs & Albums (US/Global JSON).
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

## Current Phase: Phase 0 v2 (Mainstream Chart & Deezer Feasibility)
Do **NOT** scaffold `web/` yet. Validate Apple Music RSS + Deezer API coverage and scoring balance across our existing 100-artist seed list first.
