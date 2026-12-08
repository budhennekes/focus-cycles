import {
  AlertTriangle,
  Command,
  Image as ImageIcon,
  PictureInPicture2,
  Settings,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { BackdropDefinition } from '../constants/backdrops';
import type { SoundPreset, TabId } from '../types/cycles';
import { getSoundLabel } from '../utils/focusAudio';
import { AppLogo } from './AppLogo';

interface TopBarProps {
  backdrop: BackdropDefinition;
  activeTab: TabId;
  sound: SoundPreset;
  isMacElectron: boolean;
  saveError: string | null;
  onRetrySave: () => void;
  onSelectTab: (tab: TabId) => void;
  onCycleSound: () => void;
  onOpenScenes: () => void;
  onToggleMini: () => void;
  onOpenCommand: () => void;
  onOpenSettings: () => void;
}

const TABS: Array<{ id: TabId; label: string }> = [
  { id: 'work', label: 'Cycles' },
  { id: 'prepare', label: 'Prepare' },
  { id: 'debrief', label: 'Debrief' },
  { id: 'history', label: 'History' },
];

export function TopBar({
  backdrop,
  activeTab,
  sound,
  isMacElectron,
  saveError,
  onRetrySave,
  onSelectTab,
  onCycleSound,
  onOpenScenes,
  onToggleMini,
  onOpenCommand,
  onOpenSettings,
}: TopBarProps) {
  const isLight = backdrop.isLight;

  const utilBtnClass = isLight
    ? 'hover:bg-black/[0.07] text-[#162821]/80 hover:text-[#162821]'
    : 'hover:bg-white/[0.10] text-[#f4f3ee]/80 hover:text-[#f4f3ee]';

  return (
    <header
      className={`app-drag relative z-20 h-[52px] flex items-center justify-between gap-2 px-3 sm:px-4 shrink-0 backdrop-blur-xl ${
        isMacElectron ? 'pl-[78px] sm:pl-[84px]' : ''
      }`}
      style={{
        backgroundColor: isLight ? 'rgba(250, 248, 243, 0.72)' : 'rgba(10, 24, 32, 0.62)',
        borderBottom: `1px solid ${backdrop.lineColor}`,
        color: backdrop.textColor,
      }}
    >
      {/* Left: Canonical Hermes Brand (hidden under 640px on Mac Electron to give traffic lights & tabs room) */}
      <div
        className={`items-center gap-2.5 min-w-0 shrink-0 app-no-drag ${
          isMacElectron ? 'hidden sm:flex' : 'flex'
        }`}
      >
        <AppLogo isLight={isLight} size={23} accentColor={backdrop.accentColor} />
        <span className="text-[13.5px] font-semibold tracking-[-0.015em] truncate hidden md:inline">
          Focus Cycles
        </span>

        {saveError && (
          <button
            type="button"
            onClick={onRetrySave}
            title={saveError}
            className="ml-1 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-medium bg-[#b91c1c]/85 text-white hover:bg-[#b91c1c] transition-colors"
          >
            <AlertTriangle className="w-3 h-3" aria-hidden="true" />
            <span>Retry save</span>
          </button>
        )}
      </div>

      {/* Center: Clean Segment Tabs */}
      <nav
        aria-label="Workspace sections"
        className="flex items-center gap-0.5 sm:gap-1 min-w-0 app-no-drag"
      >
        {TABS.map((t) => {
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              aria-current={active ? 'page' : undefined}
              onClick={() => onSelectTab(t.id)}
              className="relative px-2 sm:px-3 py-1.5 rounded-[7px] text-[12px] sm:text-[12.5px] font-medium transition-colors whitespace-nowrap"
              style={
                active
                  ? {
                      color: isLight ? backdrop.textColor : '#f4f3ee',
                      backgroundColor: isLight
                        ? 'rgba(22, 40, 33, 0.08)'
                        : 'rgba(244, 243, 238, 0.11)',
                    }
                  : {
                      color: backdrop.mutedColor,
                    }
              }
            >
              <span>{t.label}</span>
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute left-2 right-2 sm:left-2.5 sm:right-2.5 -bottom-[10px] h-[2px] rounded-full"
                  style={{ backgroundColor: backdrop.accentColor }}
                />
              )}
            </button>
          );
        })}
      </nav>

      {/* Right: Quiet Utilities */}
      <div className="flex items-center gap-0.5 sm:gap-1 shrink-0 app-no-drag">
        <button
          type="button"
          onClick={onCycleSound}
          title={`Focus sound: ${getSoundLabel(sound)} (M toggles on/off)`}
          aria-label={`Focus sound: ${getSoundLabel(sound)}`}
          className={`hidden sm:inline-flex h-8 px-2.5 rounded-[7px] text-xs font-medium items-center gap-1.5 transition-colors whitespace-nowrap ${utilBtnClass}`}
        >
          {sound === 'off' ? (
            <VolumeX className="w-3.5 h-3.5 opacity-70" aria-hidden="true" />
          ) : (
            <Volume2
              className="w-3.5 h-3.5"
              style={{ color: backdrop.accentColor }}
              aria-hidden="true"
            />
          )}
          <span className="hidden md:inline">{getSoundLabel(sound)}</span>
        </button>

        <button
          type="button"
          onClick={onOpenScenes}
          title="Change scene or backdrop"
          aria-label="Change scene or backdrop"
          className={`h-8 px-2 sm:px-2.5 rounded-[7px] text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${utilBtnClass}`}
        >
          <ImageIcon className="w-3.5 h-3.5 opacity-80" aria-hidden="true" />
          <span className="hidden lg:inline">Scene</span>
        </button>

        <button
          type="button"
          onClick={onToggleMini}
          title="Floating Mini Bar (⌘M)"
          aria-label="Floating Mini Bar"
          className={`hidden sm:inline-flex h-8 px-2.5 rounded-[7px] text-xs font-medium items-center gap-1.5 transition-colors whitespace-nowrap ${utilBtnClass}`}
        >
          <PictureInPicture2 className="w-3.5 h-3.5 opacity-80" aria-hidden="true" />
          <span className="hidden xl:inline">Mini</span>
        </button>

        <button
          type="button"
          onClick={onOpenCommand}
          title="Command Palette (⌘K)"
          aria-label="Command Palette"
          className={`h-8 w-8 rounded-[7px] inline-flex items-center justify-center transition-colors ${utilBtnClass}`}
        >
          <Command className="w-3.5 h-3.5 opacity-80" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={onOpenSettings}
          title="Settings (⌘,)"
          aria-label="Settings"
          className={`h-8 w-8 rounded-[7px] inline-flex items-center justify-center transition-colors ${utilBtnClass}`}
        >
          <Settings className="w-3.5 h-3.5 opacity-80" aria-hidden="true" />
        </button>
      </div>
    </header>
  );
}
