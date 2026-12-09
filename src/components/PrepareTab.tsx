import { useRef, useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import type { BackdropDefinition } from '../constants/backdrops';
import type { ClarityLevel, PrepareData, WorkSession } from '../types/cycles';
import {
  formatDurationMins,
  getSessionEndTimeLabel,
  getTimedSessionMinutes,
} from '../utils/cyclesEngine';

interface PrepareTabProps {
  session: WorkSession;
  backdrop: BackdropDefinition;
  onUpdateSchedule: (patch: {
    startTime?: string;
    cycleMins?: number;
    breakMins?: number;
    totalCycles?: number;
  }) => void;
  onUpdatePrepare: (patch: Partial<PrepareData>) => void;
  onProceedToWork: () => void;
  onResetSession: () => void;
}

const CLARITY_OPTIONS: ClarityLevel[] = ['Concrete', 'Mostly clear', 'Subjective'];

export function PrepareTab({
  session,
  backdrop,
  onUpdateSchedule,
  onUpdatePrepare,
  onProceedToWork,
  onResetSession,
}: PrepareTabProps) {
  const [showMore, setShowMore] = useState(
    () => Boolean(session.prepare.why || session.prepare.noteworthy)
  );
  const doneRef = useRef<HTMLInputElement | null>(null);
  const risksRef = useRef<HTMLInputElement | null>(null);
  const whyRef = useRef<HTMLInputElement | null>(null);
  const noteRef = useRef<HTMLInputElement | null>(null);

  const isLight = backdrop.isLight;
  const timedMins = getTimedSessionMinutes(
    session.totalCycles,
    session.cycleMins,
    session.breakMins
  );

  const fieldBg = isLight ? 'rgba(0,0,0,0.045)' : 'rgba(255,255,255,0.06)';

  return (
    <div className="w-full max-w-[640px] mx-auto px-5 sm:px-8 pt-6 pb-12">
      <div className="mb-5">
        <div className="flex items-baseline justify-between gap-2">
          <h1 className="font-editorial text-[28px] sm:text-[32px] font-normal leading-tight">
            Session Plan
          </h1>
          <span className="font-mono-num text-[11.5px]" style={{ color: backdrop.mutedColor }}>
            {formatDurationMins(timedMins)} · Ends {getSessionEndTimeLabel(session)}
          </span>
        </div>
        <p className="mt-1 text-[13px]" style={{ color: backdrop.mutedColor }}>
          {session.totalCycles === 1
            ? 'Optional high-level context before your sprint.'
            : `High-level goal across all ${session.totalCycles} blocks. Next, set each block's smaller target.`}
        </p>
      </div>

      {/* Inline Schedule Strip */}
      <div
        className="flex flex-wrap items-center justify-between gap-3 py-3.5 text-xs"
        style={{
          borderTop: `1px solid ${backdrop.lineColor}`,
          borderBottom: `1px solid ${backdrop.lineColor}`,
          color: backdrop.mutedColor,
        }}
      >
        <div className="flex flex-wrap items-center gap-x-3.5 gap-y-2">
          <label className="inline-flex items-center gap-1.5">
            <span>Start</span>
            <input
              type="time"
              value={session.startTime}
              onChange={(e) => onUpdateSchedule({ startTime: e.target.value })}
              aria-label="Session start time"
              className="font-mono-num text-xs rounded-md px-2 py-1 focus:outline-none"
              style={{
                backgroundColor: fieldBg,
                border: `1px solid ${backdrop.lineColor}`,
                color: backdrop.textColor,
              }}
            />
          </label>

          <label className="inline-flex items-center gap-1.5">
            <span>Focus</span>
            <select
              value={session.cycleMins}
              onChange={(e) => onUpdateSchedule({ cycleMins: Number(e.target.value) })}
              aria-label="Focus duration"
              className="font-mono-num text-xs rounded-md px-2 py-1 focus:outline-none"
              style={{
                backgroundColor: fieldBg,
                border: `1px solid ${backdrop.lineColor}`,
                color: backdrop.textColor,
              }}
            >
              {[15, 20, 25, 30, 35, 40, 45, 50, 60].map((m) => (
                <option key={m} value={m} style={{ color: '#111318' }}>
                  {m}m
                </option>
              ))}
            </select>
          </label>

          <label className="inline-flex items-center gap-1.5">
            <span>Break</span>
            <select
              value={session.breakMins}
              onChange={(e) => onUpdateSchedule({ breakMins: Number(e.target.value) })}
              aria-label="Break duration"
              className="font-mono-num text-xs rounded-md px-2 py-1 focus:outline-none"
              style={{
                backgroundColor: fieldBg,
                border: `1px solid ${backdrop.lineColor}`,
                color: backdrop.textColor,
              }}
            >
              {[5, 8, 10, 15].map((m) => (
                <option key={m} value={m} style={{ color: '#111318' }}>
                  {m}m
                </option>
              ))}
            </select>
          </label>

          <label className="inline-flex items-center gap-1.5">
            <span>Cycles</span>
            <select
              value={session.totalCycles}
              onChange={(e) => onUpdateSchedule({ totalCycles: Number(e.target.value) })}
              aria-label="Number of cycles"
              className="font-mono-num text-xs rounded-md px-2 py-1 focus:outline-none"
              style={{
                backgroundColor: fieldBg,
                border: `1px solid ${backdrop.lineColor}`,
                color: backdrop.textColor,
              }}
            >
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <option key={n} value={n} style={{ color: '#111318' }}>
                  {n}
                </option>
              ))}
            </select>
          </label>
        </div>

        <span className="font-mono-num text-[11.5px] whitespace-nowrap opacity-70">
          Optional
        </span>
      </div>

      {/* Essential 3 Hairline Compose Rows */}
      <div className="mt-1">
        <div
          className="compose-row flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-4 py-4"
          style={{ borderBottom: `1px solid ${backdrop.lineColor}` }}
        >
          <label
            htmlFor="prep-accomplish"
            className="sm:w-[108px] shrink-0 text-xs font-medium"
            style={{ color: backdrop.mutedColor }}
          >
            Goal
          </label>
          <input
            id="prep-accomplish"
            type="text"
            value={session.prepare.accomplish}
            onChange={(e) => onUpdatePrepare({ accomplish: e.target.value })}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.metaKey && !e.ctrlKey) {
                e.preventDefault();
                doneRef.current?.focus();
              }
            }}
            placeholder="What are you trying to accomplish?"
            className="flex-1 min-w-0 text-[18px] font-medium tracking-tight bg-transparent focus:outline-none placeholder:font-normal placeholder:opacity-45"
          />
        </div>

        <div
          className="compose-row flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-4 py-3.5"
          style={{ borderBottom: `1px solid ${backdrop.lineColor}` }}
        >
          <label
            htmlFor="prep-complete"
            className="sm:w-[108px] shrink-0 text-xs font-medium"
            style={{ color: backdrop.mutedColor }}
          >
            Done when
          </label>
          <input
            ref={doneRef}
            id="prep-complete"
            type="text"
            value={session.prepare.complete}
            onChange={(e) => onUpdatePrepare({ complete: e.target.value })}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.metaKey && !e.ctrlKey) {
                e.preventDefault();
                risksRef.current?.focus();
              }
            }}
            placeholder="How will you know it's complete?"
            className="flex-1 min-w-0 text-[14px] bg-transparent focus:outline-none placeholder:opacity-45"
          />
        </div>

        <div
          className="compose-row flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-4 py-3.5"
          style={{ borderBottom: `1px solid ${backdrop.lineColor}` }}
        >
          <label
            htmlFor="prep-risks"
            className="sm:w-[108px] shrink-0 text-xs font-medium"
            style={{ color: backdrop.mutedColor }}
          >
            Risks
          </label>
          <input
            ref={risksRef}
            id="prep-risks"
            type="text"
            value={session.prepare.risks}
            onChange={(e) => onUpdatePrepare({ risks: e.target.value })}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.metaKey && !e.ctrlKey) {
                e.preventDefault();
                if (showMore) whyRef.current?.focus();
                else onProceedToWork();
              }
            }}
            placeholder="Likely distractions or blockers"
            className="flex-1 min-w-0 text-[14px] bg-transparent focus:outline-none placeholder:opacity-45"
          />
        </div>
      </div>

      {/* Progressive Disclosure for deeper Ultraworking context */}
      <div className="mt-4">
        <button
          type="button"
          onClick={() => setShowMore((v) => !v)}
          className="inline-flex items-center gap-1.5 text-xs font-medium opacity-75 hover:opacity-100 transition-opacity"
          style={{ color: backdrop.mutedColor }}
        >
          {showMore ? (
            <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
          ) : (
            <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
          )}
          <span>Why, clarity, notes</span>
        </button>

        {showMore && (
          <div className="mt-2">
            <div
              className="compose-row flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-4 py-3.5"
              style={{ borderBottom: `1px solid ${backdrop.lineColor}` }}
            >
              <label
                htmlFor="prep-why"
                className="sm:w-[108px] shrink-0 text-xs font-medium"
                style={{ color: backdrop.mutedColor }}
              >
                Why it matters
              </label>
              <input
                ref={whyRef}
                id="prep-why"
                type="text"
                value={session.prepare.why}
                onChange={(e) => onUpdatePrepare({ why: e.target.value })}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.metaKey && !e.ctrlKey) {
                    e.preventDefault();
                    noteRef.current?.focus();
                  }
                }}
                placeholder="Why is this valuable right now?"
                className="flex-1 min-w-0 text-[14px] bg-transparent focus:outline-none placeholder:opacity-45"
              />
            </div>

            <div
              className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 py-3.5"
              style={{ borderBottom: `1px solid ${backdrop.lineColor}` }}
            >
              <span
                className="sm:w-[108px] shrink-0 text-xs font-medium"
                style={{ color: backdrop.mutedColor }}
              >
                Clarity
              </span>
              <div className="inline-flex items-center gap-1.5" role="radiogroup" aria-label="Task clarity">
                {CLARITY_OPTIONS.map((opt) => {
                  const selected = session.prepare.clarity === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => onUpdatePrepare({ clarity: opt })}
                      className="px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap"
                      style={
                        selected
                          ? {
                              backgroundColor: backdrop.accentColor,
                              color: backdrop.accentInk,
                            }
                          : {
                              backgroundColor: fieldBg,
                              color: backdrop.mutedColor,
                            }
                      }
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            </div>

            <div
              className="compose-row flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-4 py-3.5"
              style={{ borderBottom: `1px solid ${backdrop.lineColor}` }}
            >
              <label
                htmlFor="prep-note"
                className="sm:w-[108px] shrink-0 text-xs font-medium"
                style={{ color: backdrop.mutedColor }}
              >
                Noteworthy
              </label>
              <input
                ref={noteRef}
                id="prep-note"
                type="text"
                value={session.prepare.noteworthy}
                onChange={(e) => onUpdatePrepare({ noteworthy: e.target.value })}
                placeholder="Constraints, tools, or context to keep handy…"
                className="flex-1 min-w-0 text-[14px] bg-transparent focus:outline-none placeholder:opacity-45"
              />
            </div>
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="mt-7 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onResetSession}
          className="text-xs font-medium opacity-75 hover:opacity-100 transition-opacity"
          style={{ color: backdrop.mutedColor }}
        >
          Reset session
        </button>

        <button
          type="button"
          onClick={onProceedToWork}
          className="inline-flex items-center gap-2 h-10 px-5 rounded-[10px] text-[13.5px] font-semibold tracking-tight transition-transform active:scale-[0.99]"
          style={{
            backgroundColor: backdrop.accentColor,
            color: backdrop.accentInk,
          }}
        >
          <span>{session.totalCycles === 1 ? 'Go to Sprint' : 'Plan Block 1'}</span>
          <kbd className="font-mono-num text-[10px] px-1.5 py-0.5 rounded bg-black/15">
            ⌘↵
          </kbd>
        </button>
      </div>
    </div>
  );
}
