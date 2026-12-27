import { useState } from "react";
import {
  Check,
  Disc3,
  LayoutList,
  Pencil,
  RotateCcw,
  Swords,
  Users,
  X,
} from "lucide-react";
import { SCORING_VERSION } from "@shared/types";
import { TOTAL_PICKS } from "@/lib/constants";
import { SNAPSHOT, formatPts, formatShortDate } from "@/lib/data";
import type { DraftPhase, NavTab } from "@/lib/storage";

interface SidebarProps {
  activeTab: NavTab;
  onTabChange: (tab: NavTab) => void;
  userLabelName: string;
  onRenameLabel: (name: string) => void;
  draftPhase: DraftPhase;
  draftPickCount: number;
  isUserTurn: boolean;
  userRosterCount: number;
  userStarterScore: number | null;
  userUnknownStarters: number;
  onResetApp: () => void;
}

const NAV_ITEMS: Array<{
  id: NavTab;
  label: string;
  sublabel: string;
  icon: typeof Users;
}> = [
  { id: "players", label: "Players", sublabel: "Free Agents & Scores", icon: Users },
  { id: "draft", label: "Mock Draft", sublabel: "9-Round Snake Room", icon: LayoutList },
  { id: "roster", label: "My Label", sublabel: "Starters & Bench", icon: Disc3 },
  { id: "matchup", label: "Matchup", sublabel: "Weekly Head-to-Head", icon: Swords },
];

