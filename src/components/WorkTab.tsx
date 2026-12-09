import { useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronRight, SlidersHorizontal } from 'lucide-react';
import type { BackdropDefinition } from '../constants/backdrops';
import type { Level3, WorkCycle, WorkSession } from '../types/cycles';
import {
  CADENCE_PRESETS,
  formatDurationMins,
  getCycleStartTimeLabel,
  getTimedSessionMinutes,
} from '../utils/cyclesEngine';

interface WorkTabProps {
  session: WorkSession;
  backdrop: BackdropDefinition;
  learnedHazards: string[];
  targetInputRef: React.RefObject<HTMLTextAreaElement | null>;
  onSelectCycle: (index: number) => void;
  onUpdateCycle: (patch: Partial<WorkCycle>) => void;
  onUpdateSchedule: (patch: { totalCycles?: number; cycleMins?: number; breakMins?: number }) => void;
  onToggleParkedResolved: (parkedId: string) => void;
  onStartSprint: () => void;
  onOpenSessionPlan: () => void;
}

const LEVELS: Level3[] = ['Low', 'Medium', 'High'];

export function WorkTab({
  session,
  backdrop,
  learnedHazards,
  targetInputRef,
  onSelectCycle,
  onUpdateCycle,
  onUpdateSchedule,
  onToggleParkedResolved,
  onStartSprint,
  onOpenSessionPlan,
}: WorkTabProps) {
  const firstStepRef = useRef<HTMLInputElement | null>(null);
  const hazardRef = useRef<HTMLInputElement | null>(null);
  const [showTiming, setShowTiming] = useState(false);
  const [showHazards, setShowHazards] = useState(false);

  const activeCycle = session.cycles[session.selectedIdx] ?? session.cycles[0];
  const isLight = backdrop.isLight;
  const subtleBg = isLight ? 'rgba(0,0,0,0.045)' : 'rgba(255,255,255,0.055)';
  const timedTotalMins = getTimedSessionMinutes(
    session.totalCycles,
    session.cycleMins,
    session.breakMins
  );

  useEffect(() => {
    const el = targetInputRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  }, [activeCycle.target, session.selectedIdx, targetInputRef]);

  return (
    <div className="w-full max-w-[640px] mx-auto px-5 sm:px-8 pt-6 pb-12">
      {/* Compact Cycle Stepper + 1-Tap Rhythm Switcher */}
      <div
        className="flex flex-wrap items-center justify-between gap-2.5 pb-4"
        style={{ borderBottom: `1px solid ${backdrop.lineColor}` }}
      >
        <div
          role="listbox"
          aria-label="Work cycles"
          className="flex items-center gap-1.5 flex-wrap"
        >
          {session.cycles.map((cy, idx) => {
            const isSelected = idx === session.selectedIdx;
            const mark =
              cy.completed === 'yes'
                ? '✓'
                : cy.completed === 'half'
                ? '◐'
                : cy.completed === 'no'
                ? '×'
                : null;
            const markColor =
              cy.completed === 'yes'
                ? isLight
                  ? '#15803d'
                  : '#4ade80'
                : cy.completed === 'half'
                ? isLight
                  ? '#b45309'
                  : '#f3ad65'
                : cy.completed === 'no'
                ? isLight
                  ? '#b91c1c'
                  : '#f87171'
                : '';

            return (
              <button
                key={cy.id}
                type="button"
                role="option"
                aria-selected={isSelected}
                onClick={() => onSelectCycle(idx)}
                className="h-8 px-2.5 rounded-[8px] text-xs tabular-nums inline-flex items-center gap-1.5 transition-all whitespace-nowrap shrink-0"
                style={
                  isSelected
                    ? {
                        backgroundColor: backdrop.accentColor,
                        color: backdrop.accentInk,
                        border: `1px solid ${backdrop.accentColor}`,
                        fontWeight: 600,
                      }
                    : {
                        backgroundColor: subtleBg,
                        color: backdrop.mutedColor,
                        border: `1px solid ${backdrop.lineColor}`,
                      }
                }
              >
                {mark ? (
                  <span style={{ color: isSelected ? backdrop.accentInk : markColor }}>{mark}</span>
                ) : (
                  <span className="font-mono-num text-[11px] opacity-75">{cy.num}</span>
                )}
                <span className="font-mono-num text-[11px]">
                  {getCycleStartTimeLabel(session, idx)}
                </span>
              </button>
            );
          })}
        </div>

        {/* Cadence presets + Custom timing toggle */}
        <div className="flex items-center gap-1 flex-wrap" role="group" aria-label="Session cadence">
          {CADENCE_PRESETS.map((preset) => {
            const isCurrent =
              session.totalCycles === preset.totalCycles &&
              session.cycleMins === preset.cycleMins &&
              session.breakMins === preset.breakMins;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() =>
                  onUpdateSchedule({
                    totalCycles: preset.totalCycles,
                    cycleMins: preset.cycleMins,
                    breakMins: preset.breakMins,
                  })
                }
                className="px-2 py-1 rounded-[6px] text-[11px] transition-colors whitespace-nowrap shrink-0"
                style={
                  isCurrent
                    ? {
                        backgroundColor: isLight
                          ? 'rgba(22, 40, 33, 0.11)'
                          : 'rgba(244, 243, 238, 0.14)',
                        color: backdrop.textColor,
                        fontWeight: 600,
                      }
                    : {
                        color: backdrop.mutedColor,
                      }
                }
              >
                {preset.shortLabel}
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => setShowTiming((v) => !v)}
            aria-expanded={showTiming}
            title="Adjust blocks and breaks"
            className="h-7 w-7 rounded-[6px] inline-flex items-center justify-center opacity-70 hover:opacity-100 transition-opacity"
            style={{ color: backdrop.mutedColor }}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Expandable custom blocks & breaks strip */}
      {showTiming && (
        <div
          className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs"
          style={{
            borderBottom: `1px solid ${backdrop.lineColor}`,
            color: backdrop.mutedColor,
          }}
        >
          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex items-center gap-1.5">
              <span>Focus</span>
              <select
                value={session.cycleMins}
                onChange={(e) => onUpdateSchedule({ cycleMins: Number(e.target.value) })}
                className="font-mono-num text-xs rounded px-2 py-1 focus:outline-none"
                style={{
                  backgroundColor: subtleBg,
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
                className="font-mono-num text-xs rounded px-2 py-1 focus:outline-none"
                style={{
                  backgroundColor: subtleBg,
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
              <span>Blocks</span>
              <select
                value={session.totalCycles}
                onChange={(e) => onUpdateSchedule({ totalCycles: Number(e.target.value) })}
                className="font-mono-num text-xs rounded px-2 py-1 focus:outline-none"
                style={{
                  backgroundColor: subtleBg,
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
          <span className="font-mono-num text-[11px]">
            {formatDurationMins(timedTotalMins)} timed total
          </span>
        </div>
      )}

      {/* Focused Cycle Composer */}
      <div className="pt-6">
        <div
          className="flex items-center justify-between text-xs mb-2 tabular-nums"
          style={{ color: backdrop.mutedColor }}
        >
          <span className="font-medium">
            {session.totalCycles === 1
              ? `Sprint · ${session.cycleMins}m`
              : `Cycle ${activeCycle.num} of ${session.cycles.length} · ${session.cycleMins}m`}
          </span>

          <div className="flex items-center gap-3">
            {session.prepare.accomplish && (
              <button
                type="button"
                onClick={onOpenSessionPlan}
                className="text-[11.5px] opacity-75 hover:opacity-100 transition-opacity truncate max-w-[220px]"
                title={session.prepare.accomplish}
              >
                {session.prepare.accomplish}
              </button>
            )}
            {activeCycle.completed && (
              <span
                className="font-medium"
                style={{
                  color:
                    activeCycle.completed === 'yes'
                      ? isLight
                        ? '#15803d'
                        : '#4ade80'
                      : activeCycle.completed === 'half'
                      ? isLight
                        ? '#b45309'
                        : '#f3ad65'
                      : isLight
                      ? '#b91c1c'
                      : '#f87171',
                }}
              >
                {activeCycle.completed === 'yes'
                  ? 'Hit'
                  : activeCycle.completed === 'half'
                  ? 'Half'
                  : 'Missed'}
              </span>
            )}
          </div>
        </div>

        {/* Row 1: Cycle Target */}
        <div
          className="compose-row py-4"
          style={{ borderBottom: `1px solid ${backdrop.lineColor}` }}
        >
          <label
            htmlFor="cycle-target"
            className="block text-[11.5px] font-medium mb-1.5"
            style={{ color: backdrop.mutedColor }}
          >
            Target
          </label>
          <textarea
            ref={targetInputRef}
            id="cycle-target"
            rows={1}
            value={activeCycle.target}
            onChange={(e) => onUpdateCycle({ target: e.target.value })}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey && !e.metaKey && !e.ctrlKey) {
                e.preventDefault();
                firstStepRef.current?.focus();
              }
            }}
            placeholder={`What gets done in ${session.cycleMins} minutes?`}
            className="w-full text-[22px] sm:text-[24px] font-medium tracking-[-0.02em] leading-snug bg-transparent resize-none overflow-hidden focus:outline-none placeholder:font-normal placeholder:opacity-40"
          />
        </div>

        {/* Row 2: First Action */}
        <div
          className="compose-row py-4"
          style={{ borderBottom: `1px solid ${backdrop.lineColor}` }}
        >
          <label
            htmlFor="cycle-first-step"
            className="block text-[11.5px] font-medium mb-1.5"
            style={{ color: backdrop.mutedColor }}
          >
            First action
          </label>
          <input
            ref={firstStepRef}
            id="cycle-first-step"
            type="text"
            value={activeCycle.firstStep}
            onChange={(e) => onUpdateCycle({ firstStep: e.target.value })}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.metaKey && !e.ctrlKey) {
                e.preventDefault();
                if (showHazards) hazardRef.current?.focus();
                else onStartSprint();
              }
            }}
            placeholder="e.g. Open the doc and write three headings"
            className="w-full text-[15px] bg-transparent focus:outline-none placeholder:opacity-45"
          />
        </div>

        {/* Row 3: Quick 1-Tap Energy & Morale Check-in (feeds the Reflection Pulse chart effortlessly) */}
        <div
          className="py-3.5 flex flex-wrap items-center justify-between gap-4"
          style={{ borderBottom: `1px solid ${backdrop.lineColor}` }}
        >
          <div className="flex items-center gap-2.5">
            <span className="text-[11.5px] font-medium" style={{ color: backdrop.mutedColor }}>
              Energy
            </span>
            <div className="inline-flex items-center gap-1" role="radiogroup" aria-label="Energy level">
              {LEVELS.map((lvl) => {
                const selected = activeCycle.energy === lvl;
                return (
                  <button
                    key={lvl}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => onUpdateCycle({ energy: lvl })}
                    className="px-2 py-0.5 rounded-[6px] text-[11.5px] font-medium transition-colors"
                    style={
                      selected
                        ? {
                            backgroundColor: isLight
                              ? 'rgba(22, 40, 33, 0.12)'
                              : 'rgba(243, 173, 101, 0.22)',
                            color: isLight ? backdrop.textColor : backdrop.accentColor,
                          }
                        : {
                            color: backdrop.mutedColor,
                            opacity: 0.75,
                          }
                    }
                  >
                    {lvl === 'Medium' ? 'Med' : lvl}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="text-[11.5px] font-medium" style={{ color: backdrop.mutedColor }}>
              Morale
            </span>
            <div className="inline-flex items-center gap-1" role="radiogroup" aria-label="Morale level">
              {LEVELS.map((lvl) => {
                const selected = activeCycle.morale === lvl;
                return (
                  <button
                    key={lvl}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => onUpdateCycle({ morale: lvl })}
                    className="px-2 py-0.5 rounded-[6px] text-[11.5px] font-medium transition-colors"
                    style={
                      selected
                        ? {
                            backgroundColor: isLight
                              ? 'rgba(22, 40, 33, 0.12)'
                              : 'rgba(243, 173, 101, 0.22)',
                            color: isLight ? backdrop.textColor : backdrop.accentColor,
                          }
                        : {
                            color: backdrop.mutedColor,
                            opacity: 0.75,
                          }
                    }
                  >
                    {lvl === 'Medium' ? 'Med' : lvl}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Progressive Disclosure: Hazards */}
        <div className="pt-3.5">
          <button
            type="button"
            onClick={() => setShowHazards((v) => !v)}
            className="inline-flex items-center gap-1.5 text-xs font-medium opacity-80 hover:opacity-100 transition-opacity"
            style={{ color: backdrop.mutedColor }}
          >
            {showHazards ? (
              <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            <span>
              {activeCycle.hazard
                ? `Watch out for: ${activeCycle.hazard}`
                : 'Likely distraction (optional)'}
            </span>
          </button>

          {showHazards && (
            <div
              className="mt-2.5 pb-3.5"
              style={{ borderBottom: `1px solid ${backdrop.lineColor}` }}
            >
              <input
                ref={hazardRef}
                id="cycle-hazard"
                type="text"
                value={activeCycle.hazard}
                onChange={(e) => onUpdateCycle({ hazard: e.target.value })}
                placeholder="Phone, Slack, email…"
                className="w-full text-[13.5px] bg-transparent focus:outline-none placeholder:opacity-45"
              />
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {learnedHazards.map((item) => {
                  const active = activeCycle.hazard === item;
                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={() => onUpdateCycle({ hazard: active ? '' : item })}
                      className="px-2.5 py-0.5 rounded-[6px] text-[11px] font-medium transition-colors whitespace-nowrap"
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
                      {item}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Clean Action Row */}
        <div className="mt-7 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onStartSprint}
            className="text-xs font-medium opacity-70 hover:opacity-100 transition-opacity"
            style={{ color: backdrop.mutedColor }}
          >
            Start blank
          </button>

          <button
            type="button"
            onClick={onStartSprint}
            className="inline-flex items-center gap-2 h-10 px-5 rounded-[10px] text-[13.5px] font-semibold tracking-tight transition-transform active:scale-[0.99] whitespace-nowrap shrink-0"
            style={{
              backgroundColor: backdrop.accentColor,
              color: backdrop.accentInk,
            }}
          >
            <span>
              {session.totalCycles === 1 ? 'Start Sprint' : `Start Cycle ${activeCycle.num}`}
            </span>
            <kbd className="font-mono-num text-[10px] px-1.5 py-0.5 rounded bg-black/15">
              ⌘↵
            </kbd>
          </button>
        </div>

        {/* Parked Thoughts — shown quietly only when captured */}
        {session.parked.length > 0 && (
          <div
            className="mt-8 pt-5"
            style={{ borderTop: `1px solid ${backdrop.lineColor}` }}
          >
            <div
              className="flex items-center justify-between text-xs mb-2"
              style={{ color: backdrop.mutedColor }}
            >
              <span className="font-medium">Parked thoughts</span>
              <span className="font-mono-num text-[11px]">
                {session.parked.filter((p) => !p.resolved).length} open
              </span>
            </div>
            <ul className="space-y-1">
              {session.parked.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => onToggleParkedResolved(item.id)}
                    className={`w-full text-left flex items-center gap-2 py-1 text-[13px] transition-opacity ${
                      item.resolved ? 'line-through opacity-45' : 'opacity-90 hover:opacity-100'
                    }`}
                  >
                    <span className="font-mono-num text-xs" style={{ color: backdrop.accentColor }}>
                      {item.resolved ? '✓' : '·'}
                    </span>
                    <span className="truncate">{item.text}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
