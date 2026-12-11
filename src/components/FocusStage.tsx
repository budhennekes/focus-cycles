import { useEffect, useState, type CSSProperties } from 'react';
import {
  ArrowLeft,
  Columns2,
  Image as ImageIcon,
  Maximize2,
  PictureInPicture2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { BackdropDefinition } from '../constants/backdrops';
import type {
  CycleVerdict,
  FocusLayout,
  SoundPreset,
  WorkCycle,
  WorkSession,
} from '../types/cycles';
import {
  formatDurationMins,
  formatSignedMMSS,
  getCreditedSessionMinutes,
  getCycleStartTimeLabel,
  getSessionEndTimeLabel,
} from '../utils/cyclesEngine';
import { getSoundLabel } from '../utils/focusAudio';
import { AppLogo } from './AppLogo';
import {
  DrawCheckbox,
  IconSwap,
  SubtleNumber,
  SuccessCheckIcon,
  TextSwap,
} from './Transitions';

interface FocusStageProps {
  session: WorkSession;
  backdrop: BackdropDefinition;
  sound: SoundPreset;
  focusLayout: FocusLayout;
  signedRemainingMs: number;
  ghosted: boolean;
  isMacElectron: boolean;
  onUserActivity: () => void;
  onReturnToStudio: () => void;
  onToggleFocusLayout: () => void;
  onToggleMini: () => void;
  onCycleSound: () => void;
  onOpenScenes: () => void;
  onToggleFirstStepDone: () => void;
  onToggleTimer: () => void;
  onAddTwoMinutes: () => void;
  onOpenPark: () => void;
  onStartBreak: () => void;
  onSetJustRest: (rest: boolean) => void;
  onUpdateCycle: (patch: Partial<WorkCycle>) => void;
  onToggleParkedResolved: (parkedId: string) => void;
  onAdvanceFromReview: () => void;
  onGoToDebrief: () => void;
  onArchiveAndReset: (goHistory: boolean) => void;
}

const BREATH_CUES = [
  '4s in, 4s hold, 6s out. Drop your shoulders.',
  '4s in, 4s hold, 6s out. Unclench your jaw.',
  '4s in, 4s hold, 6s out. Look past the screen.',
  '4s in, 4s hold, 6s out. Let your hands rest.',
];

export function FocusStage({
  session,
  backdrop,
  sound,
  focusLayout,
  signedRemainingMs,
  ghosted,
  isMacElectron,
  onUserActivity,
  onReturnToStudio,
  onToggleFocusLayout,
  onToggleMini,
  onCycleSound,
  onOpenScenes,
  onToggleFirstStepDone,
  onToggleTimer,
  onAddTwoMinutes,
  onOpenPark,
  onStartBreak,
  onSetJustRest,
  onUpdateCycle,
  onToggleParkedResolved,
  onAdvanceFromReview,
  onGoToDebrief,
  onArchiveAndReset,
}: FocusStageProps) {
  const [breathSecond, setBreathSecond] = useState(0);
  const [breathCycle, setBreathCycle] = useState(0);
  const [yesPulseTick, setYesPulseTick] = useState(0);

  useEffect(() => {
    if (session.mode !== 'review' || !session.justRest) {
      setBreathSecond(0);
      setBreathCycle(0);
      return;
    }
    const id = window.setInterval(() => {
      setBreathSecond((prev) => {
        const next = (prev + 1) % 14;
        if (next === 0) setBreathCycle((c) => c + 1);
        return next;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [session.mode, session.justRest]);

  const activeCycle = session.cycles[session.selectedIdx] ?? session.cycles[0];
  const isLight = backdrop.isLight;
  const isOvertime = session.mode === 'sprint' && signedRemainingMs <= 0;
  const isBreakDone =
    session.mode === 'review' && signedRemainingMs <= 0 && !session.timer.running;
  const alertAccent = isLight ? '#b45309' : '#f3ad65';
  const alertPillBg = isLight ? '#d97706' : '#f3ad65';
  const alertPillInk = isLight ? '#ffffff' : '#102029';

  const totalDurMs = Math.max(
    1,
    (session.mode === 'review' ? session.breakMins : session.cycleMins) * 60_000
  );
  const progressPct =
    isOvertime || isBreakDone
      ? 100
      : Math.min(100, Math.max(0, (1 - Math.max(0, signedRemainingMs) / totalDurMs) * 100));

  const parkedOpenCount = session.parked.filter((p) => !p.resolved).length;
  const isGhostActive =
    !isOvertime &&
    ghosted &&
    session.mode === 'sprint' &&
    session.timer.running &&
    focusLayout === 'immersive';

  const glassBtnStyle = isLight
    ? {
        backgroundColor: 'rgba(22, 40, 33, 0.08)',
        border: `1px solid ${backdrop.lineColor}`,
        color: backdrop.textColor,
      }
    : {
        backgroundColor: 'rgba(13, 27, 36, 0.56)',
        border: '1px solid rgba(244, 243, 238, 0.22)',
        color: '#f4f3ee',
      };

  const primaryBtnStyle = {
    backgroundColor: backdrop.accentColor,
    color: backdrop.accentInk,
    border: `1px solid ${backdrop.accentColor}`,
  };

  const breathPhase =
    breathSecond < 4 ? 'Inhale slowly' : breathSecond < 8 ? 'Hold gently' : 'Exhale completely';
  const breathCue = BREATH_CUES[breathCycle % BREATH_CUES.length];

  const overtimeSec = isOvertime ? Math.floor(Math.abs(signedRemainingMs) / 1000) : 0;
  const overtimeSplitMsg =
    overtimeSec >= 180
      ? 'Still here. Good stopping point right about now.'
      : overtimeSec >= 60
      ? 'Wrap the sentence. Take your break.'
      : `Block ${activeCycle.num} complete · press Space to review`;
  const overtimeImmersiveMsg =
    overtimeSec >= 180
      ? 'Still here. Good stopping point right about now.'
      : overtimeSec >= 60
      ? 'Wrap the sentence. Take your break.'
      : `Block ${activeCycle.num} complete`;

  const endTimeText = isOvertime
    ? 'Overtime · press Space for break'
    : session.timer.running
    ? `Ends ${new Date(Date.now() + Math.max(0, signedRemainingMs)).toLocaleTimeString([], {
        hour: 'numeric',
        minute: '2-digit',
      })}`
    : 'Paused';

  const shippedHits = session.cycles.filter((x) => x.completed === 'yes').length;
  const scoredCount = session.cycles.filter((x) => Boolean(x.completed)).length;
  const creditedMins = getCreditedSessionMinutes(session);
  const isCleanSweep =
    session.cycles.length > 0 && shippedHits === session.cycles.length;

  const completeSummary = (() => {
    if (isCleanSweep && session.cycles.length === 1) {
      return {
        headline: 'Done and dusted.',
        note: 'You sat down for one thing and finished it.',
      };
    }
    if (isCleanSweep) {
      return {
        headline: 'Clean sweep.',
        note: "Every block landed. Close the laptop while you're ahead.",
      };
    }
    if (scoredCount === 0) {
      return {
        headline: 'Session complete.',
        note: 'Time well spent. Ready when you are.',
      };
    }
    if (shippedHits / session.cycles.length >= 0.5) {
      return {
        headline: 'Good work.',
        note: 'Most of what you sat down for is done now.',
      };
    }
    return {
      headline: 'You stayed in the chair.',
      note: "Hard sessions count too. Check the log when you're fresh.",
    };
  })();

  return (
    <div
      role="region"
      aria-label={
        session.mode === 'sprint'
          ? 'Active focus sprint'
          : session.mode === 'review'
          ? 'Break and cycle review'
          : 'Session complete'
      }
      onMouseMove={onUserActivity}
      className={`relative z-20 flex flex-col h-full w-full overflow-hidden select-none ${
        isOvertime || isBreakDone ? 'overtime-pulse' : ''
      }`}
      style={{ color: backdrop.textColor }}
    >
      {/* Top minimal native macOS header */}
      <header
        className={`app-drag h-[52px] px-4 sm:px-6 flex items-center justify-between gap-2 shrink-0 transition-opacity duration-300 ${
          isMacElectron ? 'pl-[84px]' : ''
        } ${isGhostActive ? 'opacity-15 hover:opacity-100' : 'opacity-100'}`}
        style={{
          borderBottom:
            session.mode === 'sprint' && focusLayout === 'split'
              ? `1px solid ${backdrop.lineColor}`
              : 'none',
          backgroundColor:
            session.mode === 'sprint' && focusLayout === 'split'
              ? isLight
                ? 'rgba(250, 248, 243, 0.50)'
                : 'rgba(10, 24, 32, 0.44)'
              : 'transparent',
        }}
      >
        <div className="flex items-center gap-2 app-no-drag">
          <button
            type="button"
            onClick={onReturnToStudio}
            className="h-8 px-3 rounded-full text-xs font-medium inline-flex items-center gap-1.5 backdrop-blur-md transition-opacity opacity-90 hover:opacity-100 whitespace-nowrap"
            style={glassBtnStyle}
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Studio</span>
          </button>

          {session.mode === 'sprint' && (
            <button
              type="button"
              onClick={onToggleFocusLayout}
              title={focusLayout === 'split' ? 'Switch to Immersive view' : 'Switch to Split view'}
              className="h-8 px-3 rounded-full text-xs font-medium hidden md:inline-flex items-center gap-1.5 backdrop-blur-md transition-opacity opacity-90 hover:opacity-100 whitespace-nowrap"
              style={glassBtnStyle}
            >
              {focusLayout === 'split' ? (
                <>
                  <Maximize2 className="w-3 h-3" aria-hidden="true" />
                  <span>Immersive</span>
                </>
              ) : (
                <>
                  <Columns2 className="w-3 h-3" aria-hidden="true" />
                  <span>Split</span>
                </>
              )}
            </button>
          )}
        </div>

        <div className="hidden sm:flex items-center gap-2 opacity-80">
          <AppLogo isLight={isLight} size={20} accentColor={backdrop.accentColor} />
          <span className="text-xs font-medium tracking-tight">Focus Cycles</span>
        </div>

        <div className="flex items-center gap-1.5 app-no-drag">
          <button
            type="button"
            onClick={onToggleMini}
            title="Floating Mini Bar (⌘M)"
            className="h-8 px-3 rounded-full text-xs font-medium inline-flex items-center gap-1.5 backdrop-blur-md transition-opacity opacity-90 hover:opacity-100 whitespace-nowrap"
            style={glassBtnStyle}
          >
            <PictureInPicture2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Mini</span>
          </button>

          <button
            type="button"
            onClick={onCycleSound}
            title="Soundscape (M)"
            className="h-8 px-3 rounded-full text-xs font-medium inline-flex items-center gap-1.5 backdrop-blur-md transition-opacity opacity-90 hover:opacity-100 whitespace-nowrap"
            style={glassBtnStyle}
          >
            <IconSwap
              showB={sound !== 'off'}
              iconA={<VolumeX className="w-3.5 h-3.5 opacity-75" />}
              iconB={<Volume2 className="w-3.5 h-3.5" style={{ color: backdrop.accentColor }} />}
            />
            <TextSwap text={getSoundLabel(sound)} className="hidden sm:inline" />
          </button>

          <button
            type="button"
            onClick={onOpenScenes}
            title="Change scene"
            className="h-8 px-3 rounded-full text-xs font-medium inline-flex items-center gap-1.5 backdrop-blur-md transition-opacity opacity-90 hover:opacity-100 whitespace-nowrap"
            style={glassBtnStyle}
          >
            <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden md:inline">Scene</span>
          </button>
        </div>
      </header>

      {/* ============ SPRINT MODE (HERMES SPLIT OR IMMERSIVE) ============ */}
      {session.mode === 'sprint' && focusLayout === 'split' && (
        <div className="flex-1 flex min-h-0 overflow-hidden">
          {/* Left Hero Stage (Hermes Preview.png layout) */}
          <section className="flex-1 flex flex-col justify-end px-8 sm:px-12 pb-10 pt-6 overflow-y-auto">
            <div className="max-w-[600px]">
              {isOvertime ? (
                <div className="mb-3 inline-flex items-center gap-2.5">
                  <span
                    className="animate-badge-pulse px-2.5 py-1 rounded-full text-[11px] font-bold tracking-[0.06em] uppercase"
                    style={{ backgroundColor: alertPillBg, color: alertPillInk }}
                  >
                    Time&apos;s up
                  </span>
                  <span className="text-[13.5px] font-medium" style={{ color: alertAccent }}>
                    <TextSwap text={overtimeSplitMsg} />
                  </span>
                </div>
              ) : (
                <div className="flex items-center gap-3 text-[14px] mb-1">
                  <span className="font-medium">
                    {session.totalCycles === 1 ? 'Sprint' : 'Focus'}
                  </span>
                  <span style={{ color: backdrop.mutedColor }}>
                    {session.totalCycles === 1
                      ? 'One focus block'
                      : `Block ${activeCycle.num} of ${session.cycles.length} · ${getCycleStartTimeLabel(
                          session,
                          session.selectedIdx
                        )}`}
                  </span>
                </div>
              )}

              <div
                className="text-[88px] sm:text-[116px] xl:text-[128px] font-extralight leading-[0.98] tracking-[-0.04em] tabular-nums my-2"
                style={{
                  color: isOvertime ? alertAccent : backdrop.textColor,
                  textShadow: isLight ? 'none' : '0 4px 30px rgba(0,0,0,0.32)',
                }}
              >
                <SubtleNumber
                  testId="sprint-clock"
                  value={formatSignedMMSS(signedRemainingMs)}
                  direction={isOvertime ? 1 : -1}
                />
              </div>

              {/* 2px Amber Hairline Progress Bar */}
              <div
                className="w-full max-w-[380px] h-[2px] rounded-full overflow-hidden mb-3"
                style={{ backgroundColor: backdrop.lineColor }}
              >
                <div
                  className="h-full transition-[width] duration-300"
                  style={{
                    width: `${progressPct}%`,
                    backgroundColor: backdrop.accentColor,
                  }}
                />
              </div>

              <p
                className="text-[13.5px] mb-6 tabular-nums"
                style={{ color: backdrop.mutedColor }}
              >
                <TextSwap text={endTimeText} />
              </p>

              <h1
                className="text-[22px] sm:text-[26px] font-medium tracking-[-0.02em] leading-snug mb-1.5"
                style={{
                  textWrap: 'balance',
                  textShadow: isLight ? 'none' : '0 2px 16px rgba(0,0,0,0.30)',
                }}
              >
                {activeCycle.target || 'Deep focus block'}
              </h1>

              {session.prepare.complete && (
                <p className="text-[13.5px] mb-6" style={{ color: backdrop.mutedColor }}>
                  {session.prepare.complete}
                </p>
              )}

              <div className="mt-5 flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={onToggleTimer}
                  className="h-10 px-5 rounded-[8px] text-[13.5px] font-semibold tracking-tight transition-transform active:scale-[0.98] whitespace-nowrap"
                  style={primaryBtnStyle}
                >
                  {isOvertime ? 'Review & Break' : session.timer.running ? 'Pause' : 'Resume'}
                </button>
                <button
                  type="button"
                  onClick={onStartBreak}
                  className="h-10 px-4 rounded-[8px] text-[13px] font-medium backdrop-blur-md transition-opacity opacity-90 hover:opacity-100 whitespace-nowrap"
                  style={glassBtnStyle}
                >
                  End block →
                </button>
                <button
                  type="button"
                  onClick={onAddTwoMinutes}
                  className="h-10 px-3.5 rounded-[8px] text-[13px] font-medium backdrop-blur-md transition-opacity opacity-85 hover:opacity-100 whitespace-nowrap"
                  style={glassBtnStyle}
                >
                  +2m
                </button>
                <button
                  type="button"
                  onClick={onOpenPark}
                  title="Park a stray thought (D)"
                  className="relative h-10 px-3.5 rounded-[8px] text-[13px] font-medium backdrop-blur-md transition-opacity opacity-85 hover:opacity-100 whitespace-nowrap"
                  style={glassBtnStyle}
                >
                  <span>Park</span>
                  <span className="t-badge" data-open={parkedOpenCount > 0 ? 'true' : 'false'}>
                    <span
                      className="t-badge-dot min-w-[18px] h-[18px] px-1 rounded-full font-mono-num text-[10px] font-bold shadow-sm"
                      style={{
                        backgroundColor: backdrop.accentColor,
                        color: backdrop.accentInk,
                      }}
                    >
                      {parkedOpenCount}
                    </span>
                  </span>
                </button>
              </div>
            </div>
          </section>

          {/* Right Hermes Context Rail */}
          <aside
            className="hidden md:flex w-[320px] xl:w-[360px] shrink-0 flex-col gap-7 p-8 backdrop-blur-2xl"
            style={{
              backgroundColor: backdrop.panelBg,
              borderLeft: `1px solid ${backdrop.lineColor}`,
            }}
          >
            <div
              className="flex items-center gap-3 text-[13px] pb-5"
              style={{
                borderBottom: `1px solid ${backdrop.lineColor}`,
                color: backdrop.mutedColor,
              }}
            >
              <span>Plan</span>
              <span className="opacity-40">/</span>
              <span className="font-semibold" style={{ color: backdrop.accentColor }}>
                Focus
              </span>
              <span className="opacity-40">/</span>
              <span>Review</span>
            </div>

            {session.prepare.accomplish && (
              <div>
                <h2
                  className="text-[12.5px] font-medium mb-1.5"
                  style={{ color: backdrop.mutedColor }}
                >
                  Working toward
                </h2>
                <p className="text-[16px] leading-snug font-medium">
                  {session.prepare.accomplish}
                </p>
              </div>
            )}

            <div>
              <h2
                className="text-[12.5px] font-medium mb-2"
                style={{ color: backdrop.mutedColor }}
              >
                First action
              </h2>
              {activeCycle.firstStep ? (
                <button
                  type="button"
                  onClick={onToggleFirstStepDone}
                  aria-pressed={activeCycle.firstStepDone}
                  className="w-full text-left flex items-start gap-2.5 group"
                >
                  <span className="mt-0.5">
                    <DrawCheckbox
                      checked={activeCycle.firstStepDone}
                      accentColor={backdrop.accentColor}
                      accentInk={backdrop.accentInk}
                      borderColor={backdrop.mutedColor}
                      size={16}
                    />
                  </span>
                  <span
                    className={`text-[15.5px] leading-snug transition-opacity ${
                      activeCycle.firstStepDone ? 'line-through opacity-50' : 'opacity-95'
                    }`}
                  >
                    {activeCycle.firstStep}
                  </span>
                </button>
              ) : (
                <p className="text-[14px] opacity-55">—</p>
              )}
            </div>

            {activeCycle.hazard && (
              <div>
                <h2
                  className="text-[12.5px] font-medium mb-1"
                  style={{ color: backdrop.mutedColor }}
                >
                  Hazard
                </h2>
                <p className="text-[14px] opacity-90">{activeCycle.hazard}</p>
              </div>
            )}

            <div
              className="mt-auto pt-5"
              style={{
                borderTop: `1px solid ${backdrop.lineColor}`,
                color: backdrop.mutedColor,
              }}
            >
              <div className="flex items-center justify-between gap-2 text-[13px]">
                <strong className="font-medium" style={{ color: backdrop.textColor }}>
                  {session.totalCycles === 1
                    ? 'Sprint'
                    : `${session.totalCycles} focus blocks`}
                </strong>
                <span className="font-mono-num text-xs" style={{ color: backdrop.textColor }}>
                  {session.cycleMins}m focus
                </span>
              </div>
              <div className="mt-1.5 flex items-center justify-between gap-2 text-xs">
                <span
                  className="px-1.5 py-0.5 rounded font-mono-num text-[11px] font-medium"
                  style={{
                    backgroundColor: isLight
                      ? 'rgba(22, 40, 33, 0.08)'
                      : 'rgba(243, 173, 101, 0.16)',
                    color: isLight ? backdrop.textColor : backdrop.accentColor,
                  }}
                >
                  {session.breakMins}m {session.totalCycles === 1 ? 'review break' : 'breaks'}
                </span>
                <span className="font-mono-num opacity-85">
                  Ends {getSessionEndTimeLabel(session)}
                </span>
              </div>

              <div className="flex items-center gap-1.5 mt-4" aria-hidden="true">
                {session.cycles.map((c, idx) => (
                  <span
                    key={c.id}
                    className="h-[3px] flex-1 rounded-full"
                    style={{
                      backgroundColor:
                        idx === session.selectedIdx
                          ? backdrop.accentColor
                          : c.completed === 'yes' || c.completed === 'half'
                          ? '#4ade80'
                          : backdrop.lineColor,
                    }}
                  />
                ))}
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* ============ SPRINT MODE (IMMERSIVE ZEN) ============ */}
      {session.mode === 'sprint' && focusLayout === 'immersive' && (
        <div className="flex-1 flex flex-col items-center justify-center text-center px-6 pb-14 overflow-y-auto">
          <div className="w-full max-w-[660px] flex flex-col items-center">
            <div
              className="text-xs font-medium tracking-wide mb-2.5 tabular-nums"
              style={{ color: backdrop.mutedColor }}
            >
              Cycle {activeCycle.num} of {session.cycles.length} ·{' '}
              {getCycleStartTimeLabel(session, session.selectedIdx)}
            </div>

            <h1
              className="text-2xl sm:text-[28px] font-medium tracking-tight leading-snug mb-2"
              style={{
                textWrap: 'balance',
                textShadow: isLight ? 'none' : '0 2px 18px rgba(0,0,0,0.34)',
              }}
            >
              {activeCycle.target || 'Deep focus'}
            </h1>

            {activeCycle.firstStep ? (
              <button
                type="button"
                onClick={onToggleFirstStepDone}
                aria-pressed={activeCycle.firstStepDone}
                className={`mb-7 px-3 py-1 rounded-full text-[13.5px] transition-all inline-flex items-center gap-1.5 ${
                  activeCycle.firstStepDone
                    ? 'line-through opacity-50'
                    : 'opacity-85 hover:opacity-100'
                }`}
              >
                <span style={{ color: backdrop.accentColor }}>
                  {activeCycle.firstStepDone ? '✓' : '→'}
                </span>
                <span>{activeCycle.firstStep}</span>
              </button>
            ) : (
              <div className="h-5" />
            )}

            {isOvertime && (
              <div className="mb-4 inline-flex items-center gap-2">
                <span
                  className="animate-badge-pulse px-2.5 py-1 rounded-full text-[11px] font-bold tracking-[0.06em] uppercase"
                  style={{ backgroundColor: alertPillBg, color: alertPillInk }}
                >
                  Time&apos;s up
                </span>
                <span className="text-[13px] font-medium" style={{ color: alertAccent }}>
                  <TextSwap text={overtimeImmersiveMsg} />
                </span>
              </div>
            )}

            <div
              className="text-[90px] sm:text-[124px] font-extralight leading-[0.94] tracking-[-0.045em] tabular-nums mb-6"
              style={{
                color: isOvertime ? alertAccent : backdrop.textColor,
                textShadow: isLight ? 'none' : '0 4px 32px rgba(0,0,0,0.32)',
              }}
            >
              <SubtleNumber
                testId="sprint-clock"
                value={formatSignedMMSS(signedRemainingMs)}
                direction={isOvertime ? 1 : -1}
              />
            </div>

            <div
              className="w-full max-w-[340px] h-[2px] rounded-full overflow-hidden mb-3.5"
              style={{ backgroundColor: backdrop.lineColor }}
            >
              <div
                className="h-full transition-[width] duration-300"
                style={{
                  width: `${progressPct}%`,
                  backgroundColor: backdrop.accentColor,
                }}
              />
            </div>

            <p
              className="text-xs min-h-[18px] mb-7 tabular-nums"
              style={{ color: backdrop.mutedColor }}
            >
              <TextSwap text={endTimeText} />
            </p>

            <div
              className={`flex flex-wrap items-center justify-center gap-2 transition-opacity duration-300 ${
                isGhostActive ? 'opacity-15 hover:opacity-100' : 'opacity-100'
              }`}
            >
              <button
                type="button"
                onClick={onToggleTimer}
                className="h-9 px-5 rounded-full text-[13px] font-semibold transition-transform active:scale-[0.98] whitespace-nowrap"
                style={primaryBtnStyle}
              >
                {isOvertime ? 'Take break' : session.timer.running ? 'Pause' : 'Resume'}
              </button>
              <button
                type="button"
                onClick={onAddTwoMinutes}
                className="h-9 px-3.5 rounded-full text-[13px] font-medium backdrop-blur-md whitespace-nowrap"
                style={glassBtnStyle}
              >
                +2m
              </button>
              <button
                type="button"
                onClick={onOpenPark}
                className="relative h-9 px-3.5 rounded-full text-[13px] font-medium backdrop-blur-md whitespace-nowrap"
                style={glassBtnStyle}
              >
                <span>Park</span>
                <span className="t-badge" data-open={parkedOpenCount > 0 ? 'true' : 'false'}>
                  <span
                    className="t-badge-dot min-w-[18px] h-[18px] px-1 rounded-full font-mono-num text-[10px] font-bold shadow-sm"
                    style={{
                      backgroundColor: backdrop.accentColor,
                      color: backdrop.accentInk,
                    }}
                  >
                    {parkedOpenCount}
                  </span>
                </span>
              </button>
              <button
                type="button"
                onClick={onStartBreak}
                className="h-9 px-4 rounded-full text-[13px] font-medium backdrop-blur-md whitespace-nowrap"
                style={glassBtnStyle}
              >
                Break →
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============ BREAK: BREATHING REST ============ */}
      {session.mode === 'review' && session.justRest && (
        <div className="flex-1 flex flex-col items-center justify-center text-center px-6 pb-14">
          <div className="w-full max-w-[440px] flex flex-col items-center">
            <div
              className="text-xs font-medium tracking-wide mb-2"
              style={{ color: backdrop.mutedColor }}
            >
              Breathing Rest · {session.breakMins}m break · Block {activeCycle.num}
            </div>
            <h2 className="font-editorial text-3xl font-normal mb-8">
              <TextSwap text={breathPhase} />
            </h2>

            <div className="relative w-44 h-44 flex items-center justify-center mb-6">
              <div
                aria-hidden="true"
                className="w-breath-aura absolute -inset-2 rounded-full pointer-events-none"
                style={{
                  border: `1px solid ${backdrop.accentColor}`,
                }}
              />
              <div
                aria-hidden="true"
                className="breathe-orb absolute inset-2 rounded-full backdrop-blur-md"
                style={{
                  backgroundColor: isLight
                    ? 'rgba(22, 40, 33, 0.08)'
                    : 'rgba(243, 173, 101, 0.14)',
                  border: `1.5px solid ${backdrop.accentColor}`,
                }}
              />
              <span className="relative text-4xl font-light tabular-nums tracking-tight">
                <SubtleNumber
                  testId="rest-clock"
                  value={formatSignedMMSS(Math.max(0, signedRemainingMs))}
                  direction={-1}
                />
              </span>
            </div>

            <p className="text-xs opacity-80 mb-8 min-h-[18px]" style={{ color: backdrop.mutedColor }}>
              <TextSwap text={breathCue} />
            </p>

            <div className="flex items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => onSetJustRest(false)}
                className="h-9 px-4 rounded-full text-[13px] font-medium backdrop-blur-md whitespace-nowrap"
                style={glassBtnStyle}
              >
                Back to review
              </button>
              <button
                type="button"
                onClick={onAdvanceFromReview}
                className="h-9 px-4 rounded-full text-[13px] font-semibold whitespace-nowrap"
                style={primaryBtnStyle}
              >
                {session.selectedIdx + 1 < session.cycles.length ? 'Next Cycle →' : 'Debrief →'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============ BREAK: QUICK REVIEW CARD ============ */}
      {session.mode === 'review' && !session.justRest && (
        <div className="flex-1 flex items-center justify-center px-4 py-6 overflow-y-auto">
          <div
            className="w-full max-w-[540px] rounded-[16px] backdrop-blur-2xl shadow-[0_28px_80px_rgba(0,0,0,0.38)] p-6 sm:p-7 text-left animate-modal-snap"
            style={{
              backgroundColor: backdrop.panelBgElevated,
              border: `1px solid ${backdrop.lineColor}`,
              color: backdrop.textColor,
            }}
          >
            <div className="flex items-center justify-between gap-2 mb-2">
              <span
                className="font-mono-num text-xs font-medium px-2 py-0.5 rounded-md"
                style={{
                  backgroundColor: isLight
                    ? 'rgba(22, 40, 33, 0.08)'
                    : 'rgba(243, 173, 101, 0.16)',
                  color: isLight ? backdrop.textColor : backdrop.accentColor,
                }}
              >
                {session.breakMins}m Break · {formatSignedMMSS(Math.max(0, signedRemainingMs))}
              </span>
              <button
                type="button"
                onClick={() => onSetJustRest(true)}
                className="text-xs font-medium px-2.5 py-1 rounded-md opacity-80 hover:opacity-100 transition-opacity whitespace-nowrap"
                style={{
                  border: `1px solid ${backdrop.lineColor}`,
                  color: backdrop.mutedColor,
                }}
              >
                Breathing rest →
              </button>
            </div>

            <h2 className="font-editorial text-[26px] font-normal leading-tight">
              Cycle {activeCycle.num} Review
            </h2>
            {activeCycle.target && (
              <p className="mt-1 text-[13px] truncate" style={{ color: backdrop.mutedColor }}>
                {activeCycle.target}
              </p>
            )}

            <div className="mt-4">
              {/* Outcome verdict */}
              <div
                className="py-3 flex flex-wrap items-center gap-3"
                style={{
                  borderTop: `1px solid ${backdrop.lineColor}`,
                  borderBottom: `1px solid ${backdrop.lineColor}`,
                }}
              >
                <span
                  className="w-[100px] shrink-0 text-xs font-medium"
                  style={{ color: backdrop.mutedColor }}
                >
                  Hit target?
                </span>
                <div
                  className="inline-flex items-center gap-1.5"
                  role="radiogroup"
                  aria-label="Completed cycle target"
                >
                  {(
                    [
                      { val: 'yes' as CycleVerdict, label: 'Yes', key: '1', tint: '#4ade80' },
                      { val: 'half' as CycleVerdict, label: 'Half', key: '2', tint: '#f3ad65' },
                      { val: 'no' as CycleVerdict, label: 'No', key: '3', tint: '#f87171' },
                    ] as const
                  ).map((opt) => {
                    const selected = activeCycle.completed === opt.val;
                    return (
                      <button
                        key={opt.label}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => {
                          onUpdateCycle({ completed: opt.val });
                          if (opt.val === 'yes') setYesPulseTick((t) => t + 1);
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-[7px] text-xs font-medium transition-all"
                        style={
                          selected
                            ? {
                                backgroundColor: `${opt.tint}26`,
                                border: `1px solid ${opt.tint}`,
                                color: isLight ? backdrop.textColor : opt.tint,
                              }
                            : {
                                border: `1px solid ${backdrop.lineColor}`,
                                color: backdrop.mutedColor,
                              }
                        }
                      >
                        <span>{opt.label}</span>
                        <kbd className="font-mono-num text-[10px] opacity-65">{opt.key}</kbd>
                      </button>
                    );
                  })}
                  {activeCycle.completed === 'yes' && (
                    <span className="ml-1 inline-flex items-center">
                      <SuccessCheckIcon
                        active={true}
                        size={22}
                        color={isLight ? '#15803d' : '#4ade80'}
                        triggerKey={yesPulseTick}
                      />
                    </span>
                  )}
                </div>
              </div>

              {/* Parked distractions triage */}
              {session.parked.length > 0 && (
                <div
                  className="py-3 flex items-start gap-3"
                  style={{ borderBottom: `1px solid ${backdrop.lineColor}` }}
                >
                  <span
                    className="w-[100px] shrink-0 text-xs font-medium pt-0.5"
                    style={{ color: backdrop.mutedColor }}
                  >
                    Parked
                  </span>
                  <ul className="flex-1 min-w-0 space-y-1">
                    {session.parked.map((item) => (
                      <li key={item.id}>
                        <button
                          type="button"
                          onClick={() => onToggleParkedResolved(item.id)}
                          aria-pressed={item.resolved}
                          className={`text-left text-xs flex items-center gap-2 py-0.5 ${
                            item.resolved ? 'line-through opacity-50' : 'opacity-90 hover:opacity-100'
                          }`}
                        >
                          <DrawCheckbox
                            checked={item.resolved}
                            accentColor={backdrop.accentColor}
                            accentInk={backdrop.accentInk}
                            borderColor={backdrop.lineColor}
                            size={14}
                          />
                          <span>{item.text}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div
                className="py-3 flex items-baseline gap-3"
                style={{ borderBottom: `1px solid ${backdrop.lineColor}` }}
              >
                <label
                  htmlFor="review-noteworthy"
                  className="w-[100px] shrink-0 text-xs font-medium"
                  style={{ color: backdrop.mutedColor }}
                >
                  Notes
                </label>
                <input
                  id="review-noteworthy"
                  type="text"
                  value={activeCycle.noteworthy}
                  onChange={(e) => onUpdateCycle({ noteworthy: e.target.value })}
                  placeholder="What went well or stood out"
                  className="flex-1 min-w-0 text-[13.5px] bg-transparent placeholder:opacity-45 focus:outline-none"
                />
              </div>

              <div
                className="py-3 flex items-baseline gap-3"
                style={{ borderBottom: `1px solid ${backdrop.lineColor}` }}
              >
                <label
                  htmlFor="review-distractions"
                  className="w-[100px] shrink-0 text-xs font-medium"
                  style={{ color: backdrop.mutedColor }}
                >
                  Distractions
                </label>
                <input
                  id="review-distractions"
                  type="text"
                  value={activeCycle.distractions}
                  onChange={(e) => onUpdateCycle({ distractions: e.target.value })}
                  placeholder="What pulled you off track"
                  className="flex-1 min-w-0 text-[13.5px] bg-transparent placeholder:opacity-45 focus:outline-none"
                />
              </div>

              <div
                className="py-3 flex items-baseline gap-3"
                style={{ borderBottom: `1px solid ${backdrop.lineColor}` }}
              >
                <label
                  htmlFor="review-improve"
                  className="w-[100px] shrink-0 text-xs font-medium"
                  style={{ color: backdrop.mutedColor }}
                >
                  Next cycle
                </label>
                <input
                  id="review-improve"
                  type="text"
                  value={activeCycle.improve}
                  onChange={(e) => onUpdateCycle({ improve: e.target.value })}
                  placeholder="One thing to adjust"
                  className="flex-1 min-w-0 text-[13.5px] bg-transparent placeholder:opacity-45 focus:outline-none"
                />
              </div>
            </div>

            {(activeCycle.completed === 'half' || activeCycle.completed === 'no') &&
              session.selectedIdx + 1 < session.cycles.length && (
                <p className="mt-2.5 text-[11.5px]" style={{ color: backdrop.accentColor }}>
                  Target carries to Cycle {session.selectedIdx + 2}.
                </p>
              )}

            <div className="mt-5 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={onGoToDebrief}
                className="text-xs font-medium opacity-75 hover:opacity-100 transition-opacity px-2 py-1.5"
                style={{ color: backdrop.mutedColor }}
              >
                Debrief
              </button>

              <button
                type="button"
                onClick={onAdvanceFromReview}
                className="inline-flex items-center gap-2 h-9 px-4 rounded-[8px] text-[13px] font-semibold transition-transform active:scale-[0.98] whitespace-nowrap shrink-0"
                style={primaryBtnStyle}
              >
                <span>
                  {session.selectedIdx + 1 < session.cycles.length
                    ? `Cycle ${session.selectedIdx + 2} →`
                    : 'Debrief →'}
                </span>
                <kbd className="font-mono-num text-[10px] px-1.5 py-0.5 rounded bg-black/15">
                  ⌘↵
                </kbd>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============ SESSION COMPLETE ============ */}
      {session.mode === 'complete' && (
        <div className="flex-1 flex flex-col items-center justify-center text-center px-6 pb-16">
          <div className="w-full max-w-[540px] flex flex-col items-center">
            <div className="relative mb-5 flex items-center justify-center">
              {isCleanSweep && (
                <span
                  aria-hidden="true"
                  className="w-halo-burst pointer-events-none absolute w-28 h-28 rounded-full"
                  style={{
                    background: `radial-gradient(circle, ${backdrop.accentColor}44 0%, transparent 70%)`,
                  }}
                />
              )}
              <SuccessCheckIcon active={true} size={56} color={backdrop.accentColor} />
            </div>
            <h2
              className="font-editorial text-5xl sm:text-[58px] font-normal leading-tight mb-2.5"
              style={{
                textShadow: isLight ? 'none' : '0 2px 24px rgba(0,0,0,0.34)',
              }}
            >
              {completeSummary.headline}
            </h2>
            <p
              className="text-[15px] opacity-90 mb-5 max-w-[460px]"
              style={{ color: backdrop.mutedColor, textWrap: 'balance' }}
            >
              {completeSummary.note}
            </p>

            {/* Staggered mechanical timecard stamp strip */}
            <div
              className="flex flex-wrap items-center justify-center gap-1.5 mb-4"
              aria-label={`${shippedHits} of ${session.cycles.length} blocks hit`}
            >
              {session.cycles.map((c, idx) => {
                const stampColor =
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
                    : backdrop.mutedColor;
                const glyph =
                  c.completed === 'yes'
                    ? '✓'
                    : c.completed === 'half'
                    ? '◐'
                    : c.completed === 'no'
                    ? '×'
                    : '·';
                return (
                  <span
                    key={c.id}
                    className="w-stamp-pill inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-mono-num backdrop-blur-md"
                    style={
                      {
                        '--w-delay': `${120 + idx * 55}ms`,
                        backgroundColor: isLight
                          ? 'rgba(22, 40, 33, 0.06)'
                          : 'rgba(13, 27, 36, 0.56)',
                        border: `1px solid ${
                          c.completed === 'yes' ? `${stampColor}55` : backdrop.lineColor
                        }`,
                        color: stampColor,
                      } as CSSProperties
                    }
                  >
                    <span aria-hidden="true">{glyph}</span>
                    <span>B{c.num}</span>
                  </span>
                );
              })}
            </div>

            <p
              className="text-[12.5px] font-mono-num opacity-75 mb-8 tabular-nums"
              style={{ color: backdrop.mutedColor }}
            >
              {shippedHits} of {session.cycles.length} hit · {formatDurationMins(creditedMins)}{' '}
              focused
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => onArchiveAndReset(true)}
                className="h-10 px-5 rounded-[10px] text-[13.5px] font-medium backdrop-blur-md whitespace-nowrap"
                style={glassBtnStyle}
              >
                History
              </button>
              <button
                type="button"
                onClick={() => onArchiveAndReset(false)}
                className="h-10 px-5 rounded-[10px] text-[13.5px] font-semibold whitespace-nowrap"
                style={primaryBtnStyle}
              >
                New Session
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