export function Sidebar({
  activeTab,
  onTabChange,
  userLabelName,
  onRenameLabel,
  draftPhase,
  draftPickCount,
  isUserTurn,
  userRosterCount,
  userStarterScore,
  userUnknownStarters,
  onResetApp,
}: SidebarProps) {
  const [editing, setEditing] = useState(false);
  const [draftName, setDraftName] = useState(userLabelName);
  const [confirmReset, setConfirmReset] = useState(false);

  const commitName = () => {
    const trimmed = draftName.trim();
    if (trimmed) onRenameLabel(trimmed);
    setEditing(false);
  };

  return (
    <aside className="sticky top-0 flex h-screen w-[252px] shrink-0 flex-col border-r border-white/[0.08] bg-[#0c0c10]">
      {/* Brand Mark */}
      <div className="flex items-center gap-3 border-b border-white/[0.07] px-5 py-5">
        <div className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 via-emerald-500 to-teal-600 shadow-lg shadow-emerald-500/20">
          <Disc3 className="h-5 w-5 text-zinc-950" strokeWidth={2.4} />
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-[17px] font-extrabold tracking-tight text-white">
              SoundDraft
            </span>
          </div>
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-zinc-400">
            <span>Fantasy Music</span>
            <span className="rounded bg-white/[0.08] px-1.5 py-px font-mono text-[10px] font-semibold text-emerald-300">
              {SCORING_VERSION}
            </span>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1.5 px-3 py-5">
        <div className="px-2.5 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-zinc-500">
          League Hub
        </div>
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onTabChange(item.id)}
              className={`group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-all ${
                active
                  ? "bg-white/[0.08] text-white shadow-sm ring-1 ring-white/[0.08]"
                  : "text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-200"
              }`}
            >
              <div
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors ${
                  active
                    ? "bg-emerald-500/15 text-emerald-400"
                    : "bg-white/[0.03] text-zinc-500 group-hover:text-zinc-300"
                }`}
              >
                <Icon className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold">{item.label}</span>
                  {item.id === "draft" && draftPhase === "drafting" && (
                    <span
                      className={`rounded-full px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase ${
                        isUserTurn
                          ? "animate-pulse bg-emerald-500 text-zinc-950"
                          : "bg-white/10 text-zinc-300"
                      }`}
                    >
                      {isUserTurn ? "PICK" : `${draftPickCount}/${TOTAL_PICKS}`}
                    </span>
                  )}
                  {item.id === "roster" && userRosterCount > 0 && (
                    <span className="font-mono text-[10px] font-medium text-zinc-400 tabular-nums">
                      {userRosterCount}/9
                    </span>
                  )}
                </div>
                <div className="truncate text-[11px] text-zinc-500">{item.sublabel}</div>
              </div>
            </button>
          );
        })}
      </nav>

      {/* Active Label Card */}
      <div className="border-t border-white/[0.07] p-3.5 space-y-3">
        <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-3.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
              Your Record Label
            </span>
            {!editing && (
              <button
                type="button"
                onClick={() => {
                  setDraftName(userLabelName);
                  setEditing(true);
                }}
                className="rounded p-1 text-zinc-500 transition-colors hover:bg-white/[0.07] hover:text-zinc-200"
                title="Rename label"
              >
                <Pencil className="h-3 w-3" />
              </button>
            )}
          </div>

          {editing ? (
            <div className="mt-1.5 flex items-center gap-1.5">
              <input
                type="text"
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") commitName();
                  if (e.key === "Escape") setEditing(false);
                }}
                autoFocus
                maxLength={28}
                className="min-w-0 flex-1 rounded-lg border border-emerald-500/40 bg-zinc-950 px-2 py-1 text-xs font-medium text-white outline-none"
              />
              <button
                type="button"
                onClick={commitName}
                className="rounded-md bg-emerald-500/20 p-1 text-emerald-300 hover:bg-emerald-500/30"
              >
                <Check className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="rounded-md bg-white/[0.06] p-1 text-zinc-400 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <div className="mt-1 truncate text-sm font-bold text-zinc-100">
              {userLabelName}
            </div>
          )}

          <div className="mt-3 grid grid-cols-2 gap-2 border-t border-white/[0.06] pt-2.5">
            <div>
              <div className="text-[10px] uppercase tracking-wider text-zinc-500">Roster</div>
              <div className="font-mono text-sm font-bold text-zinc-200 tabular-nums">
                {userRosterCount} / 9
              </div>
            </div>
            <div>
              <div className="text-[10px] uppercase tracking-wider text-zinc-500">Active Pts</div>
              <div className="font-mono text-sm font-bold text-emerald-400 tabular-nums">
                {userRosterCount === 0
                  ? "—"
                  : userUnknownStarters > 0
                    ? "Inc."
                    : formatPts(userStarterScore)}
              </div>
            </div>
          </div>
        </div>

        {/* Snapshot Meta + Reset */}
        <div className="px-1 text-[10px] leading-relaxed text-zinc-500">
          <div className="flex items-center justify-between">
            <span>Charts / Deezer</span>
            <span className="font-mono text-zinc-400">{formatShortDate(SNAPSHOT.charts_and_deezer)}</span>
          </div>
          {SNAPSHOT.youtube && (
            <div className="flex items-center justify-between">
              <span>YouTube ({SNAPSHOT.youtube_basis})</span>
              <span className="font-mono text-zinc-400">{formatShortDate(SNAPSHOT.youtube)}</span>
            </div>
          )}
          <div className="flex items-center justify-between">
            <span>Rel. / Wiki</span>
            <span className="font-mono text-zinc-400">
              {formatShortDate(SNAPSHOT.releases_and_views[0])}–
              {formatShortDate(SNAPSHOT.releases_and_views[1])}
            </span>
          </div>
          <div className="mt-2.5 flex items-center justify-between border-t border-white/[0.06] pt-2.5">
            <span className="text-zinc-600">Local Sandbox</span>
            {confirmReset ? (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    onResetApp();
                    setConfirmReset(false);
                  }}
                  className="rounded bg-rose-500/20 px-1.5 py-0.5 font-semibold text-rose-300 hover:bg-rose-500/30"
                >
                  Confirm
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="rounded bg-white/[0.06] px-1.5 py-0.5 text-zinc-400 hover:text-white"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-1 text-zinc-500 transition-colors hover:text-zinc-300"
              >
                <RotateCcw className="h-3 w-3" />
                Reset
              </button>
            )}
          </div>
        </div>
      </div>
    </aside>
  );
}
