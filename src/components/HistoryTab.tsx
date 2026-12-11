import { useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, Download, Search, Trash2, Undo2 } from 'lucide-react';
import type { BackdropDefinition } from '../constants/backdrops';
import type { WorkSession } from '../types/cycles';
import {
  computeHistoryAnalytics,
  formatDurationMins,
  getCreditedSessionMinutes,
  sessionHasMeaningfulData,
} from '../utils/cyclesEngine';
import { focusAudio } from '../utils/focusAudio';
import { TextSwap } from './Transitions';

interface HistoryTabProps {
  currentSession: WorkSession;
  history: WorkSession[];
  backdrop: BackdropDefinition;
  canUndoDelete: boolean;
  onExportCsv: (sessions: WorkSession[]) => void;
  onDownloadMarkdown: (session: WorkSession) => void;
  onDeleteHistorySession: (sessionId: string) => void;
  onUndoDeleteHistory: () => void;
}

export function HistoryTab({
  currentSession,
  history,
  backdrop,
  canUndoDelete,
  onExportCsv,
  onDownloadMarkdown,
  onDeleteHistorySession,
  onUndoDeleteHistory,
}: HistoryTabProps) {
  const [query, setQuery] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [bellCount, setBellCount] = useState(0);
  const [bellRipples, setBellRipples] = useState<number[]>([]);

  function handleRingBell() {
    focusAudio.bellTap(bellCount);
    const id = Date.now() + Math.random();
    setBellCount((c) => c + 1);
    setBellRipples((prev) => [...prev.slice(-3), id]);
    window.setTimeout(() => {
      setBellRipples((prev) => prev.filter((r) => r !== id));
    }, 1200);
  }

  const allSessions = useMemo(
    () => [currentSession, ...history].filter(sessionHasMeaningfulData),
    [currentSession, history]
  );

  const analytics = useMemo(() => computeHistoryAnalytics(allSessions), [allSessions]);

  const filteredSessions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allSessions;
    return allSessions.filter((s) => {
      const hay = [
        s.prepare.accomplish,
        s.debrief.gotDone,
        s.debrief.takeaways,
        ...s.cycles.map((c) => `${c.target} ${c.hazard} ${c.distractions} ${c.noteworthy}`),
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [allSessions, query]);

  const maxDayMins = Math.max(60, ...analytics.last7Days.map((d) => d.minutes));
  const isLight = backdrop.isLight;
  const subtleBg = isLight ? 'rgba(0,0,0,0.045)' : 'rgba(255,255,255,0.06)';
  const hasEnergyData = analytics.energyInsights.some((e) => e.logged > 0);

  return (
    <div className="w-full max-w-[660px] mx-auto px-5 sm:px-8 pt-6 pb-12">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <h1 className="font-editorial text-[28px] sm:text-[32px] font-normal leading-tight">
          History
        </h1>

        <div className="flex items-center gap-1.5">
          {canUndoDelete && (
            <button
              type="button"
              onClick={onUndoDeleteHistory}
              className="inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1.5 rounded-[7px]"
              style={{
                backgroundColor: backdrop.accentColor,
                color: backdrop.accentInk,
              }}
            >
              <Undo2 className="w-3 h-3" aria-hidden="true" />
              <span>Undo delete</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => onDownloadMarkdown(currentSession)}
            className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1.5 rounded-[7px] opacity-85 hover:opacity-100 transition-opacity whitespace-nowrap"
            style={{ backgroundColor: subtleBg, border: `1px solid ${backdrop.lineColor}` }}
          >
            <Download className="w-3 h-3" aria-hidden="true" />
            <span>.md</span>
          </button>
          <button
            type="button"
            onClick={() => onExportCsv(allSessions)}
            disabled={allSessions.length === 0}
            className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1.5 rounded-[7px] opacity-85 hover:opacity-100 disabled:opacity-35 transition-opacity whitespace-nowrap"
            style={{ backgroundColor: subtleBg, border: `1px solid ${backdrop.lineColor}` }}
          >
            <Download className="w-3 h-3" aria-hidden="true" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* 4-Column Quiet Metric Strip */}
      <div
        className="grid grid-cols-2 sm:grid-cols-4 py-4 gap-4"
        style={{
          borderTop: `1px solid ${backdrop.lineColor}`,
          borderBottom: `1px solid ${backdrop.lineColor}`,
        }}
      >
        <div>
          <div className="text-[26px] font-light tracking-tight tabular-nums">
            {analytics.totalMinutes >= 60
              ? `${analytics.totalHours.toFixed(1)}h`
              : `${analytics.totalMinutes}m`}
          </div>
          <div className="text-[11.5px]" style={{ color: backdrop.mutedColor }}>
            Focused
          </div>
        </div>
        <div>
          <div className="text-[26px] font-light tracking-tight tabular-nums">
            {analytics.totalCyclesLogged > 0 ? `${analytics.hitRate}%` : '—'}
          </div>
          <div className="text-[11.5px]" style={{ color: backdrop.mutedColor }}>
            Hit rate
          </div>
        </div>
        <div>
          <div className="text-[26px] font-light tracking-tight tabular-nums">
            {analytics.streakDays}d
          </div>
          <div className="text-[11.5px]" style={{ color: backdrop.mutedColor }}>
            Streak
          </div>
        </div>
        <div>
          <div className="text-[26px] font-light tracking-tight tabular-nums">
            {analytics.peakStartHourLabel}
          </div>
          <div className="text-[11.5px]" style={{ color: backdrop.mutedColor }}>
            Peak hour
          </div>
        </div>
      </div>

      {/* 7-Day Timeline + Recurring Blockers */}
      <div
        className="py-5 grid grid-cols-1 sm:grid-cols-12 gap-6"
        style={{ borderBottom: `1px solid ${backdrop.lineColor}` }}
      >
        <div className="sm:col-span-7">
          <div
            className="text-[11.5px] font-medium mb-3"
            style={{ color: backdrop.mutedColor }}
          >
            Last 7 Days
          </div>
          <div className="grid grid-cols-7 gap-2 items-end h-[84px]">
            {analytics.last7Days.map((day) => {
              const heightPct =
                day.minutes > 0 ? Math.max(12, Math.round((day.minutes / maxDayMins) * 100)) : 5;
              return (
                <div
                  key={day.dateKey}
                  className="flex flex-col items-center gap-1.5 h-full justify-end"
                >
                  <div className="w-full flex-1 flex items-end justify-center">
                    <div
                      title={`${day.label}: ${day.minutes}m (${day.cycles} blocks)`}
                      className="w-full max-w-[26px] rounded-t transition-all"
                      style={{
                        height: `${heightPct}%`,
                        backgroundColor:
                          day.minutes > 0 ? backdrop.accentColor : backdrop.lineColor,
                      }}
                    />
                  </div>
                  <span
                    className="font-mono-num text-[10px]"
                    style={{ color: backdrop.mutedColor }}
                  >
                    {day.label === 'Today' ? 'Now' : day.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="sm:col-span-5">
          <div
            className="text-[11.5px] font-medium mb-3"
            style={{ color: backdrop.mutedColor }}
          >
            Recurring Blockers
          </div>
          {analytics.recurringBlockers.length > 0 ? (
            <ul className="space-y-1.5">
              {analytics.recurringBlockers.map((b) => (
                <li
                  key={b.label}
                  className="flex items-center justify-between text-xs"
                  style={{ color: backdrop.textColor }}
                >
                  <span className="truncate pr-2">{b.label}</span>
                  <span
                    className="font-mono-num text-[11px] shrink-0"
                    style={{ color: backdrop.accentColor }}
                  >
                    {b.count}×
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs leading-relaxed" style={{ color: backdrop.mutedColor }}>
              Tag hazards in a cycle to spot patterns.
            </p>
          )}
        </div>
      </div>

      {/* Energy × Hit Rate Pattern Strip (when data exists) */}
      {hasEnergyData && (
        <div
          className="py-4 flex flex-wrap items-center justify-between gap-3"
          style={{ borderBottom: `1px solid ${backdrop.lineColor}` }}
        >
          <span className="text-[11.5px] font-medium" style={{ color: backdrop.mutedColor }}>
            Hit rate by starting energy
          </span>
          <div className="flex items-center gap-4 text-xs tabular-nums">
            {analytics.energyInsights.map((e) => (
              <span key={e.level} className="inline-flex items-baseline gap-1.5">
                <span style={{ color: backdrop.mutedColor }}>{e.level}</span>
                <strong className="font-mono-num font-semibold">
                  {e.logged > 0 ? `${e.hitRate}%` : '—'}
                </strong>
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Searchable Archive */}
      <div className="pt-5">
        <div className="relative mb-3">
          <Search
            className="w-3.5 h-3.5 absolute left-0 top-1/2 -translate-y-1/2 pointer-events-none opacity-60"
            aria-hidden="true"
          />
          <label htmlFor="history-search" className="sr-only">
            Search saved sessions
          </label>
          <input
            id="history-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search goals, targets, blockers, or takeaways…"
            className="w-full pl-5 py-2 text-xs bg-transparent focus:outline-none placeholder:opacity-50"
            style={{ borderBottom: `1px solid ${backdrop.lineColor}` }}
          />
        </div>

        {filteredSessions.length > 0 ? (
          <div>
            {filteredSessions.map((s) => {
              const isCurrent = s.id === currentSession.id;
              const isExpanded = expandedId === s.id;
              const title =
                s.prepare.accomplish ||
                s.cycles.find((c) => c.target)?.target ||
                'Focus Session';
              const dateText = new Date(s.startedAt).toLocaleDateString([], {
                month: 'short',
                day: 'numeric',
              });
              const loggedCycles = s.cycles.filter((c) => c.target || c.completed);
              const credited = getCreditedSessionMinutes(s);

              return (
                <article
                  key={s.id}
                  className="py-4"
                  style={{ borderBottom: `1px solid ${backdrop.lineColor}` }}
                >
                  <div className="flex items-start justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => setExpandedId(isExpanded ? null : s.id)}
                      className="flex items-start gap-2 text-left min-w-0 flex-1 group"
                    >
                      <span className="mt-0.5 opacity-60 group-hover:opacity-100">
                        {isExpanded ? (
                          <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                        ) : (
                          <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <h3 className="text-[14.5px] font-semibold tracking-tight truncate">
                          {title}
                          {isCurrent && (
                            <span
                              className="ml-2 text-[10.5px] font-medium px-1.5 py-0.5 rounded align-middle"
                              style={{
                                backgroundColor: `${backdrop.accentColor}26`,
                                color: isLight ? backdrop.textColor : backdrop.accentColor,
                              }}
                            >
                              Active
                            </span>
                          )}
                        </h3>
                        <p
                          className="mt-0.5 font-mono-num text-[11px]"
                          style={{ color: backdrop.mutedColor }}
                        >
                          {dateText} · {s.totalCycles}×{s.cycleMins}m · {formatDurationMins(credited)}{' '}
                          credited
                        </p>
                      </div>
                    </button>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onDownloadMarkdown(s)}
                        aria-label={`Export Markdown for ${title}`}
                        className="text-[11px] font-mono-num px-2 py-1 rounded opacity-70 hover:opacity-100 transition-opacity"
                        style={{ color: backdrop.mutedColor }}
                      >
                        .md
                      </button>
                      {!isCurrent && (
                        <button
                          type="button"
                          onClick={() => onDeleteHistorySession(s.id)}
                          aria-label={`Delete ${title}`}
                          title="Delete session (can undo)"
                          className="p-1.5 rounded opacity-55 hover:opacity-100 transition-opacity"
                          style={{ color: backdrop.mutedColor }}
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Compact cycle list always visible; full reflection notes on expand */}
                  {loggedCycles.length > 0 && (
                    <ul className="mt-2.5 pl-5 space-y-1">
                      {loggedCycles.map((c) => (
                        <li
                          key={c.id}
                          className="text-[13px] flex flex-col gap-0.5"
                          style={{ color: backdrop.mutedColor }}
                        >
                          <div className="flex items-baseline gap-2">
                            <span
                              style={{
                                color:
                                  c.completed === 'yes'
                                    ? isLight
                                      ? '#15803d'
                                      : '#4ade80'
                                    : c.completed === 'half'
                                    ? isLight
                                      ? '#b45309'
                                      : '#f3ad65'
                                    : c.completed === 'no'
                                    ? isLight
                                      ? '#b91c1c'
                                      : '#f87171'
                                    : backdrop.mutedColor,
                              }}
                            >
                              {c.completed === 'yes'
                                ? '✓'
                                : c.completed === 'half'
                                ? '◐'
                                : c.completed === 'no'
                                ? '×'
                                : '○'}
                            </span>
                            <span style={{ color: backdrop.textColor }}>
                              {c.target || `Cycle ${c.num}`}
                            </span>
                            {isExpanded && (
                              <span className="font-mono-num text-[10.5px] opacity-65 ml-auto">
                                E:{c.energy[0]} · M:{c.morale[0]}
                              </span>
                            )}
                          </div>
                          {isExpanded && (c.noteworthy || c.distractions || c.improve) && (
                            <div className="pl-4 text-[11.5px] opacity-80 space-y-0.5">
                              {c.noteworthy && <div>Helped: {c.noteworthy}</div>}
                              {c.distractions && <div>Distractions: {c.distractions}</div>}
                              {c.improve && <div>Next tweak: {c.improve}</div>}
                            </div>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}

                  {s.debrief.takeaways && (
                    <p
                      className="mt-2 pl-5 text-xs"
                      style={{ color: backdrop.mutedColor }}
                    >
                      Takeaway: {s.debrief.takeaways}
                    </p>
                  )}
                </article>
              );
            })}
          </div>
        ) : (
          <div className="py-12 text-center flex flex-col items-center">
            {!query && (
              <button
                type="button"
                onClick={handleRingBell}
                aria-label="Ring the focus bell"
                title="Ring the bell"
                className="relative w-12 h-12 mb-4 rounded-full flex items-center justify-center group focus:outline-none focus-visible:ring-2"
                style={{ color: backdrop.accentColor }}
              >
                {bellRipples.map((rid) => (
                  <span
                    key={rid}
                    aria-hidden="true"
                    className="w-bell-ripple pointer-events-none absolute inset-0 rounded-full"
                    style={{ border: `1px solid ${backdrop.accentColor}` }}
                  />
                ))}
                <span
                  aria-hidden="true"
                  className="w-10 h-10 rounded-full flex items-center justify-center transition-transform duration-200 group-hover:scale-105 group-active:scale-95"
                  style={{
                    border: `1px solid ${backdrop.lineColor}`,
                    backgroundColor: isLight
                      ? 'rgba(22, 40, 33, 0.04)'
                      : 'rgba(243, 173, 101, 0.06)',
                  }}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full transition-opacity duration-200 opacity-75 group-hover:opacity-100"
                    style={{ backgroundColor: backdrop.accentColor }}
                  />
                </span>
              </button>
            )}
            <p className="text-[14.5px] font-medium">
              {query ? `Nothing matches "${query.trim()}".` : 'Nothing in the log yet.'}
            </p>
            <p className="mt-1.5 text-xs min-h-[18px]" style={{ color: backdrop.mutedColor }}>
              {query ? (
                'Try a looser word, or clear the search.'
              ) : (
                <TextSwap
                  text={
                    bellCount >= 3
                      ? "Okay, that's enough warm-up. Go start a block."
                      : 'Finish one block and this page starts keeping score.'
                  }
                />
              )}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
