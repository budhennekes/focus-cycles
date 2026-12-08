import { X } from 'lucide-react';
import type { BackdropDefinition } from '../constants/backdrops';
import type { AppearancePrefs } from '../types/cycles';
import { SOUND_PRESETS } from '../utils/focusAudio';

interface SettingsModalProps {
  open: boolean;
  appearance: AppearancePrefs;
  backdrop: BackdropDefinition;
  dataPath: string | null;
  onUpdateAppearance: (patch: Partial<AppearancePrefs>) => void;
  onToggleAlwaysOnTop: () => void;
  onReplayOnboarding: () => void;
  onClose: () => void;
}

export function SettingsModal({
  open,
  appearance,
  backdrop,
  dataPath,
  onUpdateAppearance,
  onToggleAlwaysOnTop,
  onReplayOnboarding,
  onClose,
}: SettingsModalProps) {
  if (!open) return null;

  const isLight = backdrop.isLight;
  const pillBg = isLight ? 'rgba(0,0,0,0.05)' : 'rgba(255,255,255,0.07)';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Settings"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div
        className="w-full max-w-[480px] rounded-[16px] backdrop-blur-2xl shadow-[0_28px_80px_rgba(0,0,0,0.45)] overflow-hidden animate-modal-snap"
        style={{
          backgroundColor: backdrop.panelBgElevated,
          border: `1px solid ${backdrop.lineColor}`,
          color: backdrop.textColor,
        }}
      >
        <div
          className="px-5 py-4 flex items-center justify-between"
          style={{ borderBottom: `1px solid ${backdrop.lineColor}` }}
        >
          <h2 className="text-[15px] font-semibold tracking-tight">Settings</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="w-8 h-8 rounded-lg inline-flex items-center justify-center opacity-75 hover:opacity-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-5 py-2 divide-y" style={{ borderColor: backdrop.lineColor }}>
          {/* Focus layout */}
          <div
            className="py-3.5 flex items-center justify-between gap-4"
            style={{ borderColor: backdrop.lineColor }}
          >
            <div>
              <div className="text-[13px] font-medium">Focus stage layout</div>
              <div className="text-[11.5px]" style={{ color: backdrop.mutedColor }}>
                Hermes split rail or centered immersive view
              </div>
            </div>
            <div className="inline-flex rounded-[8px] p-0.5 gap-0.5" style={{ backgroundColor: pillBg }}>
              {(['split', 'immersive'] as const).map((layout) => {
                const active = appearance.focusLayout === layout;
                return (
                  <button
                    key={layout}
                    type="button"
                    onClick={() => onUpdateAppearance({ focusLayout: layout })}
                    className="px-2.5 py-1 rounded-[6px] text-xs font-medium capitalize"
                    style={
                      active
                        ? {
                            backgroundColor: backdrop.accentColor,
                            color: backdrop.accentInk,
                          }
                        : { color: backdrop.mutedColor }
                    }
                  >
                    {layout}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Mini Bar when minimized */}
          <div
            className="py-3.5 flex items-center justify-between gap-4"
            style={{ borderColor: backdrop.lineColor }}
          >
            <div>
              <div className="text-[13px] font-medium">Mini Bar when minimized</div>
              <div className="text-[11.5px]" style={{ color: backdrop.mutedColor }}>
                Float a compact timer bar when you minimize the window
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={appearance.miniOnMinimize}
              onClick={() => onUpdateAppearance({ miniOnMinimize: !appearance.miniOnMinimize })}
              className="w-10 h-6 rounded-full p-0.5 transition-colors flex items-center shrink-0"
              style={{
                backgroundColor: appearance.miniOnMinimize ? backdrop.accentColor : pillBg,
                justifyContent: appearance.miniOnMinimize ? 'flex-end' : 'flex-start',
              }}
            >
              <span
                className="w-5 h-5 rounded-full shadow"
                style={{
                  backgroundColor: appearance.miniOnMinimize
                    ? backdrop.accentInk
                    : backdrop.mutedColor,
                }}
              />
            </button>
          </div>

          {/* Mini mode layout */}
          <div
            className="py-3.5 flex items-center justify-between gap-4"
            style={{ borderColor: backdrop.lineColor }}
          >
            <div>
              <div className="text-[13px] font-medium">Mini style</div>
              <div className="text-[11.5px]" style={{ color: backdrop.mutedColor }}>
                Horizontal bar or corner card (⌘M)
              </div>
            </div>
            <div className="inline-flex rounded-[8px] p-0.5 gap-0.5" style={{ backgroundColor: pillBg }}>
              {(['bar', 'card'] as const).map((layout) => {
                const active = appearance.miniLayout === layout;
                return (
                  <button
                    key={layout}
                    type="button"
                    onClick={() => onUpdateAppearance({ miniLayout: layout })}
                    className="px-2.5 py-1 rounded-[6px] text-xs font-medium capitalize"
                    style={
                      active
                        ? {
                            backgroundColor: backdrop.accentColor,
                            color: backdrop.accentInk,
                          }
                        : { color: backdrop.mutedColor }
                    }
                  >
                    {layout}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Ambient Sound */}
          <div
            className="py-3.5 flex items-center justify-between gap-4"
            style={{ borderColor: backdrop.lineColor }}
          >
            <div>
              <div className="text-[13px] font-medium">Focus sound</div>
              <div className="text-[11.5px]" style={{ color: backdrop.mutedColor }}>
                Bundled CC0 audio · press M to toggle
              </div>
            </div>
            <select
              value={appearance.sound}
              onChange={(e) => {
                const next = e.target.value as AppearancePrefs['sound'];
                onUpdateAppearance(
                  next === 'off' ? { sound: next } : { sound: next, lastSound: next }
                );
              }}
              className="text-xs rounded-[7px] px-2.5 py-1.5 focus:outline-none"
              style={{
                backgroundColor: pillBg,
                border: `1px solid ${backdrop.lineColor}`,
                color: backdrop.textColor,
              }}
            >
              {SOUND_PRESETS.map((p) => (
                <option key={p.id} value={p.id} style={{ color: '#111318' }}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>

          {/* Completion Chime */}
          <div
            className="py-3.5 flex items-center justify-between gap-4"
            style={{ borderColor: backdrop.lineColor }}
          >
            <div>
              <div className="text-[13px] font-medium">Completion chime</div>
              <div className="text-[11.5px]" style={{ color: backdrop.mutedColor }}>
                Soft harmonic tone when a block reaches 00:00
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={appearance.chime}
              onClick={() => onUpdateAppearance({ chime: !appearance.chime })}
              className="w-10 h-6 rounded-full p-0.5 transition-colors flex items-center"
              style={{
                backgroundColor: appearance.chime ? backdrop.accentColor : pillBg,
                justifyContent: appearance.chime ? 'flex-end' : 'flex-start',
              }}
            >
              <span
                className="w-5 h-5 rounded-full shadow"
                style={{
                  backgroundColor: appearance.chime ? backdrop.accentInk : backdrop.mutedColor,
                }}
              />
            </button>
          </div>

          {/* Always on Top */}
          <div
            className="py-3.5 flex items-center justify-between gap-4"
            style={{ borderColor: backdrop.lineColor }}
          >
            <div>
              <div className="text-[13px] font-medium">Always on top</div>
              <div className="text-[11.5px]" style={{ color: backdrop.mutedColor }}>
                Keep the window floating above other apps (⌘⇧T)
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={appearance.alwaysOnTop}
              onClick={onToggleAlwaysOnTop}
              className="w-10 h-6 rounded-full p-0.5 transition-colors flex items-center"
              style={{
                backgroundColor: appearance.alwaysOnTop ? backdrop.accentColor : pillBg,
                justifyContent: appearance.alwaysOnTop ? 'flex-end' : 'flex-start',
              }}
            >
              <span
                className="w-5 h-5 rounded-full shadow"
                style={{
                  backgroundColor: appearance.alwaysOnTop
                    ? backdrop.accentInk
                    : backdrop.mutedColor,
                }}
              />
            </button>
          </div>

          {/* Reduced motion */}
          <div
            className="py-3.5 flex items-center justify-between gap-4"
            style={{ borderColor: backdrop.lineColor }}
          >
            <div>
              <div className="text-[13px] font-medium">Reduce motion</div>
              <div className="text-[11.5px]" style={{ color: backdrop.mutedColor }}>
                Disable ambient photo drift and animations
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={appearance.reducedMotion}
              onClick={() => onUpdateAppearance({ reducedMotion: !appearance.reducedMotion })}
              className="w-10 h-6 rounded-full p-0.5 transition-colors flex items-center"
              style={{
                backgroundColor: appearance.reducedMotion ? backdrop.accentColor : pillBg,
                justifyContent: appearance.reducedMotion ? 'flex-end' : 'flex-start',
              }}
            >
              <span
                className="w-5 h-5 rounded-full shadow"
                style={{
                  backgroundColor: appearance.reducedMotion
                    ? backdrop.accentInk
                    : backdrop.mutedColor,
                }}
              />
            </button>
          </div>

          {/* Replay intro + Data path */}
          <div
            className="py-4 flex flex-col gap-2.5"
            style={{ borderColor: backdrop.lineColor }}
          >
            <div className="flex items-center justify-between">
              <span className="text-[12px]" style={{ color: backdrop.mutedColor }}>
                Welcome walkthrough
              </span>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onReplayOnboarding();
                }}
                className="text-xs font-medium px-3 py-1 rounded-[7px]"
                style={{
                  backgroundColor: pillBg,
                  border: `1px solid ${backdrop.lineColor}`,
                }}
              >
                Show Introduction
              </button>
            </div>
            {dataPath && (
              <p
                className="font-mono-num text-[10.5px] opacity-65 break-all"
                style={{ color: backdrop.mutedColor }}
              >
                Local store: {dataPath}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
