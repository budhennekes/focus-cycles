import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowLeft, ArrowRight, ChevronRight, Layers, Volume2, Zap } from 'lucide-react';
import type { BackdropDefinition } from '../constants/backdrops';
import type { SoundPreset, WorkSession } from '../types/cycles';
import {
  COMMON_HAZARDS,
  formatDurationMins,
  getSessionEndTimeLabel,
  getTimedSessionMinutes,
} from '../utils/cyclesEngine';
import { SOUND_PRESETS } from '../utils/focusAudio';
import { AppLogo } from './AppLogo';
import { ResizeContainer, SlidingTabsTrack } from './Transitions';

export interface OnboardingAnswers {
  sessionGoal: string;
  sessionDone: string;
  blockTarget: string;
  firstStep: string;
  hazard: string;
}

interface WelcomeOnboardingProps {
  session: WorkSession;
  backdrop: BackdropDefinition;
  sound: SoundPreset;
  isMacElectron: boolean;
  onSelectCadence: (preset: { totalCycles: number; cycleMins: number; breakMins: number }) => void;
  onNextBackdrop: () => void;
  onSelectSound: (preset: SoundPreset) => void;
  onComplete: (answers: OnboardingAnswers, startImmediately: boolean) => void;
  onSkip: () => void;
}

type FlowMode = 'sprint' | 'session';
type StepId = 'choose' | 'session-plan' | 'block-one';

const SPRINT_DURATIONS = [25, 30, 45, 60];
const SESSION_BLOCK_COUNTS = [2, 3, 4, 5, 6];
const SESSION_FOCUS_DURATIONS = [25, 30, 40, 50];
const SESSION_BREAK_DURATIONS = [5, 10, 15];

