import { ChevronRight, Play } from 'lucide-react';
import type { BackdropDefinition } from '../constants/backdrops';
import type { WorkSession } from '../types/cycles';
import {
  formatSignedMMSS,
  getSessionEndTimeLabel,
} from '../utils/cyclesEngine';
import { SubtleNumber } from './Transitions';

interface StudioRailProps {
  session: WorkSession;
  backdrop: BackdropDefinition;
  signedRemainingMs: number;
  onStartSprint: () => void;
  onNextBackdrop: () => void;
  onOpenScenes: () => void;
}

/**
 * Open-air right hero stage floating directly over the full-bleed photograph:
 * giant sculptural light clock, active block target, break pill, and progress strip.
 */
export function StudioRail({
  session,
  backdrop,
  signedRemainingMs,
  onStartSprint,
  onNextBackdrop,
  onOpenScenes,
}: StudioRailProps) {
  const activeCycle = session.cycles[session.selectedIdx] ?? session.cycles[0];
  const isLight = backdrop.isLight;

  const clockDisplay = session.timer.running
    ? formatSignedMMSS(signedRemainingMs)
    : `${String(session.cycleMins).padStart(2, '0')}:00`;

  const pillBtnStyle = isLight
    ? {
        backgroundColor: 'rgba(22, 40, 33, 0.07)',
        border: `1px solid ${backdrop.lineColor}`,
        color: backdrop.textColor,
      }
    : {
        backgroundColor: 'rgba(13, 27, 36, 0.56)',
        border: '1px solid rgba(244, 243, 238, 0.18)',
        color: '#f4f3ee',
      };

  return (
    <aside
      aria-label="Session stage preview"
      className="hidden lg:flex w-[328px] xl:w-[376px] shrink-0 flex-col justify-between py-2 px-2 select-none relative"
      style={{
        color: backdrop.textColor,
      }}
    >
      {/* Top: Quiet Floating Scene Switcher (no competing nav trail) */}
      <div className="flex items-center justify-end">
        <button
          type="button"
          onClick={onNextBackdrop}
          title="Next scene (B)"
          className="inline-flex items-center gap-1.5 text-[11.5px] px-3 py-1.5 rounded-full backdrop-blur-md transition-opacity opacity-90 hover:opacity-100"
          style={pillBtnStyle}
        >
          <span className="max-w-[130px] truncate">{backdrop.name}</span>
          <ChevronRight className="w-3 h-3 opacity-75" aria-hidden="true" />
        </button>
      </div>

      {/* Center: Sculptural Open-Air Numerals Floating Directly Over the Photograph */}
      <div className="my-auto py-6">
        <div
          className="text-xs font-medium tracking-wide mb-2 tabular-nums"
          style={{
            color: backdrop.mutedColor,
            textShadow: isLight ? 'none' : '0 1px 12px rgba(0,0,0,0.45)',
          }}
        >
          {session.totalCycles === 1
            ? 'Sprint · One focus block'
            : `Block ${activeCycle.num} of ${session.cycles.length}`}
        </div>

        <div
          className="text-[84px] xl:text-[96px] font-extralight leading-[0.96] tracking-[-0.045em] tabular-nums"
          style={{
            textShadow: isLight ? 'none' : '0 6px 34px rgba(0,0,0,0.45)',
          }}
        >
          <SubtleNumber value={clockDisplay} direction={signedRemainingMs < 0 ? 1 : -1} />
        </div>

        <p
          className="mt-3 text-[17px] font-medium leading-snug tracking-tight"
          style={{
            textWrap: 'balance',
            textShadow: isLight ? 'none' : '0 2px 18px rgba(0,0,0,0.48)',
          }}
        >
          {activeCycle.target || session.prepare.accomplish || 'Set a target'}
        </p>

        {activeCycle.firstStep && (
          <p
            className="mt-1.5 text-[13px] leading-snug"
            style={{
              color: backdrop.mutedColor,
              textShadow: isLight ? 'none' : '0 1px 12px rgba(0,0,0,0.45)',
            }}
          >
            {activeCycle.firstStep}
          </p>
        )}

        {session.timer.running && (
          <div className="mt-5 flex items-center gap-2">
            <button
              type="button"
              onClick={onStartSprint}
              className="inline-flex items-center gap-2 h-9 px-4 rounded-[8px] text-[13px] font-semibold tracking-tight transition-transform active:scale-[0.98] shadow-lg"
              style={{
                backgroundColor: backdrop.accentColor,
                color: backdrop.accentInk,
              }}
            >
              <Play className="w-3 h-3 fill-current" aria-hidden="true" />
              <span>Return to Focus View</span>
            </button>
          </div>
        )}
      </div>

      {/* Bottom: Translucent Floating Schedule Strip & Hairline Progress */}
      <div
        className="px-4 py-3.5 rounded-[16px] backdrop-blur-xl"
        style={{
          backgroundColor: isLight
            ? 'rgba(250, 248, 243, 0.62)'
            : 'rgba(10, 22, 31, 0.44)',
          border: `1px solid ${
            isLight ? 'rgba(22, 40, 33, 0.10)' : 'rgba(244, 243, 238, 0.14)'
          }`,
          color: backdrop.mutedColor,
        }}
      >
        <div className="flex items-center justify-between gap-2 text-[13px]">
          <strong className="font-medium" style={{ color: backdrop.textColor }}>
            {session.totalCycles === 1
              ? '1 block'
              : `${session.totalCycles} blocks`}
          </strong>
          <span className="inline-flex items-center gap-1.5 font-mono-num text-xs">
            <span style={{ color: backdrop.textColor }}>{session.cycleMins}m focus</span>
            <span
              className="px-1.5 py-0.5 rounded text-[11px] font-medium"
              style={{
                backgroundColor: isLight
                  ? 'rgba(22, 40, 33, 0.09)'
                  : 'rgba(243, 173, 101, 0.20)',
                color: isLight ? backdrop.textColor : backdrop.accentColor,
              }}
            >
              {session.breakMins}m break
            </span>
          </span>
        </div>

        <div className="mt-1.5 flex items-baseline justify-between text-xs opacity-90">
          <button
            type="button"
            onClick={onOpenScenes}
            className="hover:underline underline-offset-2 text-left"
          >
            Change scene
          </button>
          <span className="font-mono-num">Ends {getSessionEndTimeLabel(session)}</span>
        </div>

        {/* Hairline progress indicators */}
        <div className="flex items-center gap-1.5 mt-3.5" aria-hidden="true">
          {session.cycles.map((c, idx) => {
            const isCurrent = idx === session.selectedIdx;
            const isDone = c.completed === 'yes' || c.completed === 'half';
            return (
              <span
                key={c.id}
                className="h-[3px] flex-1 rounded-full transition-colors"
                style={{
                  backgroundColor: isCurrent
                    ? backdrop.accentColor
                    : isDone
                    ? isLight
                      ? 'rgba(22, 40, 33, 0.45)'
                      : 'rgba(74, 222, 128, 0.72)'
                    : backdrop.lineColor,
                }}
              />
            );
          })}
        </div>
      </div>
    </aside>
  );
}
