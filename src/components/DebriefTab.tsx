import { useEffect, useRef } from 'react';
import type { BackdropDefinition } from '../constants/backdrops';
import type { DebriefData, WorkSession } from '../types/cycles';
import {
  PACE_CHIPS,
  formatDurationMins,
  getCreditedSessionMinutes,
} from '../utils/cyclesEngine';

interface DebriefTabProps {
  session: WorkSession;
  backdrop: BackdropDefinition;
  onUpdateDebrief: (patch: Partial<DebriefData>) => void;
  onDownloadMarkdown: () => void;
  onCopyMarkdown: () => void;
  onCompleteSession: () => void;
}

export function DebriefTab({
  session,
  backdrop,
  onUpdateDebrief,
  onDownloadMarkdown,
  onCopyMarkdown,
  onCompleteSession,
}: DebriefTabProps) {
  const gotDoneRef = useRef<HTMLTextAreaElement | null>(null);
  const compareRef = useRef<HTMLInputElement | null>(null);
  const boggedRef = useRef<HTMLInputElement | null>(null);
  const wentWellRef = useRef<HTMLInputElement | null>(null);
  const takeawaysRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const el = gotDoneRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  }, [session.debrief.gotDone]);

  const pts = session.cycles;
  const lvl = (v: string) => (v === 'High' ? 2 : v === 'Low' ? 0 : 1);
  const hitLvl = (v: string | null) => (v === 'yes' ? 2 : v === 'half' ? 1 : 0);

  const W = 580;
  const H = 100;
  const xAt = (i: number) => (pts.length === 1 ? W / 2 : 34 + (i / (pts.length - 1)) * (W - 68));
  const yAt = (v: number) => H - 24 - (v / 2) * (H - 38);

  const energyPath = pts
    .map((c, i) => `${i === 0 ? 'M' : 'L'} ${xAt(i)} ${yAt(lvl(c.energy))}`)
    .join(' ');
  const moralePath = pts
    .map((c, i) => `${i === 0 ? 'M' : 'L'} ${xAt(i)} ${yAt(lvl(c.morale))}`)
    .join(' ');

  const hits = pts.filter((c) => c.completed === 'yes').length;
  const creditedMins = getCreditedSessionMinutes(session);
  const d = session.debrief;
  const isLight = backdrop.isLight;

  return (
    <div className="w-full max-w-[640px] mx-auto px-5 sm:px-8 pt-6 pb-12">
      <div className="mb-4 flex items-baseline justify-between gap-2">
        <h1 className="font-editorial text-[28px] sm:text-[32px] font-normal leading-tight">
          Debrief
        </h1>
        <span
          className="font-mono-num text-[11.5px]"
          style={{ color: backdrop.mutedColor }}
        >
          {hits} of {pts.length} hit · {formatDurationMins(creditedMins)}
        </span>
      </div>

      {/* Minimal SVG Session Pulse Chart */}
      <div
        className="py-3.5 pb-4"
        style={{
          borderTop: `1px solid ${backdrop.lineColor}`,
          borderBottom: `1px solid ${backdrop.lineColor}`,
        }}
      >
        <div
          className="flex flex-wrap items-center justify-between gap-2 text-[11.5px] mb-2"
          style={{ color: backdrop.mutedColor }}
        >
          <span>Session Pulse</span>
          <span className="flex items-center gap-3.5">
            <span className="inline-flex items-center gap-1">
              <span style={{ color: backdrop.textColor }}>—</span> Energy
            </span>
            <span className="inline-flex items-center gap-1">
              <span style={{ color: backdrop.accentColor }}>--</span> Morale
            </span>
            <span className="inline-flex items-center gap-1">
              <span style={{ color: isLight ? '#15803d' : '#4ade80' }}>○</span> Target
            </span>
          </span>
        </div>

        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="w-full h-[100px]"
          role="img"
          aria-label="Session pulse chart of energy, morale, and goal completion across cycles"
        >
          {[2, 1, 0].map((level) => (
            <g key={level}>
              <line
                x1="28"
                y1={yAt(level)}
                x2={W - 18}
                y2={yAt(level)}
                stroke={backdrop.lineColor}
                strokeWidth="1"
              />
              <text
                x="4"
                y={yAt(level) + 3}
                fill={backdrop.mutedColor}
                opacity="0.6"
                fontSize="9"
                fontFamily="ui-monospace, monospace"
              >
                {level === 2 ? 'H' : level === 1 ? 'M' : 'L'}
              </text>
            </g>
          ))}

          {pts.length > 1 && (
            <>
              <path
                d={energyPath}
                fill="none"
                stroke={backdrop.textColor}
                strokeWidth="1.8"
              />
              <path
                d={moralePath}
                fill="none"
                stroke={backdrop.accentColor}
                strokeWidth="1.7"
                strokeDasharray="4 3"
              />
            </>
          )}

          {pts.map((c, i) => (
            <g key={c.id}>
              <circle
                cx={xAt(i)}
                cy={yAt(lvl(c.energy))}
                r="3.2"
                fill={backdrop.textColor}
              />
              <circle
                cx={xAt(i)}
                cy={yAt(lvl(c.morale))}
                r="3"
                fill={backdrop.accentColor}
              />
              {c.completed && (
                <circle
                  cx={xAt(i)}
                  cy={yAt(hitLvl(c.completed))}
                  r="6"
                  fill="none"
                  stroke={
                    c.completed === 'yes'
                      ? isLight
                        ? '#15803d'
                        : '#4ade80'
                      : c.completed === 'half'
                      ? isLight
                        ? '#b45309'
                        : '#f3ad65'
                      : isLight
                      ? '#b91c1c'
                      : '#f87171'
                  }
                  strokeWidth="1.8"
                />
              )}
              <text
                x={xAt(i)}
                y={H - 4}
                textAnchor="middle"
                fill={backdrop.mutedColor}
                fontSize="10"
                fontFamily="ui-monospace, monospace"
              >
                C{c.num}
              </text>
            </g>
          ))}
        </svg>
      </div>

      {/* 5 Crisp Debrief Compose Rows */}
      <div>
        <div
          className="compose-row flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-4 py-3.5"
          style={{ borderBottom: `1px solid ${backdrop.lineColor}` }}
        >
          <label
            htmlFor="debrief-done"
            className="sm:w-[108px] shrink-0 text-xs font-medium"
            style={{ color: backdrop.mutedColor }}
          >
            Got done
          </label>
          <textarea
            ref={gotDoneRef}
            id="debrief-done"
            rows={1}
            value={d.gotDone}
            onChange={(e) => onUpdateDebrief({ gotDone: e.target.value })}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey && !e.metaKey && !e.ctrlKey) {
                e.preventDefault();
                compareRef.current?.focus();
              }
            }}
            placeholder="What did you finish?"
            className="flex-1 min-w-0 text-[14.5px] bg-transparent resize-none overflow-hidden focus:outline-none placeholder:opacity-45"
          />
        </div>

        <div
          className="compose-row flex flex-col sm:flex-row sm:items-baseline gap-1.5 sm:gap-4 py-3.5"
          style={{ borderBottom: `1px solid ${backdrop.lineColor}` }}
        >
          <label
            htmlFor="debrief-compare"
            className="sm:w-[108px] shrink-0 text-xs font-medium"
            style={{ color: backdrop.mutedColor }}
          >
            Pace
          </label>
          <div className="flex-1 min-w-0">
            <input
              ref={compareRef}
              id="debrief-compare"
              type="text"
              value={d.compare}
              onChange={(e) => onUpdateDebrief({ compare: e.target.value })}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.metaKey && !e.ctrlKey) {
                  e.preventDefault();
                  boggedRef.current?.focus();
                }
              }}
              placeholder="Compared to normal output"
              className="w-full text-[14px] bg-transparent focus:outline-none placeholder:opacity-45"
            />
            <div className="mt-2 flex flex-wrap gap-1.5">
              {PACE_CHIPS.map((chip) => {
                const active = d.compare === chip;
                return (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => onUpdateDebrief({ compare: active ? '' : chip })}
                    className="px-2 py-0.5 rounded text-[11px] font-medium transition-colors"
                    style={
                      active
                        ? {
                            backgroundColor: backdrop.accentColor,
                            color: backdrop.accentInk,
                            border: `1px solid ${backdrop.accentColor}`,
                          }
                        : {
                            color: backdrop.mutedColor,
                            border: `1px solid ${backdrop.lineColor}`,
                          }
                    }
                  >
                    {chip}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div
          className="compose-row flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-4 py-3.5"
          style={{ borderBottom: `1px solid ${backdrop.lineColor}` }}
        >
          <label
            htmlFor="debrief-bogged"
            className="sm:w-[108px] shrink-0 text-xs font-medium"
            style={{ color: backdrop.mutedColor }}
          >
            Stuck
          </label>
          <input
            ref={boggedRef}
            id="debrief-bogged"
            type="text"
            value={d.boggedDown}
            onChange={(e) => onUpdateDebrief({ boggedDown: e.target.value })}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.metaKey && !e.ctrlKey) {
                e.preventDefault();
                wentWellRef.current?.focus();
              }
            }}
            placeholder="Where did you get bogged down?"
            className="flex-1 min-w-0 text-[14px] bg-transparent focus:outline-none placeholder:opacity-45"
          />
        </div>

        <div
          className="compose-row flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-4 py-3.5"
          style={{ borderBottom: `1px solid ${backdrop.lineColor}` }}
        >
          <label
            htmlFor="debrief-well"
            className="sm:w-[108px] shrink-0 text-xs font-medium"
            style={{ color: backdrop.mutedColor }}
          >
            Keep
          </label>
          <input
            ref={wentWellRef}
            id="debrief-well"
            type="text"
            value={d.wentWell}
            onChange={(e) => onUpdateDebrief({ wentWell: e.target.value })}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.metaKey && !e.ctrlKey) {
                e.preventDefault();
                takeawaysRef.current?.focus();
              }
            }}
            placeholder="What worked well?"
            className="flex-1 min-w-0 text-[14px] bg-transparent focus:outline-none placeholder:opacity-45"
          />
        </div>

        <div
          className="compose-row flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-4 py-3.5"
          style={{ borderBottom: `1px solid ${backdrop.lineColor}` }}
        >
          <label
            htmlFor="debrief-takeaways"
            className="sm:w-[108px] shrink-0 text-xs font-medium"
            style={{ color: backdrop.mutedColor }}
          >
            Takeaway
          </label>
          <input
            ref={takeawaysRef}
            id="debrief-takeaways"
            type="text"
            value={d.takeaways}
            onChange={(e) => onUpdateDebrief({ takeaways: e.target.value })}
            placeholder="One lesson for next time"
            className="flex-1 min-w-0 text-[14px] bg-transparent focus:outline-none placeholder:opacity-45"
          />
        </div>
      </div>

      {/* Actions */}
      <div className="mt-7 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onDownloadMarkdown}
            className="text-xs font-medium px-3 py-1.5 rounded-[7px] transition-opacity opacity-80 hover:opacity-100 whitespace-nowrap"
            style={{
              backgroundColor: isLight ? 'rgba(0,0,0,0.045)' : 'rgba(255,255,255,0.06)',
              border: `1px solid ${backdrop.lineColor}`,
            }}
          >
            Export .md
          </button>
          <button
            type="button"
            onClick={onCopyMarkdown}
            className="text-xs font-medium px-3 py-1.5 rounded-[7px] transition-opacity opacity-80 hover:opacity-100 whitespace-nowrap"
            style={{
              backgroundColor: isLight ? 'rgba(0,0,0,0.045)' : 'rgba(255,255,255,0.06)',
              border: `1px solid ${backdrop.lineColor}`,
            }}
          >
            Copy
          </button>
        </div>

        <button
          type="button"
          onClick={onCompleteSession}
          className="inline-flex items-center gap-2 h-10 px-5 rounded-[10px] text-[13.5px] font-semibold tracking-tight transition-transform active:scale-[0.99] whitespace-nowrap shrink-0"
          style={{
            backgroundColor: backdrop.accentColor,
            color: backdrop.accentInk,
          }}
        >
          <span>Finish &amp; Save</span>
          <kbd className="font-mono-num text-[10px] px-1.5 py-0.5 rounded bg-black/15">
            ⌘↵
          </kbd>
        </button>
      </div>
    </div>
  );
}
