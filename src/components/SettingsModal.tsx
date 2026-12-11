import { X } from 'lucide-react';
import type { BackdropDefinition } from '../constants/backdrops';
import type { AppearancePrefs } from '../types/cycles';
import { SOUND_PRESETS } from '../utils/focusAudio';
import { BounceToggle, SlidingTabsTrack, useAnimatedPresence } from './Transitions';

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
  const { mounted, stateClass } = useAnimatedPresence(open, '--modal-close-dur', 150);
  if (!mounted) return null;

  const isLight = backdrop.isLight;
  const pillBg = isLight ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.08)';
  const toggleOff = isLight ? 'rgba(0,0,0,0.14)' : 'rgba(255,255,255,0.16)';
  const thumbOff = isLight ? '#ffffff' : '#dce4e8';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Settings"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className={`t-modal-backdrop ${stateClass} fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4`}
    >
      <div
        className={`t-modal ${stateClass} w-full max-w-[480px] rounded-[16px] backdrop-blur-2xl shadow-[0_28px_80px_rgba(0,0,0,0.45)] overflow-hidden`}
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
            <div className="inline-flex rounded-[8px] p-0.5" style={{ backgroundColor: pillBg }}>
              <SlidingTabsTrack
                activeKey={appearance.focusLayout}
                className="gap-0.5"
                pillClassName="rounded-[6px]"
                pillStyle={{ backgroundColor: backdrop.accentColor }}
              >
                {(['split', 'immersive'] as const).map((layout) => {
                  const active = appearance.focusLayout === layout;
                  return (
                    <button
                      key={layout}
                      type="button"
                      data-tab-active={active ? 'true' : 'false'}
                      onClick={() => onUpdateAppearance({ focusLayout: layout })}
                      className="relative z-10 px-2.5 py-1 rounded-[6px] text-xs font-medium capitalize transition-colors"
                      style={{ color: active ? backdrop.accentInk : backdrop.mutedColor }}
                    >
                      {layout}
                    </button>
                  );
                })}
              </SlidingTabsTrack>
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
            <BounceToggle
              checked={appearance.miniOnMinimize}
              onToggle={() => onUpdateAppearance({ miniOnMinimize: !appearance.miniOnMinimize })}
              ariaLabel="Mini Bar when minimized"
              activeColor={backdrop.accentColor}
              inactiveColor={toggleOff}
              thumbActiveColor={backdrop.accentInk}
              thumbInactiveColor={thumbOff}
            />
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
            <div className="inline-flex rounded-[8px] p-0.5" style={{ backgroundColor: pillBg }}>
              <SlidingTabsTrack
                activeKey={appearance.miniLayout}
                className="gap-0.5"
                pillClassName="rounded-[6px]"
                pillStyle={{ backgroundColor: backdrop.accentColor }}
              >
                {(['bar', 'card'] as const).map((layout) => {
                  const active = appearance.miniLayout === layout;
                  return (
                    <button
                      key={layout}
                      type="button"
                      data-tab-active={active ? 'true' : 'false'}
                      onClick={() => onUpdateAppearance({ miniLayout: layout })}
                      className="relative z-10 px-2.5 py-1 rounded-[6px] text-xs font-medium capitalize transition-colors"
                      style={{ color: active ? backdrop.accentInk : backdrop.mutedColor }}
                    >
                      {layout}
                    </button>
                  );
                })}
              </SlidingTabsTrack>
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
            <BounceToggle
              checked={appearance.chime}
              onToggle={() => onUpdateAppearance({ chime: !appearance.chime })}
              ariaLabel="Completion chime"
              activeColor={backdrop.accentColor}
              inactiveColor={toggleOff}
              thumbActiveColor={backdrop.accentInk}
              thumbInactiveColor={thumbOff}
            />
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
            <BounceToggle
              checked={appearance.alwaysOnTop}
              onToggle={onToggleAlwaysOnTop}
              ariaLabel="Always on top"
              activeColor={backdrop.accentColor}
              inactiveColor={toggleOff}
              thumbActiveColor={backdrop.accentInk}
              thumbInactiveColor={thumbOff}
            />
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
            <BounceToggle
              checked={appearance.reducedMotion}
              onToggle={() => onUpdateAppearance({ reducedMotion: !appearance.reducedMotion })}
              ariaLabel="Reduce motion"
              activeColor={backdrop.accentColor}
              inactiveColor={toggleOff}
              thumbActiveColor={backdrop.accentInk}
              thumbInactiveColor={thumbOff}
            />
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
