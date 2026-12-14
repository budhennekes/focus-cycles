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
import { IconSwap, SlidingTabsTrack, TextSwap } from './Transitions';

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

const PRIMARY_TABS: Array<{ id: 'today' | 'history'; label: string }> = [
  { id: 'today', label: 'Today' },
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
  const primarySection: 'today' | 'history' = activeTab === 'history' ? 'history' : 'today';

  const utilBtnClass = isLight
    ? 'hover:bg-black/[0.08] text-[#162821]/85 hover:text-[#162821]'
    : 'hover:bg-white/[0.12] text-[#f4f3ee]/85 hover:text-[#f4f3ee]';

  return (
    <header
      className={`app-drag relative z-20 h-[56px] flex items-center justify-between gap-2 px-4 sm:px-6 shrink-0 ${
        isMacElectron ? 'pl-[80px] sm:pl-[88px]' : ''
      }`}
      style={{
        background: isLight
          ? 'linear-gradient(180deg, rgba(250, 248, 243, 0.58) 0%, rgba(250, 248, 243, 0) 100%)'
          : 'linear-gradient(180deg, rgba(8, 18, 26, 0.46) 0%, rgba(8, 18, 26, 0) 100%)',
        color: backdrop.textColor,
      }}
    >
      {/* Left: Clickable Brand Home Anchor */}
      <div
        className={`items-center gap-2.5 min-w-0 shrink-0 app-no-drag ${
          isMacElectron ? 'hidden sm:flex' : 'flex'
        }`}
      >
        <button
          type="button"
          onClick={() => onSelectTab('work')}
          title="Go to Today home base"
          className="inline-flex items-center gap-2.5 rounded-lg py-1 pr-2 -ml-1 transition-opacity hover:opacity-90 focus:outline-none"
        >
          <AppLogo isLight={isLight} size={23} accentColor={backdrop.accentColor} />
          <span
            className="text-[13.5px] font-semibold tracking-[-0.015em] truncate hidden md:inline"
            style={{ textShadow: isLight ? 'none' : '0 1px 10px rgba(0,0,0,0.35)' }}
          >
            Focus Cycles
          </span>
        </button>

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

      {/* Center: Clean 2-Destination Home Base Switcher (Today | History) */}
      <nav aria-label="Primary navigation" className="min-w-0 app-no-drag">
        <SlidingTabsTrack
          activeKey={primarySection}
          className="gap-1 p-1 rounded-full backdrop-blur-xl"
          style={{
            backgroundColor: isLight
              ? 'rgba(250, 248, 243, 0.68)'
              : 'rgba(11, 24, 33, 0.52)',
            border: `1px solid ${
              isLight ? 'rgba(22, 40, 33, 0.12)' : 'rgba(244, 243, 238, 0.16)'
            }`,
          }}
          pillClassName="rounded-full"
          pillStyle={{
            backgroundColor: isLight
              ? 'rgba(22, 40, 33, 0.11)'
              : 'rgba(244, 243, 238, 0.16)',
          }}
        >
          {PRIMARY_TABS.map((t) => {
            const active = primarySection === t.id;
            return (
              <button
                key={t.id}
                type="button"
                data-tab-active={active ? 'true' : 'false'}
                aria-current={active ? 'page' : undefined}
                onClick={() => onSelectTab(t.id === 'history' ? 'history' : 'work')}
                className="relative z-10 px-4 py-1 rounded-full text-[12.5px] font-medium transition-colors whitespace-nowrap"
                style={{
                  color: active
                    ? isLight
                      ? backdrop.textColor
                      : '#f4f3ee'
                    : backdrop.mutedColor,
                }}
              >
                <span>{t.label}</span>
              </button>
            );
          })}
        </SlidingTabsTrack>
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
          <IconSwap
            showB={sound !== 'off'}
            iconA={<VolumeX className="w-3.5 h-3.5 opacity-70" />}
            iconB={<Volume2 className="w-3.5 h-3.5" style={{ color: backdrop.accentColor }} />}
          />
          <TextSwap text={getSoundLabel(sound)} className="hidden md:inline" />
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
