# AGENTS.md — SoundDraft

## Project Overview
SoundDraft is a free-to-play, $0-budget Fantasy Music League web app (mobile-first PWA, later expandable to iOS/Android). Players manage fictional record labels, draft real artists across genre positions, and compete in weekly head-to-head matchups based on real-world open music data.

Full product rules and scoring specs live in `docs/SPEC.md`.

## Hard Guardrails (NEVER VIOLATE)
- **$0 Cash Budget:** Do not introduce paid APIs, billing-enabled cloud services, paid database tiers, or paid hosting.
- **No Scraping / Restricted Sources:** Never scrape Spotify, YouTube, Billboard, Apple Music, or Last.fm. Never bypass rate limits or quotas.
- **Licensing Compliance:**
  - **MusicBrainz:** Use Core Data only (artist MBIDs, release groups, releases — CC0). Do NOT use MusicBrainz genre tags (CC BY-NC-SA 3.0).
  - **Genres & Identity Links:** Use Wikidata (CC0) or our locked internal genre table.
  - **ListenBrainz & MusicBrainz Rate Limits:** Strictly enforce ≤1 request/second and include a descriptive `User-Agent` header (e.g., `SoundDraft/0.1 (https://github.com/raulg-prog/SoundDraft)`).
- **Data Integrity:** Missing data is `null`/unknown, never `0`. All scoring runs must be deterministic and versioned.

## Repository Structure & Agent Ownership
- `pipeline/` — **[Owner: OpenAI Codex]** Python data ingestion, Phase 0 feasibility scripts, identity mapping, and scoring backtests.
- `supabase/` — **[Owner: OpenAI Codex]** PostgreSQL migrations, RLS policies, and schema definitions.
- `shared/` — **[Owner: OpenAI Codex]** Shared TypeScript types, genre enums, and scoring constants consumed by the frontend.
- `web/` — **[Owner: Google Antigravity]** Vite + React + TypeScript + Tailwind + shadcn/ui mobile-first PWA deployed to Cloudflare Pages/Workers.
- `docs/` — **[Shared, Read-Only unless asked]** Product specs, rights register, and Phase 0 reports.

*Rule:* Never modify files outside your assigned directories without explicit user approval.

## Current Phase: Phase 0 (Data Feasibility)
Do **NOT** scaffold `web/` or build UI features yet. The current goal is completing the Phase 0 feasibility study (100 artists across 10 genres, 8–12 weeks of history) and verifying all exit gates in `docs/SPEC.md`.