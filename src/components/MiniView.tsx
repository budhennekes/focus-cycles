import { useRef, useState, type FormEvent } from 'react';
import {
  ArrowUpRight,
  BookmarkPlus,
  LayoutPanelTop,
  Pause,
  Play,
  Square,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { BackdropDefinition } from '../constants/backdrops';
import type { MiniLayout, SoundPreset, WorkSession } from '../types/cycles';
import { formatSignedMMSS } from '../utils/cyclesEngine';

interface MiniViewProps {
  session: WorkSession;
  backdrop: BackdropDefinition;
  miniLayout: MiniLayout;
  sound: SoundPreset;
  signedRemainingMs: number;
  onToggleTimer: () => void;
  onAddTwoMinutes: () => void;
  onParkInline: (text: string) => void;
  onToggleSound: () => void;
  onStartBreak: () => void;
  onToggleMiniLayout: () => void;
  onExpandStudio: () => void;
}

/**
 * Floating always-on-top Superhuman Mini Bar / Mini Card HUD.
 * Automatically floats above other apps when minimized or triggered with ⌘M.
 * Supports inline distraction parking so you never have to leave your active app.
 */
export function MiniView({
  session,
  backdrop,
  miniLayout,
  sound,
  signedRemainingMs,
  onToggleTimer,
  onAddTwoMinutes,
  onParkInline,
  onToggleSound,
  onStartBreak,
  onToggleMiniLayout,
  onExpandStudio,
}: MiniViewProps) {
  const [parking, setParking] = useState(false);
  const [parkText, setParkText] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);

  const activeCycle = session.cycles[session.selectedIdx] ?? session.cycles[0];
  const isOvertime = session.mode === 'sprint' && signedRemainingMs < 0;
  const totalDurMs = Math.max(
    1,
    (session.mode === 'review' ? session.breakMins : session.cycleMins) * 60_000
  );
  const progressPct = isOvertime
    ? 100
    : Math.min(100, Math.max(0, (1 - Math.max(0, signedRemainingMs) / totalDurMs) * 100));

  const clock =
    session.mode === 'plan'
      ? `${String(session.cycleMins).padStart(2, '0')}:00`
      : formatSignedMMSS(signedRemainingMs);

  const isLight = backdrop.isLight;
  const solidSurfaceBg = isLight ? '#faf8f3' : '#102029';
  const solidBorder = isLight ? 'rgba(22, 40, 33, 0.16)' : 'rgba(244, 243, 238, 0.15)';
  const solidSheen = isLight
    ? 'inset 0 1px 0 rgba(255, 255, 255, 0.85)'
    : 'inset 0 1px 0 rgba(255, 255, 255, 0.08)';
  const subtleBtn = isLight
    ? 'hover:bg-black/[0.08] text-[#162821]'
    : 'hover:bg-white/[0.12] text-[#f4f3ee]';

  function openInlinePark() {
    setParking(true);
    setParkText('');
    window.setTimeout(() => inputRef.current?.focus(), 20);
  }

  function submitPark(e: FormEvent) {
    e.preventDefault();
    const cleaned = parkText.trim();
    if (cleaned) onParkInline(cleaned);
    setParking(false);
    setParkText('');
  }

  if (miniLayout === 'card') {
    return (
      <div
        className="relative flex flex-col justify-between h-full w-full p-4 select-none rounded-[14px] overflow-hidden"
        style={{
          backgroundColor: solidSurfaceBg,
          border: `1px solid ${solidBorder}`,
          boxShadow: solidSheen,
          color: backdrop.textColor,
        }}
      >
        <div className="app-drag flex items-center justify-between gap-2">
          <span className="font-mono-num text-[11px]" style={{ color: backdrop.mutedColor }}>
            {session.mode === 'review'
              ? `Break · C${activeCycle.num}`
              : `Cycle ${activeCycle.num}/${session.cycles.length}`}
          </span>
          <div className="flex items-center gap-0.5 app-no-drag">
            <button
              type="button"
              onClick={onToggleSound}
              title="Sound on/off"
              className={`p-1 rounded ${subtleBtn}`}
            >
              {sound === 'off' ? (
                <VolumeX className="w-3.5 h-3.5 opacity-65" />
              ) : (
                <Volume2 className="w-3.5 h-3.5" style={{ color: backdrop.accentColor }} />
              )}
            </button>
            <button
              type="button"
              onClick={onToggleMiniLayout}
              title="Mini Bar"
              className={`p-1 rounded ${subtleBtn}`}
            >
              <LayoutPanelTop className="w-3.5 h-3.5 opacity-75" />
            </button>
            <button
              type="button"
              onClick={onExpandStudio}
              title="Expand"
              className={`p-1 rounded ${subtleBtn}`}
            >
              <ArrowUpRight className="w-3.5 h-3.5 opacity-80" />
            </button>
          </div>
        </div>

        {parking ? (
          <form onSubmit={submitPark} className="my-auto app-no-drag">
            <input
              ref={inputRef}
              type="text"
              value={parkText}
              onChange={(e) => setParkText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') setParking(false);
              }}
              placeholder="Park a thought, press Enter…"
              className="w-full py-2 text-[13.5px] bg-transparent focus:outline-none placeholder:opacity-50"
              style={{ borderBottom: `1px solid ${backdrop.accentColor}` }}
            />
          </form>
        ) : (
          <div className="my-auto">
            <div
              className="text-[40px] font-extralight leading-none tracking-[-0.04em] tabular-nums"
              style={{ color: isOvertime ? '#f3ad65' : backdrop.textColor }}
            >
              {clock}
            </div>
            <p className="mt-1.5 text-[13px] font-medium truncate">
              {activeCycle.target || session.prepare.accomplish || 'Focus Cycle'}
            </p>
            <div
              className="mt-2.5 h-[2px] w-full rounded-full overflow-hidden"
              style={{ backgroundColor: backdrop.lineColor }}
            >
              <div
                className="h-full transition-[width] duration-300"
                style={{ width: `${progressPct}%`, backgroundColor: backdrop.accentColor }}
              />
            </div>
          </div>
        )}

        <div className="flex items-center justify-between gap-1.5 app-no-drag">
          <button
            type="button"
            onClick={onToggleTimer}
            className="h-7 px-3 rounded-[6px] text-xs font-semibold inline-flex items-center gap-1"
            style={{
              backgroundColor: backdrop.accentColor,
              color: backdrop.accentInk,
            }}
          >
            {session.timer.running ? (
              <>
                <Pause className="w-3 h-3" />
                <span>Pause</span>
              </>
            ) : (
              <>
                <Play className="w-3 h-3 fill-current" />
                <span>{session.mode === 'plan' ? 'Start' : 'Resume'}</span>
              </>
            )}
          </button>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onAddTwoMinutes}
              className={`h-7 px-2 rounded text-[11px] font-mono-num ${subtleBtn}`}
            >
              +2m
            </button>
            <button
              type="button"
              onClick={parking ? () => setParking(false) : openInlinePark}
              title="Park a thought"
              className={`h-7 w-7 rounded inline-flex items-center justify-center ${subtleBtn}`}
            >
              {parking ? <X className="w-3.5 h-3.5" /> : <BookmarkPlus className="w-3.5 h-3.5" />}
            </button>
            {session.mode === 'sprint' && (
              <button
                type="button"
                onClick={onStartBreak}
                title="End block"
                className={`h-7 px-2 rounded text-[11px] ${subtleBtn}`}
              >
                End
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Sleek Floating Horizontal Mini Bar
  return (
    <div
      className="relative flex flex-col justify-between h-full w-full select-none rounded-[13px] overflow-hidden"
      style={{
        backgroundColor: solidSurfaceBg,
        border: `1px solid ${solidBorder}`,
        boxShadow: solidSheen,
        color: backdrop.textColor,
      }}
    >
      <div className="app-drag flex-1 flex items-center justify-between gap-3 px-4">
        {parking ? (
          <form onSubmit={submitPark} className="flex-1 flex items-center gap-2 app-no-drag">
            <BookmarkPlus
              className="w-3.5 h-3.5 shrink-0"
              style={{ color: backdrop.accentColor }}
            />
            <input
              ref={inputRef}
              type="text"
              value={parkText}
              onChange={(e) => setParkText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') setParking(false);
              }}
              placeholder="Park a stray thought, press Enter…"
              className="flex-1 text-[13px] bg-transparent focus:outline-none placeholder:opacity-50"
            />
            <button
              type="button"
              onClick={() => setParking(false)}
              className={`p-1 rounded ${subtleBtn}`}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </form>
        ) : (
          <div className="flex items-center gap-3 min-w-0">
            <span
              className="text-[24px] font-extralight tracking-[-0.03em] tabular-nums shrink-0"
              style={{ color: isOvertime ? '#f3ad65' : backdrop.textColor }}
            >
              {clock}
            </span>

            <div className="min-w-0">
              <div className="text-[12.5px] font-medium truncate leading-tight">
                {activeCycle.target || session.prepare.accomplish || 'Focus Cycle'}
              </div>
              <div
                className="text-[10.5px] font-mono-num truncate leading-tight mt-0.5"
                style={{ color: backdrop.mutedColor }}
              >
                {session.mode === 'review'
                  ? `Break · C${activeCycle.num}`
                  : `C${activeCycle.num}/${session.cycles.length}`}
                {activeCycle.firstStep ? ` · ${activeCycle.firstStep}` : ''}
              </div>
            </div>
          </div>
        )}

        <div className="flex items-center gap-1 shrink-0 app-no-drag">
          <button
            type="button"
            onClick={onToggleTimer}
            className="h-7 px-2.5 rounded-[7px] text-[11.5px] font-semibold inline-flex items-center gap-1"
            style={{
              backgroundColor: backdrop.accentColor,
              color: backdrop.accentInk,
            }}
          >
            {session.timer.running ? (
              <>
                <Pause className="w-3 h-3" />
                <span>Pause</span>
              </>
            ) : (
              <>
                <Play className="w-3 h-3 fill-current" />
                <span>{session.mode === 'plan' ? 'Start' : 'Resume'}</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onAddTwoMinutes}
            title="Add 2 minutes"
            className={`h-7 px-1.5 rounded text-[11px] font-mono-num ${subtleBtn}`}
          >
            +2m
          </button>

          <button
            type="button"
            onClick={openInlinePark}
            title="Park a thought"
            className={`h-7 w-7 rounded inline-flex items-center justify-center ${subtleBtn}`}
          >
            <BookmarkPlus className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={onToggleSound}
            title="Sound on/off"
            className={`h-7 w-7 rounded inline-flex items-center justify-center ${subtleBtn}`}
          >
            {sound === 'off' ? (
              <VolumeX className="w-3.5 h-3.5 opacity-65" />
            ) : (
              <Volume2 className="w-3.5 h-3.5" style={{ color: backdrop.accentColor }} />
            )}
          </button>

          {session.mode === 'sprint' && (
            <button
              type="button"
              onClick={onStartBreak}
              title="End block & review"
              className={`h-7 w-7 rounded inline-flex items-center justify-center ${subtleBtn}`}
            >
              <Square className="w-3 h-3" />
            </button>
          )}

          <button
            type="button"
            onClick={onToggleMiniLayout}
            title="Switch to Mini Card"
            className={`h-7 w-7 rounded inline-flex items-center justify-center ${subtleBtn}`}
          >
            <LayoutPanelTop className="w-3.5 h-3.5 opacity-75" />
          </button>

          <button
            type="button"
            onClick={onExpandStudio}
            title="Expand window"
            className={`h-7 w-7 rounded inline-flex items-center justify-center ${subtleBtn}`}
          >
            <ArrowUpRight className="w-3.5 h-3.5 opacity-85" />
          </button>
        </div>
      </div>

      {/* 2px progress hairline */}
      <div className="h-[2px] w-full" style={{ backgroundColor: backdrop.lineColor }}>
        <div
          className="h-full transition-[width] duration-300"
          style={{ width: `${progressPct}%`, backgroundColor: backdrop.accentColor }}
        />
      </div>
    </div>
  );
}