export function WelcomeOnboarding({
  session,
  backdrop,
  sound,
  isMacElectron,
  onSelectCadence,
  onNextBackdrop,
  onSelectSound,
  onComplete,
  onSkip,
}: WelcomeOnboardingProps) {
  const [flowMode, setFlowMode] = useState<FlowMode>(() =>
    session.totalCycles === 1 ? 'sprint' : 'session'
  );
  const [step, setStep] = useState<StepId>('choose');
  const [pageDir, setPageDir] = useState<1 | -1>(1);

  const [sessionGoal, setSessionGoal] = useState(() => session.prepare.accomplish || '');
  const [sessionDone, setSessionDone] = useState(() => session.prepare.complete || '');
  const [hazard, setHazard] = useState(
    () => session.prepare.risks || session.cycles[0]?.hazard || ''
  );
  const [blockTarget, setBlockTarget] = useState(() => session.cycles[0]?.target || '');
  const [firstStep, setFirstStep] = useState(() => session.cycles[0]?.firstStep || '');

  const sessionGoalRef = useRef<HTMLInputElement | null>(null);
  const sessionDoneRef = useRef<HTMLInputElement | null>(null);
  const blockTargetRef = useRef<HTMLInputElement | null>(null);
  const firstStepRef = useRef<HTMLInputElement | null>(null);

  const isLight = backdrop.isLight;

  useEffect(() => {
    if (step === 'session-plan') {
      window.setTimeout(() => sessionGoalRef.current?.focus(), 40);
    } else if (step === 'block-one') {
      window.setTimeout(() => blockTargetRef.current?.focus(), 40);
    }
  }, [step]);

  function selectMode(nextMode: FlowMode) {
    setFlowMode(nextMode);
    if (nextMode === 'sprint') {
      onSelectCadence({
        totalCycles: 1,
        cycleMins: SPRINT_DURATIONS.includes(session.cycleMins) ? session.cycleMins : 30,
        breakMins: 5,
      });
    } else {
      const nextCount = session.totalCycles >= 2 ? session.totalCycles : 4;
      const nextMins = [30, 40, 50].includes(session.cycleMins) ? session.cycleMins : 30;
      onSelectCadence({
        totalCycles: nextCount,
        cycleMins: nextMins,
        breakMins: 10,
      });
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (step === 'choose') {
      setPageDir(1);
      setStep(flowMode === 'sprint' ? 'block-one' : 'session-plan');
      return;
    }
    if (step === 'session-plan') {
      setPageDir(1);
      setStep('block-one');
      return;
    }
    onComplete(
      {
        sessionGoal: flowMode === 'session' ? sessionGoal : '',
        sessionDone: flowMode === 'session' ? sessionDone : '',
        blockTarget,
        firstStep,
        hazard,
      },
      true
    );
  }

  function handleBack() {
    setPageDir(-1);
    if (step === 'block-one') {
      setStep(flowMode === 'session' ? 'session-plan' : 'choose');
    } else if (step === 'session-plan') {
      setStep('choose');
    }
  }

  const totalSteps = flowMode === 'sprint' ? 2 : 3;
  const currentStepNum =
    step === 'choose' ? 1 : step === 'session-plan' ? 2 : flowMode === 'sprint' ? 2 : 3;
  const progressPct = Math.round((currentStepNum / totalSteps) * 100);

  const timedMins = getTimedSessionMinutes(
    session.totalCycles,
    session.cycleMins,
    session.breakMins
  );

  const subtleBg = isLight ? 'rgba(0,0,0,0.035)' : 'rgba(255,255,255,0.045)';
  const chipStyle = isLight
    ? 'bg-black/[0.06] hover:bg-black/[0.11] text-[#162821] border border-black/[0.10]'
    : 'bg-[#0e1e28]/60 hover:bg-[#0e1e28]/80 text-[#f4f3ee] border border-white/[0.18] backdrop-blur-md';

  return (
    <div
      role="region"
      aria-label="Welcome to Focus Cycles"
      className="relative z-20 flex flex-col h-full w-full overflow-hidden select-none"
      style={{ color: backdrop.textColor }}
    >
      {/* Minimal top bar */}
      <header
        className={`app-drag h-[52px] flex items-center justify-between px-5 shrink-0 ${
          isMacElectron ? 'pl-[84px]' : ''
        }`}
      >
        <div className="flex items-center gap-2.5 app-no-drag">
          <AppLogo isLight={isLight} size={23} accentColor={backdrop.accentColor} />
          <span className="text-[13.5px] font-semibold tracking-[-0.015em]">Focus Cycles</span>
        </div>

        <button
          type="button"
          onClick={onNextBackdrop}
          title="Next scene (B)"
          className={`app-no-drag h-8 px-3 rounded-full text-xs font-medium inline-flex items-center gap-1 transition-colors whitespace-nowrap ${chipStyle}`}
        >
          <span>{backdrop.name}</span>
          <ChevronRight className="w-3.5 h-3.5 opacity-75" aria-hidden="true" />
        </button>
      </header>

      {/* Centered Frosted Card */}
      <div className="flex-1 flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
        <form
          onSubmit={handleSubmit}
          className="relative w-full max-w-[548px] rounded-[16px] backdrop-blur-2xl shadow-[0_28px_80px_rgba(0,0,0,0.42)] overflow-hidden animate-modal-snap"
          style={{
            backgroundColor: backdrop.panelBgElevated,
            border: `1px solid ${backdrop.lineColor}`,
            color: backdrop.textColor,
          }}
        >
          {/* 2px Progress Hairline */}
          <div className="h-[2px] w-full" style={{ backgroundColor: backdrop.lineColor }}>
            <div
              className="h-full transition-[width] duration-300 ease-out"
              style={{ width: `${progressPct}%`, backgroundColor: backdrop.accentColor }}
            />
          </div>

          <ResizeContainer>
            <div
              key={step}
              className="p-6 sm:p-8 t-page-enter"
              style={{ ['--t-page-dir' as string]: String(pageDir) }}
            >
            {/* ==================== STEP 1: SPRINT VS SESSION ==================== */}
            {step === 'choose' && (
              <div>
                <div className="flex items-baseline justify-between gap-2">
                  <h1 className="font-editorial text-[30px] sm:text-[34px] font-normal leading-[1.1]">
                    How are you working?
                  </h1>
                  <span
                    className="font-mono-num text-[11px] shrink-0"
                    style={{ color: backdrop.mutedColor }}
                  >
                    1 / {totalSteps}
                  </span>
                </div>

                <p
                  className="mt-2 text-[13.5px] leading-relaxed"
                  style={{ color: backdrop.mutedColor }}
                >
                  Jump into one quick sprint, or plan a multi-block session from the top down.
                </p>

                {/* Two Clear Path Cards */}
                <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3" role="radiogroup" aria-label="Work mode">
                  <button
                    type="button"
                    role="radio"
                    aria-checked={flowMode === 'sprint'}
                    onClick={() => selectMode('sprint')}
                    className="p-4 rounded-[12px] text-left transition-all flex flex-col justify-between"
                    style={
                      flowMode === 'sprint'
                        ? {
                            backgroundColor: isLight
                              ? 'rgba(22, 40, 33, 0.08)'
                              : 'rgba(243, 173, 101, 0.14)',
                            border: `1.5px solid ${backdrop.accentColor}`,
                          }
                        : {
                            backgroundColor: subtleBg,
                            border: `1px solid ${backdrop.lineColor}`,
                          }
                    }
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[14.5px] font-semibold tracking-tight">
                        Quick Sprint
                      </span>
                      <Zap
                        className="w-4 h-4 shrink-0"
                        style={{
                          color: flowMode === 'sprint' ? backdrop.accentColor : backdrop.mutedColor,
                        }}
                        aria-hidden="true"
                      />
                    </div>
                    <p
                      className="mt-1.5 text-[12.5px] leading-snug"
                      style={{ color: backdrop.mutedColor }}
                    >
                      1 block. Name one task and start right away.
                    </p>
                  </button>

                  <button
                    type="button"
                    role="radio"
                    aria-checked={flowMode === 'session'}
                    onClick={() => selectMode('session')}
                    className="p-4 rounded-[12px] text-left transition-all flex flex-col justify-between"
                    style={
                      flowMode === 'session'
                        ? {
                            backgroundColor: isLight
                              ? 'rgba(22, 40, 33, 0.08)'
                              : 'rgba(243, 173, 101, 0.14)',
                            border: `1.5px solid ${backdrop.accentColor}`,
                          }
                        : {
                            backgroundColor: subtleBg,
                            border: `1px solid ${backdrop.lineColor}`,
                          }
                    }
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[14.5px] font-semibold tracking-tight">
                        Work Session
                      </span>
                      <Layers
                        className="w-4 h-4 shrink-0"
                        style={{
                          color: flowMode === 'session' ? backdrop.accentColor : backdrop.mutedColor,
                        }}
                        aria-hidden="true"
                      />
                    </div>
                    <p
                      className="mt-1.5 text-[12.5px] leading-snug"
                      style={{ color: backdrop.mutedColor }}
                    >
                      2–6 blocks. Set one big goal first, then work block by block.
                    </p>
                  </button>
                </div>

                {/* Contextual Timing Row */}
                {flowMode === 'sprint' ? (
                  <div
                    className="mt-5 pt-4 space-y-3"
                    style={{ borderTop: `1px solid ${backdrop.lineColor}` }}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-xs font-medium" style={{ color: backdrop.mutedColor }}>
                        Sprint length
                      </span>
                      <SlidingTabsTrack
                        activeKey={session.cycleMins}
                        className="gap-1 p-0.5 rounded-[10px]"
                        pillClassName="rounded-[8px]"
                        pillStyle={{ backgroundColor: backdrop.accentColor }}
                      >
                        {SPRINT_DURATIONS.map((mins) => {
                          const active = session.cycleMins === mins;
                          return (
                            <button
                              key={mins}
                              type="button"
                              data-tab-active={active ? 'true' : 'false'}
                              onClick={() =>
                                onSelectCadence({
                                  totalCycles: 1,
                                  cycleMins: mins,
                                  breakMins: session.breakMins || 5,
                                })
                              }
                              className="relative z-10 h-8 px-3 rounded-[8px] font-mono-num text-xs font-medium transition-colors"
                              style={{
                                color: active ? backdrop.accentInk : backdrop.textColor,
                              }}
                            >
                              {mins}m
                            </button>
                          );
                        })}
                      </SlidingTabsTrack>
                    </div>

                    <div
                      className="flex flex-wrap items-center justify-between gap-2 text-[11.5px] font-mono-num pt-1"
                      style={{ color: backdrop.mutedColor }}
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <span>{session.cycleMins}m focus</span>
                        <span className="opacity-50">·</span>
                        <span
                          className="px-1.5 py-0.5 rounded font-medium"
                          style={{
                            backgroundColor: isLight
                              ? 'rgba(22, 40, 33, 0.08)'
                              : 'rgba(243, 173, 101, 0.16)',
                            color: isLight ? backdrop.textColor : backdrop.accentColor,
                          }}
                        >
                          {session.breakMins}m break &amp; review
                        </span>
                      </span>
                      <span>Ends {getSessionEndTimeLabel(session)}</span>
                    </div>
                  </div>
                ) : (
                  <div
                    className="mt-5 pt-4 space-y-3"
                    style={{ borderTop: `1px solid ${backdrop.lineColor}` }}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-xs font-medium" style={{ color: backdrop.mutedColor }}>
                        How many blocks?
                      </span>
                      <SlidingTabsTrack
                        activeKey={session.totalCycles}
                        className="gap-1 p-0.5 rounded-[10px]"
                        pillClassName="rounded-[8px]"
                        pillStyle={{ backgroundColor: backdrop.accentColor }}
                      >
                        {SESSION_BLOCK_COUNTS.map((count) => {
                          const active = session.totalCycles === count;
                          return (
                            <button
                              key={count}
                              type="button"
                              data-tab-active={active ? 'true' : 'false'}
                              onClick={() =>
                                onSelectCadence({
                                  totalCycles: count,
                                  cycleMins: session.cycleMins,
                                  breakMins: session.breakMins,
                                })
                              }
                              className="relative z-10 h-8 w-8 rounded-[8px] font-mono-num text-xs font-semibold transition-colors"
                              style={{
                                color: active ? backdrop.accentInk : backdrop.textColor,
                              }}
                            >
                              {count}
                            </button>
                          );
                        })}
                      </SlidingTabsTrack>
                    </div>

                    <div className="flex items-center justify-between gap-3">
                      <span className="text-xs font-medium" style={{ color: backdrop.mutedColor }}>
                        Focus length
                      </span>
                      <SlidingTabsTrack
                        activeKey={session.cycleMins}
                        className="gap-1 p-0.5 rounded-[10px]"
                        pillClassName="rounded-[8px]"
                        pillStyle={{ backgroundColor: backdrop.accentColor }}
                      >
                        {SESSION_FOCUS_DURATIONS.map((mins) => {
                          const active = session.cycleMins === mins;
                          return (
                            <button
                              key={mins}
                              type="button"
                              data-tab-active={active ? 'true' : 'false'}
                              onClick={() =>
                                onSelectCadence({
                                  totalCycles: session.totalCycles,
                                  cycleMins: mins,
                                  breakMins: session.breakMins,
                                })
                              }
                              className="relative z-10 h-8 px-2.5 rounded-[8px] font-mono-num text-[11.5px] font-medium transition-colors"
                              style={{
                                color: active ? backdrop.accentInk : backdrop.textColor,
                              }}
                            >
                              {mins}m
                            </button>
                          );
                        })}
                      </SlidingTabsTrack>
                    </div>

                    <div className="flex items-center justify-between gap-3">
                      <span className="text-xs font-medium" style={{ color: backdrop.mutedColor }}>
                        Break length
                      </span>
                      <SlidingTabsTrack
                        activeKey={session.breakMins}
                        className="gap-1 p-0.5 rounded-[10px]"
                        pillClassName="rounded-[8px]"
                        pillStyle={{ backgroundColor: backdrop.accentColor }}
                      >
                        {SESSION_BREAK_DURATIONS.map((mins) => {
                          const active = session.breakMins === mins;
                          return (
                            <button
                              key={mins}
                              type="button"
                              data-tab-active={active ? 'true' : 'false'}
                              onClick={() =>
                                onSelectCadence({
                                  totalCycles: session.totalCycles,
                                  cycleMins: session.cycleMins,
                                  breakMins: mins,
                                })
                              }
                              className="relative z-10 h-8 px-3 rounded-[8px] font-mono-num text-[11.5px] font-medium transition-colors"
                              style={{
                                color: active ? backdrop.accentInk : backdrop.textColor,
                              }}
                            >
                              {mins}m
                            </button>
                          );
                        })}
                      </SlidingTabsTrack>
                    </div>

                    <div
                      className="flex flex-wrap items-center justify-between gap-2 text-[11.5px] font-mono-num pt-1"
                      style={{ color: backdrop.mutedColor }}
                    >
                      <span className="inline-flex items-center gap-1.5 flex-wrap">
                        <span>
                          {session.totalCycles} × {session.cycleMins}m focus
                        </span>
                        <span className="opacity-50">·</span>
                        <span
                          className="px-1.5 py-0.5 rounded font-medium"
                          style={{
                            backgroundColor: isLight
                              ? 'rgba(22, 40, 33, 0.08)'
                              : 'rgba(243, 173, 101, 0.16)',
                            color: isLight ? backdrop.textColor : backdrop.accentColor,
                          }}
                        >
                          {session.breakMins}m breaks
                        </span>
                        <span className="opacity-50">·</span>
                        <span>{formatDurationMins(timedMins)}</span>
                      </span>
                      <span>Ends {getSessionEndTimeLabel(session)}</span>
                    </div>
                  </div>
                )}

                <div className="mt-7 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={onSkip}
                    className="text-xs font-medium opacity-70 hover:opacity-100 transition-opacity"
                    style={{ color: backdrop.mutedColor }}
                  >
                    Skip to Studio
                  </button>

                  <button
                    type="submit"
                    className="inline-flex items-center gap-2 h-10 px-5 rounded-[10px] text-[13.5px] font-semibold tracking-tight transition-transform active:scale-[0.99] whitespace-nowrap"
                    style={{
                      backgroundColor: backdrop.accentColor,
                      color: backdrop.accentInk,
                    }}
                  >
                    <span>
                      {flowMode === 'sprint'
                        ? 'Set Sprint Target'
                        : `Plan ${session.totalCycles}-Block Session`}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}

            {/* ==================== STEP 2 (SESSION ONLY): HIGH-LEVEL PLAN ==================== */}
            {step === 'session-plan' && (
              <div>
                <div className="flex items-baseline justify-between gap-2">
                  <span
                    className="font-mono-num text-[11px] font-medium tracking-[0.04em] uppercase"
                    style={{ color: backdrop.accentColor }}
                  >
                    Big Picture · All {session.totalCycles} Blocks
                  </span>
                  <span
                    className="font-mono-num text-[11px] shrink-0"
                    style={{ color: backdrop.mutedColor }}
                  >
                    2 / 3
                  </span>
                </div>

                <h1 className="mt-1.5 font-editorial text-[28px] sm:text-[32px] font-normal leading-[1.12]">
                  What's the main goal for these {session.totalCycles} blocks?
                </h1>
                <p
                  className="mt-1.5 text-[13px] leading-relaxed"
                  style={{ color: backdrop.mutedColor }}
                >
                  Zoom out first. Next, you'll pick the small target for Block 1.
                </p>

                <div
                  className="mt-5 pb-3"
                  style={{ borderBottom: `1px solid ${backdrop.lineColor}` }}
                >
                  <label
                    htmlFor="onboard-session-goal"
                    className="block text-[11.5px] font-medium mb-1.5"
                    style={{ color: backdrop.mutedColor }}
                  >
                    Session goal
                  </label>
                  <input
                    ref={sessionGoalRef}
                    id="onboard-session-goal"
                    type="text"
                    value={sessionGoal}
                    onChange={(e) => setSessionGoal(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.metaKey && !e.ctrlKey) {
                        e.preventDefault();
                        sessionDoneRef.current?.focus();
                      }
                    }}
                    placeholder="Finish the Q3 memo, rebuild auth, ship landing page…"
                    className="w-full text-[17.5px] font-medium tracking-tight bg-transparent focus:outline-none placeholder:font-normal placeholder:opacity-40"
                  />
                </div>

                <div
                  className="mt-4 pb-3"
                  style={{ borderBottom: `1px solid ${backdrop.lineColor}` }}
                >
                  <label
                    htmlFor="onboard-session-done"
                    className="block text-[11.5px] font-medium mb-1.5"
                    style={{ color: backdrop.mutedColor }}
                  >
                    How will you know it's done?{' '}
                    <span className="opacity-65">(optional)</span>
                  </label>
                  <input
                    ref={sessionDoneRef}
                    id="onboard-session-done"
                    type="text"
                    value={sessionDone}
                    onChange={(e) => setSessionDone(e.target.value)}
                    placeholder="Draft edited and shared with the team…"
                    className="w-full text-[14.5px] bg-transparent focus:outline-none placeholder:opacity-45"
                  />
                </div>

                <div className="mt-4">
                  <div
                    className="text-[11.5px] font-medium mb-2"
                    style={{ color: backdrop.mutedColor }}
                  >
                    Most likely distraction <span className="opacity-65">(optional)</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {COMMON_HAZARDS.map((item) => {
                      const active = hazard === item;
                      return (
                        <button
                          key={item}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setHazard(active ? '' : item)}
                          className="px-2.5 py-1 rounded-[6px] text-[11.5px] font-medium transition-colors"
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

                <div className="mt-7 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={handleBack}
                    className="inline-flex items-center gap-1.5 text-xs font-medium opacity-75 hover:opacity-100 transition-opacity"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Back</span>
                  </button>

                  <button
                    type="submit"
                    className="inline-flex items-center gap-2 h-10 px-5 rounded-[10px] text-[13.5px] font-semibold tracking-tight transition-transform active:scale-[0.99] whitespace-nowrap"
                    style={{
                      backgroundColor: backdrop.accentColor,
                      color: backdrop.accentInk,
                    }}
                  >
                    <span>Plan Block 1</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}

            {/* ==================== FINAL STEP: SPRINT OR BLOCK 1 ==================== */}
            {step === 'block-one' && (
              <div>
                {/* Pin the big-picture goal quietly at the top when zooming into Block 1 */}
                {flowMode === 'session' && sessionGoal.trim() && (
                  <div
                    className="mb-4 px-3 py-2 rounded-[9px] flex items-center justify-between gap-2 text-xs"
                    style={{
                      backgroundColor: subtleBg,
                      border: `1px solid ${backdrop.lineColor}`,
                    }}
                  >
                    <span className="truncate">
                      <span className="opacity-65 mr-1.5">Session goal:</span>
                      <strong className="font-medium">{sessionGoal.trim()}</strong>
                    </span>
                    <span
                      className="font-mono-num text-[10.5px] shrink-0"
                      style={{ color: backdrop.mutedColor }}
                    >
                      {session.totalCycles} blocks
                    </span>
                  </div>
                )}

                <div className="flex items-baseline justify-between gap-2">
                  <span
                    className="font-mono-num text-[11px] font-medium tracking-[0.04em] uppercase"
                    style={{ color: backdrop.accentColor }}
                  >
                    {flowMode === 'sprint'
                      ? `Quick Sprint · ${session.cycleMins} min`
                      : `Block 1 of ${session.totalCycles} · ${session.cycleMins} min`}
                  </span>
                  <span
                    className="font-mono-num text-[11px] shrink-0"
                    style={{ color: backdrop.mutedColor }}
                  >
                    {currentStepNum} / {totalSteps}
                  </span>
                </div>

                <h1 className="mt-1.5 font-editorial text-[28px] sm:text-[32px] font-normal leading-[1.12]">
                  {flowMode === 'sprint'
                    ? 'What gets done in this sprint?'
                    : 'Now zoom in: Block 1.'}
                </h1>

                <div
                  className="mt-5 pb-3"
                  style={{ borderBottom: `1px solid ${backdrop.lineColor}` }}
                >
                  <label
                    htmlFor="onboard-block-target"
                    className="block text-[11.5px] font-medium mb-1.5"
                    style={{ color: backdrop.mutedColor }}
                  >
                    {flowMode === 'sprint' ? 'Target' : 'Target for Block 1'}
                  </label>
                  <input
                    ref={blockTargetRef}
                    id="onboard-block-target"
                    type="text"
                    value={blockTarget}
                    onChange={(e) => setBlockTarget(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.metaKey && !e.ctrlKey) {
                        e.preventDefault();
                        firstStepRef.current?.focus();
                      }
                    }}
                    placeholder={
                      flowMode === 'sprint'
                        ? 'Draft the memo, fix auth bug, answer key emails…'
                        : 'Outline the 3 sections, pull the metrics, write intro…'
                    }
                    className="w-full text-[17.5px] font-medium tracking-tight bg-transparent focus:outline-none placeholder:font-normal placeholder:opacity-40"
                  />
                </div>

                <div
                  className="mt-4 pb-3"
                  style={{ borderBottom: `1px solid ${backdrop.lineColor}` }}
                >
                  <label
                    htmlFor="onboard-first-step"
                    className="block text-[11.5px] font-medium mb-1.5"
                    style={{ color: backdrop.mutedColor }}
                  >
                    First physical step{' '}
                    <span className="opacity-65">(optional — makes starting easy)</span>
                  </label>
                  <input
                    ref={firstStepRef}
                    id="onboard-first-step"
                    type="text"
                    value={firstStep}
                    onChange={(e) => setFirstStep(e.target.value)}
                    placeholder="Open the doc and type three headings…"
                    className="w-full text-[14.5px] bg-transparent focus:outline-none placeholder:opacity-45"
                  />
                </div>

                {/* Live Soundscape Picker */}
                <div className="mt-4">
                  <div
                    className="flex items-center gap-1.5 text-[11.5px] font-medium mb-2"
                    style={{ color: backdrop.mutedColor }}
                  >
                    <Volume2 className="w-3.5 h-3.5 opacity-80" aria-hidden="true" />
                    <span>Focus sound</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Focus sound">
                    {SOUND_PRESETS.map((preset) => {
                      const active = sound === preset.id;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          onClick={() => onSelectSound(preset.id)}
                          className="px-3 py-1.5 rounded-[8px] text-xs font-medium transition-colors"
                          style={
                            active
                              ? {
                                  backgroundColor: backdrop.accentColor,
                                  color: backdrop.accentInk,
                                  border: `1px solid ${backdrop.accentColor}`,
                                }
                              : {
                                  backgroundColor: subtleBg,
                                  color: backdrop.textColor,
                                  border: `1px solid ${backdrop.lineColor}`,
                                }
                          }
                        >
                          {preset.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="mt-7 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={handleBack}
                    className="inline-flex items-center gap-1.5 text-xs font-medium opacity-75 hover:opacity-100 transition-opacity"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Back</span>
                  </button>

                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() =>
                        onComplete(
                          {
                            sessionGoal: flowMode === 'session' ? sessionGoal : '',
                            sessionDone: flowMode === 'session' ? sessionDone : '',
                            blockTarget,
                            firstStep,
                            hazard,
                          },
                          false
                        )
                      }
                      className="text-xs font-medium px-3 py-2 rounded-[8px] opacity-80 hover:opacity-100 transition-opacity whitespace-nowrap"
                      style={{ border: `1px solid ${backdrop.lineColor}` }}
                    >
                      Open Studio
                    </button>

                    <button
                      type="submit"
                      className="inline-flex items-center gap-2 h-10 px-5 rounded-[10px] text-[13.5px] font-semibold tracking-tight transition-transform active:scale-[0.99] whitespace-nowrap"
                      style={{
                        backgroundColor: backdrop.accentColor,
                        color: backdrop.accentInk,
                      }}
                    >
                      <span>{flowMode === 'sprint' ? 'Start Sprint' : 'Start Block 1'}</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
            )}
            </div>
          </ResizeContainer>
        </form>
      </div>
    </div>
  );
}
