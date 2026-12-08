import { useEffect, useRef } from 'react';
import { Bell, Check, Volume2 } from 'lucide-react';
import type { BackdropDefinition } from '../constants/backdrops';
import type { SoundPreset } from '../types/cycles';
import { SOUND_PRESETS } from '../utils/focusAudio';

interface SoundPopoverProps {
  open: boolean;
  sound: SoundPreset;
  volume: number;
  chime: boolean;
  backdrop: BackdropDefinition;
  onSelectSound: (preset: SoundPreset) => void;
  onChangeVolume: (vol: number) => void;
  onToggleChime: () => void;
  onTestChime: () => void;
  onClose: () => void;
}

export function SoundPopover({
  open,
  sound,
  volume,
  chime,
  backdrop,
  onSelectSound,
  onChangeVolume,
  onToggleChime,
  onTestChime,
  onClose,
}: SoundPopoverProps) {
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        onClose();
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  const isLight = backdrop.isLight;

  return (
    <div
      ref={ref}
      role="dialog"
      aria-label="Focus sound"
      className="fixed top-[56px] right-4 sm:right-6 z-50 w-[256px] rounded-[13px] backdrop-blur-2xl shadow-[0_24px_64px_rgba(0,0,0,0.42)] overflow-hidden animate-modal-snap"
      style={{
        backgroundColor: backdrop.panelBgElevated,
        border: `1px solid ${backdrop.lineColor}`,
        color: backdrop.textColor,
      }}
    >
      <div className="p-2" role="radiogroup" aria-label="Ambient track">
        {SOUND_PRESETS.map((preset) => {
          const active = sound === preset.id;
          return (
            <button
              key={preset.id}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => onSelectSound(preset.id)}
              className="w-full px-3 py-2 rounded-[8px] flex items-center justify-between text-left transition-colors"
              style={
                active
                  ? {
                      backgroundColor: isLight
                        ? 'rgba(22, 40, 33, 0.09)'
                        : 'rgba(243, 173, 101, 0.16)',
                      color: backdrop.textColor,
                    }
                  : { color: backdrop.mutedColor }
              }
            >
              <div>
                <div className="text-[12.5px] font-medium leading-tight">{preset.label}</div>
                <div className="text-[10.5px] opacity-65">{preset.note}</div>
              </div>
              {active && (
                <Check
                  className="w-3.5 h-3.5 shrink-0"
                  style={{ color: backdrop.accentColor }}
                  aria-hidden="true"
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Volume Slider */}
      <div
        className="px-3.5 py-3 flex items-center gap-2.5"
        style={{ borderTop: `1px solid ${backdrop.lineColor}` }}
      >
        <Volume2 className="w-3.5 h-3.5 shrink-0 opacity-70" aria-hidden="true" />
        <input
          type="range"
          min={0}
          max={100}
          value={volume}
          onChange={(e) => onChangeVolume(Number(e.target.value))}
          aria-label="Sound volume"
          className="flex-1 h-1 accent-[#f3ad65] cursor-pointer"
        />
        <span
          className="font-mono-num text-[10.5px] w-7 text-right"
          style={{ color: backdrop.mutedColor }}
        >
          {volume}%
        </span>
      </div>

      {/* Soft Chime Toggle */}
      <div
        className="px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs"
        style={{ borderTop: `1px solid ${backdrop.lineColor}` }}
      >
        <button
          type="button"
          onClick={onToggleChime}
          className="inline-flex items-center gap-2 opacity-90 hover:opacity-100"
        >
          <Bell
            className="w-3.5 h-3.5"
            style={{ color: chime ? backdrop.accentColor : backdrop.mutedColor }}
            aria-hidden="true"
          />
          <span>End chime</span>
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onTestChime}
            className="text-[11px] opacity-65 hover:opacity-100 transition-opacity"
            style={{ color: backdrop.mutedColor }}
          >
            Test
          </button>
          <button
            type="button"
            role="switch"
            aria-checked={chime}
            onClick={onToggleChime}
            className="w-8 h-4.5 rounded-full p-0.5 transition-colors flex items-center"
            style={{
              backgroundColor: chime
                ? backdrop.accentColor
                : isLight
                ? 'rgba(0,0,0,0.12)'
                : 'rgba(255,255,255,0.14)',
              justifyContent: chime ? 'flex-end' : 'flex-start',
            }}
          >
            <span
              className="w-3.5 h-3.5 rounded-full shadow"
              style={{ backgroundColor: chime ? backdrop.accentInk : backdrop.mutedColor }}
            />
          </button>
        </div>
      </div>
    </div>
  );
}
