import { ChevronRight, Play } from 'lucide-react';
import type { BackdropDefinition } from '../constants/backdrops';
import type { TabId, WorkSession } from '../types/cycles';
import {
  formatSignedMMSS,
  getSessionEndTimeLabel,
} from '../utils/cyclesEngine';
import { SubtleNumber } from './Transitions';

interface StudioRailProps {
  session: WorkSession;
  backdrop: BackdropDefinition;
  activeTab: TabId;
  signedRemainingMs: number;
  onStartSprint: () => void;
  onNextBackdrop: () => void;
  onOpenScenes: () => void;
}

/**
 * Hermes Split Workspace right-hand contextual rail:
 * keeps the living photograph, giant light clock preview, current step trail,
 * session direction, and cycle progress bars visible without clutter.
 */
export function StudioRail({
  session,
  backdrop,
  activeTab,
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

  const stepHighlight =
    activeTab === 'debrief' ? 'review' : session.timer.running ? 'focus' : 'plan';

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
      className="hidden lg:flex w-[348px] xl:w-[376px] shrink-0 flex-col justify-between p-7 select-none relative"
      style={{
        borderLeft: `1px solid ${backdrop.lineColor}`,
        color: backdrop.textColor,
      }}
    >
      {/* Top: Hermes Plan / Focus / Review trail */}
      <div
        className="flex items-center justify-between pb-5 text-[12.5px]"
        style={{
          borderBottom: `1px solid ${backdrop.lineColor}`,
          color: backdrop.mutedColor,
        }}
      >
        <div className="flex items-center gap-2.5" aria-label="Session stages">
          <span
            style={{
              color: stepHighlight === 'plan' ? backdrop.accentColor : backdrop.mutedColor,
              fontWeight: stepHighlight === 'plan' ? 600 : 400,
            }}
          >
            Plan
          </span>
          <span className="opacity-40">/</span>
          <span
            style={{
              color: stepHighlight === 'focus' ? backdrop.accentColor : backdrop.mutedColor,
              fontWeight: stepHighlight === 'focus' ? 600 : 400,
            }}
          >
            Focus
          </span>
          <span className="opacity-40">/</span>
          <span
            style={{
              color: stepHighlight === 'review' ? backdrop.accentColor : backdrop.mutedColor,
              fontWeight: stepHighlight === 'review' ? 600 : 400,
            }}
          >
            Review
          </span>
        </div>

        <button
          type="button"
          onClick={onNextBackdrop}
          title="Next scene (B)"
          className="inline-flex items-center gap-1 text-[11.5px] px-2.5 py-1 rounded-full backdrop-blur-md transition-opacity opacity-85 hover:opacity-100"
          style={pillBtnStyle}
        >
          <span className="max-w-[100px] truncate">{backdrop.name}</span>
          <ChevronRight className="w-3 h-3 opacity-75" aria-hidden="true" />
        </button>
      </div>

      {/* Center: Sculptural Hermes Light Numerals + Direct Launch */}
      <div className="my-auto py-6">
        <div
          className="text-xs font-medium tracking-wide mb-2 tabular-nums"
          style={{ color: backdrop.mutedColor }}
        >
          {session.totalCycles === 1
            ? 'Sprint · One focus block'
            : `Block ${activeCycle.num} of ${session.cycles.length}`}
        </div>

        <div
          className="text-[76px] xl:text-[88px] font-extralight leading-[0.98] tracking-[-0.04em] tabular-nums"
          style={{
            textShadow: isLight ? 'none' : '0 4px 28px rgba(0,0,0,0.34)',
          }}
        >
          <SubtleNumber value={clockDisplay} direction={signedRemainingMs < 0 ? 1 : -1} />
        </div>

        <p
          className="mt-3 text-[16px] font-medium leading-snug tracking-tight"
          style={{
            textWrap: 'balance',
            textShadow: isLight ? 'none' : '0 2px 14px rgba(0,0,0,0.34)',
          }}
        >
          {activeCycle.target || session.prepare.accomplish || 'Set a target'}
        </p>

        {activeCycle.firstStep && (
          <p
            className="mt-1.5 text-[13px] leading-snug"
            style={{ color: backdrop.mutedColor }}
          >
            {activeCycle.firstStep}
          </p>
        )}

        {session.timer.running && (
          <div className="mt-5 flex items-center gap-2">
            <button
              type="button"
              onClick={onStartSprint}
              className="inline-flex items-center gap-2 h-9 px-4 rounded-[8px] text-[13px] font-semibold tracking-tight transition-transform active:scale-[0.98]"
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

      {/* Bottom: Your Session Schedule & Hermes Hairline Progress Segments */}
      <div
        className="pt-5"
        style={{
          borderTop: `1px solid ${backdrop.lineColor}`,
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
                  : 'rgba(243, 173, 101, 0.18)',
                color: isLight ? backdrop.textColor : backdrop.accentColor,
              }}
            >
              {session.breakMins}m break
            </span>
          </span>
        </div>

        <div className="mt-1 flex items-baseline justify-between text-xs opacity-85">
          <button
            type="button"
            onClick={onOpenScenes}
            className="hover:underline underline-offset-2 text-left"
          >
            {backdrop.name}
          </button>
          <span className="font-mono-num">Ends {getSessionEndTimeLabel(session)}</span>
        </div>

        {/* Hermes amber hairline progress indicators */}
        <div className="flex items-center gap-1.5 mt-4" aria-hidden="true">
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
