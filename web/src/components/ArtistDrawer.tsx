import {
  Disc3,
  ExternalLink,
  Globe,
  Headphones,
  Radio,
  Star,
  UserCheck,
  X,
  Youtube,
} from "lucide-react";
import { SCORING_VERSION } from "@shared/types";
import { COMPONENT_COLORS, type LeagueTeam } from "@/lib/constants";
import {
  GENRE_META,
  SNAPSHOT,
  describeApplePlacement,
  estimateWeeklyWikiViews,
  formatCompactNumber,
  formatFullDate,
  formatPts,
  formatShortDate,
  type ArtistRecord,
} from "@/lib/data";
import { GenreBadge } from "./GenreBadge";
import { ScoreBar } from "./ScoreBar";

interface ArtistDrawerProps {
  artist: ArtistRecord | null;
  onClose: () => void;
  owner: LeagueTeam | null;
  isDrafting: boolean;
  isUserTurn: boolean;
  isDrafted: boolean;
  isQueued: boolean;
  onDraft?: (artistId: string) => void;
  onToggleQueue?: (artistId: string) => void;
}

export function ArtistDrawer({
  artist,
  onClose,
  owner,
  isDrafting,
  isUserTurn,
  isDrafted,
  isQueued,
  onDraft,
  onToggleQueue,
}: ArtistDrawerProps) {
  if (!artist) return null;

  const sc = artist.score;
  const genreMeta = GENRE_META[artist.primary_genre];
  const hasUnknown = !sc || sc.total_pts === null;

  const ytSublabel =
    sc?.youtube_views === null || sc?.youtube_views === undefined
      ? "Channel views unavailable"
      : [
          `${formatCompactNumber(sc.youtube_views)} views`,
          sc.youtube_subscribers !== null ? `${formatCompactNumber(sc.youtube_subscribers)} subs` : null,
          sc.youtube_videos !== null ? `${formatCompactNumber(sc.youtube_videos)} videos` : null,
        ]
          .filter(Boolean)
          .join(" · ");

  const ytRule =
    sc?.delta_views !== null && sc?.delta_views !== undefined
      ? `7-day view delta (${formatCompactNumber(sc.delta_views)}) percentile within ${artist.primary_genre}.`
      : `Within-genre percentile of baseline channel views (${SNAPSHOT.youtube_basis}). Switches to 7-day deltas when paired snapshots exist.`;

  const components = [
    {
      id: "apple",
      label: "Apple Music US",
      sublabel: describeApplePlacement(sc?.apple_pts ?? null),
      rule: "Top 100 songs & albums, highest placement only. 1–10: 15 · 11–25: 10 · 26–50: 6 · 51–100: 3.",
      value: sc?.apple_pts ?? null,
      max: 15,
      icon: Radio,
      color: COMPONENT_COLORS.apple,
    },
    {
      id: "deezer",
      label: "Deezer Genre Percentile",
      sublabel: `Within ${artist.primary_genre} (${artist.genreCount} artists)`,
      rule: "20× fan-count percentile + 20× mean top-5 track rank percentile (avg tied ranks).",
      value: sc?.deezer_pts ?? null,
      max: 40,
      icon: Headphones,
      color: COMPONENT_COLORS.deezer,
    },
    {
      id: "release",
      label: "MusicBrainz Releases",
      sublabel:
        sc?.release_pts === null
          ? "Unknown"
          : (sc?.release_pts ?? 0) > 0
            ? "New release group credited"
            : "No eligible release this window",
      rule: "Deduplicated by release group per artist: Single 5 · EP 10 · Album 20.",
      value: sc?.release_pts ?? null,
      max: 20,
      icon: Disc3,
      color: COMPONENT_COLORS.release,
    },
    {
      id: "youtube",
      label: "YouTube Channel Stats",
      sublabel: ytSublabel,
      rule: ytRule,
      value: sc?.youtube_pts ?? null,
      max: 20,
      icon: Youtube,
      color: COMPONENT_COLORS.youtube,
    },
    {
      id: "wiki",
      label: "Wikimedia Pageviews",
      sublabel: estimateWeeklyWikiViews(sc?.wiki_pts ?? null),
      rule: "1 pt per 5,000 English Wikipedia weekly user views, prorated and capped at 20.",
      value: sc?.wiki_pts ?? null,
      max: 20,
      icon: Globe,
      color: COMPONENT_COLORS.wiki,
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <button
        type="button"
        aria-label="Close artist detail"
        onClick={onClose}
        className="absolute inset-0 bg-black/65 backdrop-blur-[2px] transition-opacity"
      />

      {/* Drawer Panel */}
      <aside className="animate-slide-in-right relative z-10 flex h-full w-full max-w-[460px] flex-col border-l border-white/10 bg-[#111115] shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-white/[0.08] px-6 py-5">
          <div className="min-w-0">
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <GenreBadge genre={artist.primary_genre} size="md" showDot />
              <span className="text-xs font-medium text-zinc-400">{genreMeta.name}</span>
              {artist.overallRank && (
                <span className="rounded-md bg-white/[0.06] px-2 py-0.5 font-mono text-[11px] font-semibold text-zinc-300 tabular-nums">
                  #{artist.overallRank} OVR
                </span>
              )}
              {artist.genreRank && (
                <span className="rounded-md bg-white/[0.06] px-2 py-0.5 font-mono text-[11px] font-semibold text-zinc-300 tabular-nums">
                  #{artist.genreRank} {artist.primary_genre}
                </span>
              )}
            </div>
            <h2 className="truncate text-2xl font-bold tracking-tight text-white">
              {artist.name}
            </h2>
            <div className="mt-2 flex items-center gap-2 text-xs">
              {owner ? (
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-medium ${
                    owner.is_user
                      ? "border-emerald-500/30 bg-emerald-500/12 text-emerald-300"
                      : "border-white/10 bg-white/[0.06] text-zinc-300"
                  }`}
                >
                  <UserCheck className="h-3.5 w-3.5" />
                  {owner.is_user ? `Your Label · ${owner.label_name}` : owner.label_name}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/20 bg-emerald-500/8 px-2.5 py-0.5 font-medium text-emerald-400">
                  Free Agent
                </span>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-white/10 bg-white/[0.04] p-2 text-zinc-400 transition-colors hover:bg-white/[0.09] hover:text-white"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {/* Total Score Hero */}
          <div className="rounded-2xl border border-white/[0.08] bg-gradient-to-br from-white/[0.05] to-white/[0.02] p-5">
            <div className="flex items-end justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                  <span>Weekly Score</span>
                  <span className="rounded border border-white/10 bg-white/[0.05] px-1.5 py-0.5 font-mono text-[10px] text-zinc-300">
                    {sc?.scoring_version ?? SCORING_VERSION}
                  </span>
                  {sc?.status && (
                    <span className="rounded border border-amber-500/25 bg-amber-500/10 px-1.5 py-0.5 font-mono text-[10px] text-amber-300">
                      {sc.status}
                    </span>
                  )}
                </div>
                <div className="mt-1 flex items-baseline gap-2">
                  <span className="font-mono text-4xl font-bold tracking-tight text-white tabular-nums">
                    {hasUnknown ? "—" : formatPts(sc.total_pts)}
                  </span>
                  <span className="text-sm font-medium text-zinc-400">
                    {hasUnknown ? "Unknown" : "pts"}
                  </span>
                </div>
              </div>
              <div className="text-right text-[11px] leading-relaxed text-zinc-500">
                <div>Charts/Deezer: {formatShortDate(SNAPSHOT.charts_and_deezer)}</div>
                {SNAPSHOT.youtube && (
                  <div>
                    YouTube: {formatShortDate(SNAPSHOT.youtube)} · {SNAPSHOT.youtube_basis}
                  </div>
                )}
                <div>
                  Rel/Wiki: {formatShortDate(SNAPSHOT.releases_and_views[0])}–
                  {formatShortDate(SNAPSHOT.releases_and_views[1])}
                </div>
              </div>
            </div>

            <div className="mt-4">
              <ScoreBar
                apple={sc?.apple_pts ?? null}
                deezer={sc?.deezer_pts ?? null}
                release={sc?.release_pts ?? null}
                youtube={sc?.youtube_pts ?? null}
                wiki={sc?.wiki_pts ?? null}
                maxScale={95}
                height="lg"
              />
              <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-zinc-400">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-rose-400" />
                  Apple
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-violet-400" />
                  Deezer
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-emerald-400" />
                  Release
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-amber-400" />
                  YouTube
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-sky-400" />
                  Wiki
                </span>
              </div>
            </div>

            {hasUnknown && (
              <p className="mt-3 rounded-lg border border-amber-500/20 bg-amber-500/8 px-3 py-2 text-xs text-amber-200/90">
                Missing component data keeps the total unknown (`null`), never `0`.
              </p>
            )}
          </div>

          {/* 5 Component Cards */}
          <div className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
              {SCORING_VERSION} Component Breakdown
            </h3>
            {components.map((comp) => {
              const Icon = comp.icon;
              const pct =
                comp.value === null
                  ? 0
                  : Math.min(100, Math.max(0, (comp.value / comp.max) * 100));

              return (
                <div
                  key={comp.id}
                  className="rounded-xl border border-white/[0.07] bg-white/[0.025] p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div className={`mt-0.5 rounded-lg border p-2 ${comp.color.soft} ${comp.color.border}`}>
                        <Icon className={`h-4 w-4 ${comp.color.text}`} />
                      </div>
                      <div>
                        <div className="text-sm font-semibold text-zinc-100">
                          {comp.label}
                        </div>
                        <div className="text-xs text-zinc-400">{comp.sublabel}</div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className={`font-mono text-lg font-bold tabular-nums ${comp.color.text}`}>
                        {formatPts(comp.value)}
                      </div>
                      <div className="font-mono text-[10px] text-zinc-500 tabular-nums">
                        {comp.id === "release" ? "5 / 10 / 20" : `/ ${comp.max}`}
                      </div>
                    </div>
                  </div>
                  <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
                    <div
                      className={`${comp.color.bg} h-full rounded-full transition-all duration-300`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <p className="mt-2 text-[11px] leading-relaxed text-zinc-500">
                    {comp.rule}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Identifiers & Data Sources */}
          <div className="space-y-2.5 border-t border-white/[0.08] pt-5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
              Verified Source IDs
            </h3>
            <div className="grid grid-cols-1 gap-2 text-xs">
              <div className="flex items-center justify-between gap-3 rounded-lg bg-white/[0.03] px-3 py-2">
                <span className="text-zinc-400 shrink-0">YouTube Channel</span>
                {artist.youtube_channel_id ? (
                  <a
                    href={`https://www.youtube.com/channel/${artist.youtube_channel_id}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-mono text-[11px] text-amber-300 hover:text-amber-200 truncate"
                  >
                    <span className="truncate">{artist.youtube_channel_id}</span>
                    <ExternalLink className="h-3 w-3 shrink-0" />
                  </a>
                ) : (
                  <span className="font-mono text-zinc-500">—</span>
                )}
              </div>
              <div className="flex items-center justify-between rounded-lg bg-white/[0.03] px-3 py-2">
                <span className="text-zinc-400">Deezer ID</span>
                {artist.deezer_id ? (
                  <a
                    href={`https://www.deezer.com/artist/${artist.deezer_id}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-mono text-violet-300 hover:text-violet-200"
                  >
                    {artist.deezer_id}
                    <ExternalLink className="h-3 w-3" />
                  </a>
                ) : (
                  <span className="font-mono text-zinc-500">—</span>
                )}
              </div>
              <div className="flex items-center justify-between rounded-lg bg-white/[0.03] px-3 py-2">
                <span className="text-zinc-400">Wikipedia Slug</span>
                {artist.wiki_slug ? (
                  <a
                    href={`https://en.wikipedia.org/wiki/${encodeURIComponent(artist.wiki_slug)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-mono text-sky-300 hover:text-sky-200 truncate max-w-[240px]"
                  >
                    <span className="truncate">{artist.wiki_slug}</span>
                    <ExternalLink className="h-3 w-3 shrink-0" />
                  </a>
                ) : (
                  <span className="font-mono text-zinc-500">—</span>
                )}
              </div>
              <div className="flex items-center justify-between gap-3 rounded-lg bg-white/[0.03] px-3 py-2">
                <span className="text-zinc-400 shrink-0">MusicBrainz MBID</span>
                {artist.mbid ? (
                  <a
                    href={`https://musicbrainz.org/artist/${artist.mbid}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-mono text-[11px] text-emerald-300 hover:text-emerald-200 truncate"
                  >
                    <span className="truncate">{artist.mbid.slice(0, 18)}…</span>
                    <ExternalLink className="h-3 w-3 shrink-0" />
                  </a>
                ) : (
                  <span className="font-mono text-zinc-500">—</span>
                )}
              </div>
            </div>
            <p className="text-[11px] text-zinc-500">
              Snapshot generated from {formatFullDate(SNAPSHOT.charts_and_deezer)} feeds.
              Eligible slots: {artist.eligible_genres.join(", ")} ·{" "}
              {artist.eligible_genres.includes("ALT") || artist.eligible_genres.includes("EDM")
                ? "ALT/EDM · "
                : ""}
              FLEX · BN.
            </p>
          </div>
        </div>

        {/* Optional Draft Actions Footer */}
        {isDrafting && !isDrafted && (onDraft || onToggleQueue) && (
          <div className="flex items-center gap-3 border-t border-white/[0.08] bg-[#0d0d11] px-6 py-4">
            {onToggleQueue && (
              <button
                type="button"
                onClick={() => onToggleQueue(artist.id)}
                className={`inline-flex flex-1 items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition-colors ${
                  isQueued
                    ? "border-amber-500/35 bg-amber-500/15 text-amber-300 hover:bg-amber-500/20"
                    : "border-white/10 bg-white/[0.05] text-zinc-200 hover:bg-white/[0.09]"
                }`}
              >
                <Star className={`h-4 w-4 ${isQueued ? "fill-amber-300" : ""}`} />
                {isQueued ? "Queued" : "Add to Queue"}
              </button>
            )}
            {onDraft && (
              <button
                type="button"
                disabled={!isUserTurn}
                onClick={() => {
                  onDraft(artist.id);
                  onClose();
                }}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-zinc-950 transition-colors hover:bg-emerald-400 disabled:cursor-not-allowed disabled:bg-white/10 disabled:text-zinc-500"
              >
                {isUserTurn ? "Draft Artist" : "Wait Your Turn"}
              </button>
            )}
          </div>
        )}
      </aside>
    </div>
  );
}
