import { useEffect, useRef, useState } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import type { BackdropDefinition } from '../constants/backdrops';
import type { Level3, WorkCycle, WorkSession } from '../types/cycles';
import {
  formatDurationMins,
  getCycleStartTimeLabel,
  getTimedSessionMinutes,
} from '../utils/cyclesEngine';
import { AccordionDisclosure, DrawCheckbox, SlidingTabsTrack } from './Transitions';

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
  const [showCheckIn, setShowCheckIn] = useState(false);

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

  const checkInSummaryParts: string[] = [];
  if (activeCycle.energy && activeCycle.energy !== 'Medium') {
    checkInSummaryParts.push(`Energy: ${activeCycle.energy}`);
  }
  if (activeCycle.morale && activeCycle.morale !== 'Medium') {
    checkInSummaryParts.push(`Morale: ${activeCycle.morale}`);
  }
  if (activeCycle.hazard) {
    checkInSummaryParts.push(`Watch out: ${activeCycle.hazard}`);
  }

  return (
    <div className="w-full max-w-[620px] mx-auto px-5 sm:px-8 pt-6 pb-12">
      {/* Calm Header Row: Block Selector + Single Timing Pill */}
      <div
        className="flex flex-wrap items-center justify-between gap-2.5 pb-4"
        style={{ borderBottom: `1px solid ${backdrop.lineColor}` }}
      >
        {session.totalCycles === 1 ? (
          <span
            className="text-xs font-semibold tracking-tight px-2.5 py-1 rounded-[7px]"
            style={{
              backgroundColor: backdrop.accentColor,
              color: backdrop.accentInk,
            }}
          >
            Quick Sprint
          </span>
        ) : (
          <SlidingTabsTrack
            activeKey={`${session.selectedIdx}-${session.cycles.length}`}
            role="listbox"
            ariaLabel="Session blocks"
            className="gap-1.5 flex-wrap"
            pillClassName="rounded-[8px]"
            pillStyle={{ backgroundColor: backdrop.accentColor }}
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
                  data-tab-active={isSelected ? 'true' : 'false'}
                  onClick={() => onSelectCycle(idx)}
                  className="relative z-10 h-8 min-w-[34px] px-2.5 rounded-[8px] text-xs font-mono-num inline-flex items-center justify-center gap-1 transition-colors whitespace-nowrap shrink-0"
                  style={
                    isSelected
                      ? {
                          color: backdrop.accentInk,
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
                    <span style={{ color: isSelected ? backdrop.accentInk : markColor }}>
                      {mark}
                    </span>
                  ) : null}
                  <span>{isSelected ? `Block ${cy.num}` : cy.num}</span>
                </button>
              );
            })}
          </SlidingTabsTrack>
        )}

        <button
          type="button"
          onClick={() => setShowTiming((v) => !v)}
          aria-expanded={showTiming}
          title="Switch between Quick Sprint and Multi-Block Session"
          className="h-8 px-2.5 rounded-[8px] font-mono-num text-[11.5px] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
          style={{
            backgroundColor: showTiming ? subtleBg : 'transparent',
            border: `1px solid ${backdrop.lineColor}`,
            color: backdrop.mutedColor,
          }}
        >
          <SlidersHorizontal className="w-3 h-3 opacity-80" aria-hidden="true" />
          <span className="inline-flex items-center gap-1.5">
            <span>
              {session.totalCycles === 1
                ? `${session.cycleMins}m focus`
                : `${session.totalCycles} × ${session.cycleMins}m`}
            </span>
            <span
              className="px-1.5 py-0.5 rounded text-[10.5px] font-medium"
              style={{
                backgroundColor: isLight
                  ? 'rgba(22, 40, 33, 0.08)'
                  : 'rgba(243, 173, 101, 0.16)',
                color: isLight ? backdrop.textColor : backdrop.accentColor,
              }}
            >
              {session.breakMins}m break
            </span>
          </span>
        </button>
      </div>

      {/* Expandable Mode & Timing Drawer (21-accordion grid-row glide) */}
      <div className="t-acc" data-open={showTiming ? 'true' : 'false'}>
        <div className="t-acc-panel">
          <div className="t-acc-panel-inner">
            <div
              className="py-3.5 space-y-3 text-xs"
              style={{
                borderBottom: `1px solid ${backdrop.lineColor}`,
                color: backdrop.mutedColor,
              }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateSchedule({ totalCycles: 1, cycleMins: 30, breakMins: 5 })
                    }
                    className="px-2.5 py-1 rounded-[7px] font-medium transition-colors"
                    style={
                      session.totalCycles === 1
                        ? { backgroundColor: backdrop.accentColor, color: backdrop.accentInk }
                        : { backgroundColor: subtleBg, color: backdrop.textColor }
                    }
                  >
                    Quick Sprint (1)
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateSchedule({
                        totalCycles: session.totalCycles >= 2 ? session.totalCycles : 4,
                        cycleMins: 30,
                        breakMins: 10,
                      })
                    }
                    className="px-2.5 py-1 rounded-[7px] font-medium transition-colors"
                    style={
                      session.totalCycles > 1
                        ? { backgroundColor: backdrop.accentColor, color: backdrop.accentInk }
                        : { backgroundColor: subtleBg, color: backdrop.textColor }
                    }
                  >
                    Work Session (2–6)
                  </button>
                </div>
                <span className="font-mono-num text-[11px]">
                  {formatDurationMins(timedTotalMins)} total
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-3">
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
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Quiet High-Level Session Plan Context Strip (Multi-Block Sessions only) */}
      {session.totalCycles > 1 && (
        <div
          className="mt-4 px-3.5 py-2.5 rounded-[10px] flex items-center justify-between gap-3 text-xs"
          style={{
            backgroundColor: subtleBg,
            border: `1px solid ${backdrop.lineColor}`,
          }}
        >
          {session.prepare.accomplish.trim() ? (
            <>
              <div className="min-w-0 truncate">
                <span className="opacity-65 mr-1.5">Session goal:</span>
                <strong className="font-medium">{session.prepare.accomplish}</strong>
              </div>
              <button
                type="button"
                onClick={onOpenSessionPlan}
                className="shrink-0 text-[11.5px] opacity-75 hover:opacity-100 underline underline-offset-2"
                style={{ color: backdrop.mutedColor }}
              >
                Edit plan
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={onOpenSessionPlan}
              className="w-full text-left flex items-center justify-between gap-2 opacity-80 hover:opacity-100 transition-opacity"
              style={{ color: backdrop.mutedColor }}
            >
              <span>+ Set a big-picture goal for all {session.totalCycles} blocks</span>
              <span className="font-mono-num text-[11px]">Session →</span>
            </button>
          )}
        </div>
      )}

      {/* Focused Block Composer (Airy, Low Cognitive Load) */}
      <div className="pt-6">
        <div
          className="flex items-center justify-between text-xs mb-2 tabular-nums"
          style={{ color: backdrop.mutedColor }}
        >
          <span className="font-medium">
            {session.totalCycles === 1
              ? `Sprint · ${session.cycleMins}m`
              : `Block ${activeCycle.num} of ${session.cycles.length} · ${getCycleStartTimeLabel(
                  session,
                  session.selectedIdx
                )}`}
          </span>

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

        {/* Row 1: Target */}
        <div
          className="compose-row py-4"
          style={{ borderBottom: `1px solid ${backdrop.lineColor}` }}
        >
          <label
            htmlFor="cycle-target"
            className="block text-[11.5px] font-medium mb-1.5"
            style={{ color: backdrop.mutedColor }}
          >
            {session.totalCycles === 1 ? 'Target' : `Target for Block ${activeCycle.num}`}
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

        {/* Row 2: First Step */}
        <div
          className="compose-row py-4"
          style={{ borderBottom: `1px solid ${backdrop.lineColor}` }}
        >
          <label
            htmlFor="cycle-first-step"
            className="block text-[11.5px] font-medium mb-1.5"
            style={{ color: backdrop.mutedColor }}
          >
            First physical step <span className="opacity-60">(optional)</span>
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
                if (showCheckIn) hazardRef.current?.focus();
                else onStartSprint();
              }
            }}
            placeholder="e.g. Open the doc and write three headings"
            className="w-full text-[15px] bg-transparent focus:outline-none placeholder:opacity-45"
          />
        </div>

        {/* Progressive Disclosure: Energy, Morale & Likely Distraction (21-accordion) */}
        <AccordionDisclosure
          open={showCheckIn}
          onToggle={() => setShowCheckIn((v) => !v)}
          summaryColor={backdrop.mutedColor}
          className="pt-3.5"
          summary={
            checkInSummaryParts.length > 0
              ? checkInSummaryParts.join(' · ')
              : 'Energy, morale & likely distraction (optional)'
          }
        >
          <div
            className="pt-3 pb-4 space-y-3.5"
            style={{ borderBottom: `1px solid ${backdrop.lineColor}` }}
          >
            <div className="flex flex-wrap items-center justify-between gap-4">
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

            <div>
              <input
                ref={hazardRef}
                id="cycle-hazard"
                type="text"
                value={activeCycle.hazard}
                onChange={(e) => onUpdateCycle({ hazard: e.target.value })}
                placeholder="Most likely distraction (Phone, Slack, email…)"
                className="w-full text-[13.5px] bg-transparent focus:outline-none placeholder:opacity-45"
              />
              <div className="mt-2 flex flex-wrap gap-1.5">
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
          </div>
        </AccordionDisclosure>

        {/* Single Clean Action Row */}
        <div className="mt-7 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onStartSprint}
            className="text-xs font-medium opacity-70 hover:opacity-100 transition-opacity"
            style={{ color: backdrop.mutedColor }}
          >
            Start without writing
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
              {session.totalCycles === 1 ? 'Start Sprint' : `Start Block ${activeCycle.num}`}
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
            <ul className="space-y-1.5">
              {session.parked.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => onToggleParkedResolved(item.id)}
                    className={`w-full text-left flex items-center gap-2.5 py-1 text-[13px] transition-opacity ${
                      item.resolved ? 'line-through opacity-50' : 'opacity-90 hover:opacity-100'
                    }`}
                  >
                    <DrawCheckbox
                      checked={item.resolved}
                      accentColor={backdrop.accentColor}
                      accentInk={backdrop.accentInk}
                      borderColor={backdrop.lineColor}
                      size={15}
                    />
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
