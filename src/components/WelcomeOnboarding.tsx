import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowLeft, ArrowRight, ChevronRight, Volume2 } from 'lucide-react';
import type { BackdropDefinition } from '../constants/backdrops';
import type { SoundPreset, WorkSession } from '../types/cycles';
import {
  CADENCE_PRESETS,
  COMMON_HAZARDS,
  getCycleStartTimeLabel,
  getSessionEndTimeLabel,
} from '../utils/cyclesEngine';
import { SOUND_PRESETS } from '../utils/focusAudio';
import { AppLogo } from './AppLogo';

export interface OnboardingAnswers {
  goal: string;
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
  const [step, setStep] = useState<0 | 1>(0);
  const [goal, setGoal] = useState(
    () => session.prepare.accomplish || session.cycles[0]?.target || ''
  );
  const [firstStep, setFirstStep] = useState(() => session.cycles[0]?.firstStep || '');
  const [showFirstStep, setShowFirstStep] = useState(() => Boolean(session.cycles[0]?.firstStep));
  const [hazard, setHazard] = useState(
    () => session.cycles[0]?.hazard || session.prepare.risks || ''
  );

  const goalRef = useRef<HTMLInputElement | null>(null);
  const firstStepRef = useRef<HTMLInputElement | null>(null);
  const hazardRef = useRef<HTMLInputElement | null>(null);

  const isLight = backdrop.isLight;

