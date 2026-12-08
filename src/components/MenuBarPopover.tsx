import { ArrowUpRight, BookmarkPlus, Pause, Play } from 'lucide-react';
import type { WorkSession } from '../types/cycles';
import { formatSignedMMSS } from '../utils/cyclesEngine';
import { AppLogo } from './AppLogo';

interface MenuBarPopoverProps {
  session: WorkSession;
  signedRemainingMs: number;
  onToggleTimer: () => void;
  onOpenPark: () => void;
  onOpenMini: () => void;
  onOpenFull: () => void;
}

/**
 * Native macOS Menu Bar dropdown popover (click tray icon or press ⌘⇧F anywhere):
 * 2-second check-in on the active Focus Cycle, timer controls, and quick jump to Studio/Mini.
 */
export function MenuBarPopover({
  session,
  signedRemainingMs,
  onToggleTimer,
  onOpenPark,
  onOpenMini,
  onOpenFull,
}: MenuBarPopoverProps) {
  const activeCycle = session.cycles[session.selectedIdx] ?? session.cycles[0];
  const isOvertime = session.mode === 'sprint' && signedRemainingMs < 0;
  const clock =
    session.mode === 'plan'
      ? `${String(session.cycleMins).padStart(2, '0')}:00`
      : formatSignedMMSS(signedRemainingMs);

  const hits = session.cycles.filter((c) => c.completed === 'yes').length;

  return (
    <div className="flex h-full w-full flex-col bg-[#102029] text-[#f4f3ee] select-none overflow-hidden rounded-[12px] border border-white/[0.14]">
      {/* Header */}
      <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-white/[0.10]">
        <div className="flex items-center gap-2 min-w-0">
          <AppLogo isLight={false} size={22} accentColor="#f3ad65" />
          <div className="min-w-0">
            <div className="text-[12.5px] font-semibold leading-tight truncate">Focus Cycles</div>
            <div className="font-mono-num text-[10.5px] text-[#b8c7ce]/80 leading-tight">
              {session.mode === 'review'
                ? `Break · Cycle ${activeCycle.num}`
                : `Cycle ${activeCycle.num} of ${session.cycles.length}`}
            </div>
          </div>
        </div>

        <span className="font-mono-num text-[11px] text-[#b8c7ce]/80">
          {hits}/{session.cycles.length} hit
        </span>
      </div>

      {/* Live Clock + Target */}
      <div className="flex-1 flex flex-col justify-center px-4 py-3">
        <div
          className="text-[46px] font-extralight leading-none tracking-[-0.04em] tabular-nums"
          style={{ color: isOvertime ? '#f3ad65' : '#f4f3ee' }}
        >
          {clock}
        </div>

        <p className="mt-2.5 text-[13.5px] font-medium leading-snug line-clamp-2">
          {activeCycle.target || session.prepare.accomplish || 'Ready to plan your next block'}
        </p>

        {activeCycle.firstStep && (
          <p className="mt-1 text-[11.5px] text-[#b8c7ce]/80 truncate">
            First move: {activeCycle.firstStep}
          </p>
        )}

        <div className="mt-4 flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleTimer}
            className="flex-1 h-8 rounded-[7px] bg-[#f3ad65] hover:bg-[#f8be82] text-[#102029] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
          >
            {session.timer.running ? (
              <>
                <Pause className="w-3.5 h-3.5" />
                <span>Pause</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>{session.mode === 'plan' ? 'Start Cycle' : 'Resume'}</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenPark}
            className="h-8 px-3 rounded-[7px] border border-white/[0.16] text-xs font-medium text-[#f4f3ee]/90 hover:bg-white/[0.08] inline-flex items-center gap-1.5 transition-colors"
          >
            <BookmarkPlus className="w-3.5 h-3.5" />
            <span>Park</span>
          </button>
        </div>
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between gap-2 px-4 py-2.5 border-t border-white/[0.10] bg-[#0b1820] text-[11.5px]">
        <span className="font-mono-num text-[#b8c7ce]/70">⌘⇧F anywhere</span>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onOpenMini}
            className="text-[#b8c7ce] hover:text-white transition-colors"
          >
            Mini
          </button>
          <button
            type="button"
            onClick={onOpenFull}
            className="inline-flex items-center gap-0.5 font-medium text-[#f4f3ee] hover:text-white transition-colors"
          >
            <span>Open Studio</span>
            <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
