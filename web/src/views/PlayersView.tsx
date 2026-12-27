import { useMemo, useState } from "react";
import { SCORING_VERSION, type Genre } from "@shared/types";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Radio,
  Search,
  Sparkles,
  Trophy,
  Users,
  X,
} from "lucide-react";
import { GenreBadge } from "@/components/GenreBadge";
import { ScoreBar } from "@/components/ScoreBar";
import { DISPLAY_GENRES, type LeagueTeam } from "@/lib/constants";
import {
  ARTISTS,
  compareNullableNumber,
  formatPts,
  type ArtistRecord,
} from "@/lib/data";

type SortKey = "total" | "apple" | "deezer" | "release" | "youtube" | "wiki" | "name";
type OwnershipFilter = "all" | "free" | "rostered" | "mine";

interface PlayersViewProps {
  ownerByArtistId: Map<string, LeagueTeam>;
  onSelectArtist: (artistId: string) => void;
  hasDrafted: boolean;
}

export function PlayersView({
  ownerByArtistId,
  onSelectArtist,
  hasDrafted,
}: PlayersViewProps) {
  const [search, setSearch] = useState("");
  const [genreFilter, setGenreFilter] = useState<Genre | "ALL">("ALL");
  const [ownershipFilter, setOwnershipFilter] = useState<OwnershipFilter>("all");
  const [sortKey, setSortKey] = useState<SortKey>("total");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");

  const stats = useMemo(() => {
    const scored = ARTISTS.filter((a) => a.score?.total_pts !== null && a.score?.total_pts !== undefined);
    const totalSum = scored.reduce((acc, a) => acc + (a.score!.total_pts as number), 0);
    const topArtist = [...scored].sort(
      (a, b) => (b.score!.total_pts as number) - (a.score!.total_pts as number)
    )[0];
    const chartingCount = ARTISTS.filter((a) => (a.score?.apple_pts ?? 0) > 0).length;
    const freeAgentCount = ARTISTS.filter((a) => !ownerByArtistId.has(a.id)).length;
    return {
      totalArtists: ARTISTS.length,
      freeAgentCount,
      chartingCount,
      avgScore: scored.length > 0 ? totalSum / scored.length : null,
      topArtist,
    };
  }, [ownerByArtistId]);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === "desc" ? "asc" : "desc"));
    } else {
      setSortKey(key);
      setSortDir(key === "name" ? "asc" : "desc");
    }
  };

  const filteredArtists = useMemo(() => {
    const q = search.trim().toLowerCase();

    return ARTISTS.filter((artist) => {
      if (genreFilter !== "ALL" && artist.primary_genre !== genreFilter) return false;
      if (q && !artist.name.toLowerCase().includes(q) && !artist.primary_genre.toLowerCase().includes(q)) {
        return false;
      }

      const owner = ownerByArtistId.get(artist.id);
      if (ownershipFilter === "free" && owner) return false;
      if (ownershipFilter === "rostered" && !owner) return false;
      if (ownershipFilter === "mine" && (!owner || !owner.is_user)) return false;

      return true;
    }).sort((a: ArtistRecord, b: ArtistRecord) => {
      let cmp = 0;
      switch (sortKey) {
        case "total":
          cmp = compareNullableNumber(a.score?.total_pts, b.score?.total_pts, sortDir);
          break;
        case "apple":
          cmp = compareNullableNumber(a.score?.apple_pts, b.score?.apple_pts, sortDir);
          break;
        case "deezer":
          cmp = compareNullableNumber(a.score?.deezer_pts, b.score?.deezer_pts, sortDir);
          break;
        case "release":
          cmp = compareNullableNumber(a.score?.release_pts, b.score?.release_pts, sortDir);
          break;
        case "youtube":
          cmp = compareNullableNumber(a.score?.youtube_pts, b.score?.youtube_pts, sortDir);
          break;
        case "wiki":
          cmp = compareNullableNumber(a.score?.wiki_pts, b.score?.wiki_pts, sortDir);
          break;
        case "name":
          cmp = sortDir === "asc" ? a.name.localeCompare(b.name) : b.name.localeCompare(a.name);
          break;
      }
      return cmp !== 0 ? cmp : a.name.localeCompare(b.name);
    });
  }, [search, genreFilter, ownershipFilter, sortKey, sortDir, ownerByArtistId]);

  const renderSortIcon = (key: SortKey) => {
    if (sortKey !== key) return <ArrowUpDown className="h-3.5 w-3.5 text-zinc-600" />;
    return sortDir === "desc" ? (
      <ArrowDown className="h-3.5 w-3.5 text-emerald-400" />
    ) : (
      <ArrowUp className="h-3.5 w-3.5 text-emerald-400" />
    );
  };

  return (
    <div className="space-y-6 animate-fade-in-up">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            Players &amp; Free Agents
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Browse all 100 real artists across 10 genres scored with locked{" "}
            <span className="font-mono text-zinc-200">{SCORING_VERSION}</span> metrics. Click any artist
            for the full breakdown.
          </p>
        </div>

        {/* Component Legend */}
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-white/[0.07] bg-white/[0.03] px-3.5 py-2 text-[11px] font-medium text-zinc-300">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-rose-400" />
            Apple (15)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-violet-400" />
            Deezer (40)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            Release (5–20)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-amber-400" />
            YouTube (20)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-sky-400" />
            Wiki (20)
          </span>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-2xl border border-white/[0.07] bg-[#111116] p-4">
          <div className="flex items-center justify-between text-xs font-medium text-zinc-400">
            <span>Free Agents</span>
            <Users className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="mt-2 font-mono text-2xl font-bold text-white tabular-nums">
            {stats.freeAgentCount}
            <span className="ml-1.5 text-xs font-normal text-zinc-500">/ {stats.totalArtists}</span>
          </div>
        </div>
        <div className="rounded-2xl border border-white/[0.07] bg-[#111116] p-4">
          <div className="flex items-center justify-between text-xs font-medium text-zinc-400">
            <span>Top Scorer</span>
            <Trophy className="h-4 w-4 text-amber-400" />
          </div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="truncate text-base font-bold text-white">
              {stats.topArtist?.name ?? "—"}
            </span>
            <span className="font-mono text-lg font-bold text-amber-300 tabular-nums">
              {formatPts(stats.topArtist?.score?.total_pts)}
            </span>
          </div>
        </div>
        <div className="rounded-2xl border border-white/[0.07] bg-[#111116] p-4">
          <div className="flex items-center justify-between text-xs font-medium text-zinc-400">
            <span>Apple Charting</span>
            <Radio className="h-4 w-4 text-rose-400" />
          </div>
          <div className="mt-2 font-mono text-2xl font-bold text-white tabular-nums">
            {stats.chartingCount}
            <span className="ml-1.5 text-xs font-normal text-zinc-500">artists</span>
          </div>
        </div>
        <div className="rounded-2xl border border-white/[0.07] bg-[#111116] p-4">
          <div className="flex items-center justify-between text-xs font-medium text-zinc-400">
            <span>Pool Avg Score</span>
            <Sparkles className="h-4 w-4 text-violet-400" />
          </div>
          <div className="mt-2 font-mono text-2xl font-bold text-white tabular-nums">
            {formatPts(stats.avgScore)}
            <span className="ml-1.5 text-xs font-normal text-zinc-500">pts</span>
          </div>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="rounded-2xl border border-white/[0.07] bg-[#111116] p-4 space-y-3.5">
        <div className="flex flex-wrap items-center gap-3">
          {/* Search Input */}
          <div className="relative min-w-[240px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search artists by name or genre…"
              className="w-full rounded-xl border border-white/10 bg-[#09090d] py-2 pl-9 pr-9 text-sm text-white placeholder-zinc-500 outline-none transition-colors focus:border-emerald-500/50"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-zinc-500 hover:text-white"
                aria-label="Clear search"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* Ownership Segmented Control */}
          {hasDrafted && (
            <div className="flex items-center rounded-xl border border-white/10 bg-[#09090d] p-1 text-xs font-medium">
              {(
                [
                  { id: "all", label: "All" },
                  { id: "free", label: "Free Agents" },
                  { id: "rostered", label: "Rostered" },
                  { id: "mine", label: "My Label" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setOwnershipFilter(opt.id)}
                  className={`rounded-lg px-3 py-1.5 transition-colors ${
                    ownershipFilter === opt.id
                      ? "bg-white/12 text-white"
                      : "text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}

          <div className="text-xs font-medium text-zinc-500 tabular-nums">
            Showing <span className="text-zinc-200">{filteredArtists.length}</span> artists
          </div>
        </div>

        {/* Genre Pills */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setGenreFilter("ALL")}
            className={`rounded-lg border px-2.5 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider transition-colors ${
              genreFilter === "ALL"
                ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                : "border-white/[0.08] bg-white/[0.02] text-zinc-400 hover:bg-white/[0.06] hover:text-zinc-200"
            }`}
          >
            All (100)
          </button>
          {DISPLAY_GENRES.map((genre) => {
            const active = genreFilter === genre;
            return (
              <button
                key={genre}
                type="button"
                onClick={() => setGenreFilter(active ? "ALL" : genre)}
                className={`rounded-lg border px-2.5 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider transition-colors ${
                  active
                    ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                    : "border-white/[0.08] bg-white/[0.02] text-zinc-400 hover:bg-white/[0.06] hover:text-zinc-200"
                }`}
              >
                {genre}
              </button>
            );
          })}
        </div>
      </div>

      {/* Data Table */}
      <div className="overflow-hidden rounded-2xl border border-white/[0.07] bg-[#111116]">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[940px] border-collapse text-left">
            <thead>
              <tr className="border-b border-white/[0.07] bg-white/[0.02] text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                <th className="w-14 px-4 py-3 text-center">#</th>
                <th className="px-4 py-3">
                  <button
                    type="button"
                    onClick={() => handleSort("name")}
                    className="inline-flex items-center gap-1.5 hover:text-white"
                  >
                    Artist {renderSortIcon("name")}
                  </button>
                </th>
                <th className="w-24 px-3 py-3">Genre</th>
                <th className="w-36 px-3 py-3">Status</th>
                <th className="w-40 px-3 py-3">Mix</th>
                <th className="w-24 px-3 py-3 text-right">
                  <button
                    type="button"
                    onClick={() => handleSort("apple")}
                    className="ml-auto inline-flex items-center gap-1 hover:text-rose-300"
                  >
                    Apple {renderSortIcon("apple")}
                  </button>
                </th>
                <th className="w-24 px-3 py-3 text-right">
                  <button
                    type="button"
                    onClick={() => handleSort("deezer")}
                    className="ml-auto inline-flex items-center gap-1 hover:text-violet-300"
                  >
                    Deezer {renderSortIcon("deezer")}
                  </button>
                </th>
                <th className="w-24 px-3 py-3 text-right">
                  <button
                    type="button"
                    onClick={() => handleSort("release")}
                    className="ml-auto inline-flex items-center gap-1 hover:text-emerald-300"
                  >
                    Release {renderSortIcon("release")}
                  </button>
                </th>
                <th className="w-24 px-3 py-3 text-right">
                  <button
                    type="button"
                    onClick={() => handleSort("youtube")}
                    className="ml-auto inline-flex items-center gap-1 hover:text-amber-300"
                  >
                    YouTube {renderSortIcon("youtube")}
                  </button>
                </th>
                <th className="w-24 px-3 py-3 text-right">
                  <button
                    type="button"
                    onClick={() => handleSort("wiki")}
                    className="ml-auto inline-flex items-center gap-1 hover:text-sky-300"
                  >
                    Wiki {renderSortIcon("wiki")}
                  </button>
                </th>
                <th className="w-28 px-4 py-3 text-right">
                  <button
                    type="button"
                    onClick={() => handleSort("total")}
                    className="ml-auto inline-flex items-center gap-1 text-zinc-200 hover:text-emerald-300"
                  >
                    Total {renderSortIcon("total")}
                  </button>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.045] text-sm">
              {filteredArtists.length === 0 ? (
                <tr>
                  <td colSpan={11} className="px-6 py-12 text-center text-sm text-zinc-500">
                    No artists match your current filters.
                  </td>
                </tr>
              ) : (
                filteredArtists.map((artist) => {
                  const sc = artist.score;
                  const owner = ownerByArtistId.get(artist.id);
                  return (
                    <tr
                      key={artist.id}
                      onClick={() => onSelectArtist(artist.id)}
                      className="group cursor-pointer transition-colors hover:bg-white/[0.045]"
                    >
                      <td className="px-4 py-3 text-center font-mono text-xs text-zinc-500 tabular-nums">
                        {artist.overallRank ?? "—"}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <span className="font-semibold text-zinc-100 transition-colors group-hover:text-emerald-300">
                            {artist.name}
                          </span>
                          {artist.genreRank === 1 && (
                            <span
                              className="rounded border border-amber-500/25 bg-amber-500/10 px-1.5 py-px font-mono text-[9px] font-bold uppercase text-amber-300"
                              title={`#1 in ${artist.primary_genre}`}
                            >
                              {artist.primary_genre} #1
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-3 py-3">
                        <GenreBadge genre={artist.primary_genre} size="xs" showDot />
                      </td>
                      <td className="px-3 py-3">
                        {owner ? (
                          <span
                            className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium truncate max-w-[132px] ${
                              owner.is_user
                                ? "border-emerald-500/30 bg-emerald-500/12 text-emerald-300"
                                : "border-white/[0.08] bg-white/[0.04] text-zinc-400"
                            }`}
                          >
                            {owner.is_user ? "Your Label" : owner.short_code + " · " + owner.label_name.split(" ")[0]}
                          </span>
                        ) : (
                          <span className="text-[11px] font-medium text-emerald-400/80">
                            Free Agent
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-3">
                        <ScoreBar
                          apple={sc?.apple_pts ?? null}
                          deezer={sc?.deezer_pts ?? null}
                          release={sc?.release_pts ?? null}
                          youtube={sc?.youtube_pts ?? null}
                          wiki={sc?.wiki_pts ?? null}
                          maxScale={95}
                        />
                      </td>
                      <td className="px-3 py-3 text-right font-mono text-xs text-rose-300/90 tabular-nums">
                        {formatPts(sc?.apple_pts)}
                      </td>
                      <td className="px-3 py-3 text-right font-mono text-xs text-violet-300/90 tabular-nums">
                        {formatPts(sc?.deezer_pts)}
                      </td>
                      <td
                        className={`px-3 py-3 text-right font-mono text-xs tabular-nums ${
                          (sc?.release_pts ?? 0) > 0
                            ? "font-bold text-emerald-300"
                            : "text-zinc-500"
                        }`}
                      >
                        {formatPts(sc?.release_pts)}
                      </td>
                      <td className="px-3 py-3 text-right font-mono text-xs text-amber-300/90 tabular-nums">
                        {formatPts(sc?.youtube_pts)}
                      </td>
                      <td className="px-3 py-3 text-right font-mono text-xs text-sky-300/90 tabular-nums">
                        {formatPts(sc?.wiki_pts)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-sm font-bold text-white tabular-nums">
                        {formatPts(sc?.total_pts)}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