  useEffect(() => {
    if (step === 0) {
      window.setTimeout(() => goalRef.current?.focus(), 40);
    } else {
      window.setTimeout(() => hazardRef.current?.focus(), 40);
    }
  }, [step]);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (step === 0) {
      setStep(1);
      return;
    }
    onComplete({ goal, firstStep, hazard }, true);
  }

  const progressPct = step === 0 ? 50 : 100;
  const chipStyle = isLight
    ? 'bg-black/[0.06] hover:bg-black/[0.11] text-[#162821] border border-black/[0.10]'
    : 'bg-[#0e1e28]/60 hover:bg-[#0e1e28]/80 text-[#f4f3ee] border border-white/[0.18] backdrop-blur-md';

  const revealFirstStep = showFirstStep || goal.trim().length > 0;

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
          className="relative w-full max-w-[540px] rounded-[16px] backdrop-blur-2xl shadow-[0_28px_80px_rgba(0,0,0,0.42)] overflow-hidden animate-modal-snap"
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

          <div className="p-6 sm:p-8">
            {/* STEP 1: Plain-English Rhythm + Live Cadence + Immediate Target */}
            {step === 0 && (
              <div>
                <div className="flex items-baseline justify-between gap-2">
                  <h1 className="font-editorial text-[30px] sm:text-[34px] font-normal leading-[1.1]">
                    Focus in short, clear blocks.
                  </h1>
                  <span
                    className="font-mono-num text-[11px] shrink-0"
                    style={{ color: backdrop.mutedColor }}
                  >
                    1 / 2
                  </span>
                </div>

                <p
                  className="mt-2 text-[13px] leading-relaxed"
                  style={{ color: backdrop.mutedColor }}
                >
                  Each cycle pairs one concrete target with a quick check-in when the bell rings.
                </p>

                {/* 3-Beat Visual Loop Strip (teaches the method in 3 seconds) */}
                <div
                  className="mt-4 grid grid-cols-3 gap-2 py-2.5 px-3 rounded-[10px]"
                  style={{
                    backgroundColor: isLight ? 'rgba(0,0,0,0.035)' : 'rgba(255,255,255,0.04)',
                    border: `1px solid ${backdrop.lineColor}`,
                  }}
                >
                  <div>
                    <div
                      className="font-mono-num text-[10px] font-semibold"
                      style={{ color: backdrop.accentColor }}
                    >
                      1 · PLAN (60s)
                    </div>
                    <div className="mt-0.5 text-[11.5px] leading-snug opacity-90">
                      Pick target &amp; first step
                    </div>
                  </div>
                  <div>
                    <div
                      className="font-mono-num text-[10px] font-semibold"
                      style={{ color: backdrop.accentColor }}
                    >
                      2 · FOCUS
                    </div>
                    <div className="mt-0.5 text-[11.5px] leading-snug opacity-90">
                      Park distractions with D
                    </div>
                  </div>
                  <div>
                    <div
                      className="font-mono-num text-[10px] font-semibold"
                      style={{ color: backdrop.accentColor }}
                    >
                      3 · REVIEW
                    </div>
                    <div className="mt-0.5 text-[11.5px] leading-snug opacity-90">
                      Score Yes / Half / No
                    </div>
                  </div>
                </div>

                {/* Cadence Picker */}
                <div
                  className="mt-4 grid grid-cols-3 gap-2"
                  role="radiogroup"
                  aria-label="Session length"
                >
                  {CADENCE_PRESETS.map((r) => {
                    const selected =
                      session.totalCycles === r.totalCycles &&
                      session.cycleMins === r.cycleMins &&
                      session.breakMins === r.breakMins;
                    return (
                      <button
                        key={r.id}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() =>
                          onSelectCadence({
                            totalCycles: r.totalCycles,
                            cycleMins: r.cycleMins,
                            breakMins: r.breakMins,
                          })
                        }
                        className="px-3 py-2.5 rounded-[10px] text-left transition-all"
                        style={
                          selected
                            ? {
                                backgroundColor: backdrop.accentColor,
                                color: backdrop.accentInk,
                                border: `1px solid ${backdrop.accentColor}`,
                              }
                            : {
                                backgroundColor: isLight
                                  ? 'rgba(0,0,0,0.035)'
                                  : 'rgba(255,255,255,0.04)',
                                color: backdrop.textColor,
                                border: `1px solid ${backdrop.lineColor}`,
                              }
                        }
                      >
                        <div className="text-[12.5px] font-semibold tracking-tight">{r.title}</div>
                        <div
                          className="mt-0.5 font-mono-num text-[11px]"
                          style={{ opacity: selected ? 0.85 : 0.72 }}
                        >
                          {r.meta}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Live Visual Timeline Strip */}
                <div className="mt-3 flex items-center gap-1.5">
                  {session.cycles.map((c, idx) => (
                    <div key={c.id} className="flex-1 min-w-0">
                      <div
                        className="h-[3px] rounded-full"
                        style={{
                          backgroundColor: idx === 0 ? backdrop.accentColor : backdrop.lineColor,
                        }}
                      />
                      <div
                        className="mt-1 font-mono-num text-[10px] truncate"
                        style={{ color: backdrop.mutedColor }}
                      >
                        {getCycleStartTimeLabel(session, idx)}
                      </div>
                    </div>
                  ))}
                  <span
                    className="font-mono-num text-[10px] pl-1 shrink-0 self-end"
                    style={{ color: backdrop.mutedColor }}
                  >
                    → {getSessionEndTimeLabel(session)}
                  </span>
                </div>

                {/* Immediate Target Input */}
                <div
                  className="mt-6 pb-3"
                  style={{ borderBottom: `1px solid ${backdrop.lineColor}` }}
                >
                  <label
                    htmlFor="welcome-goal"
                    className="block text-[11.5px] font-medium mb-1.5"
                    style={{ color: backdrop.mutedColor }}
                  >
                    What do you want to finish in Block 1?
                  </label>
                  <input
                    ref={goalRef}
                    id="welcome-goal"
                    type="text"
                    value={goal}
                    onChange={(e) => setGoal(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.metaKey && !e.ctrlKey && revealFirstStep) {
                        e.preventDefault();
                        firstStepRef.current?.focus();
                      }
                    }}
                    placeholder="Draft the Q3 memo, fix auth, ship landing page…"
                    className="w-full text-[17.5px] font-medium tracking-tight bg-transparent focus:outline-none placeholder:font-normal placeholder:opacity-40"
                  />
                </div>

                {/* Progressive Reveal: First Action */}
                {revealFirstStep ? (
                  <div
                    className="mt-4 pb-3 animate-modal-snap"
                    style={{ borderBottom: `1px solid ${backdrop.lineColor}` }}
                  >
                    <label
                      htmlFor="welcome-first-step"
                      className="block text-[11.5px] font-medium mb-1.5"
                      style={{ color: backdrop.mutedColor }}
                    >
                      Exact first step <span className="opacity-65">(makes starting easy)</span>
                    </label>
                    <input
                      ref={firstStepRef}
                      id="welcome-first-step"
                      type="text"
                      value={firstStep}
                      onChange={(e) => setFirstStep(e.target.value)}
                      placeholder="Open the doc and write three headings…"
                      className="w-full text-[14.5px] bg-transparent focus:outline-none placeholder:opacity-45"
                    />
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setShowFirstStep(true);
                      window.setTimeout(() => firstStepRef.current?.focus(), 20);
                    }}
                    className="mt-3 text-xs font-medium opacity-70 hover:opacity-100 transition-opacity"
                    style={{ color: backdrop.mutedColor }}
                  >
                    + Add your exact first step
                  </button>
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
                    <span>Next</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 2: Distraction Guard + Live Soundscape */}
            {step === 1 && (
              <div>
                <div className="flex items-baseline justify-between gap-2">
                  <h1 className="font-editorial text-[30px] sm:text-[34px] font-normal leading-[1.1]">
                    Protect this block.
                  </h1>
                  <span
                    className="font-mono-num text-[11px] shrink-0"
                    style={{ color: backdrop.mutedColor }}
                  >
                    2 / 2
                  </span>
                </div>

                <p
                  className="mt-2 text-[13px] leading-relaxed"
                  style={{ color: backdrop.mutedColor }}
                >
                  Spot distractions before they happen. Mid-block, press{' '}
                  <kbd className="font-mono-num text-[11px] px-1.5 py-0.5 rounded bg-black/15">
                    D
                  </kbd>{' '}
                  to park stray thoughts for your break.
                </p>

                {/* Likely distraction */}
                <div
                  className="mt-5 pb-4"
                  style={{ borderBottom: `1px solid ${backdrop.lineColor}` }}
                >
                  <label
                    htmlFor="welcome-hazard"
                    className="block text-[11.5px] font-medium mb-1.5"
                    style={{ color: backdrop.mutedColor }}
                  >
                    What&apos;s most likely to pull you off track?{' '}
                    <span className="opacity-65">(optional)</span>
                  </label>
                  <input
                    ref={hazardRef}
                    id="welcome-hazard"
                    type="text"
                    value={hazard}
                    onChange={(e) => setHazard(e.target.value)}
                    placeholder="Phone, Slack, email…"
                    className="w-full text-[15px] bg-transparent focus:outline-none placeholder:opacity-45"
                  />
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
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

                {/* Live Soundscape Picker */}
                <div className="mt-5">
                  <div
                    className="flex items-center gap-1.5 text-[11.5px] font-medium mb-2.5"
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
                                  backgroundColor: isLight
                                    ? 'rgba(0,0,0,0.035)'
                                    : 'rgba(255,255,255,0.04)',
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

                {/* Actions */}
                <div className="mt-8 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setStep(0)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium opacity-75 hover:opacity-100 transition-opacity"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Back</span>
                  </button>

                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => onComplete({ goal, firstStep, hazard }, false)}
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
                      <span>Start Block 1</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
