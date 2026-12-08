export type TabId = 'work' | 'prepare' | 'debrief' | 'history';

export type SessionMode = 'plan' | 'sprint' | 'review' | 'complete';

export type ClarityLevel = 'Concrete' | 'Mostly clear' | 'Subjective';

export type Level3 = 'Low' | 'Medium' | 'High';

export type CycleVerdict = 'yes' | 'half' | 'no' | null;

export type SoundPreset = 'off' | 'rain' | 'ambient' | 'warm' | 'lofi';

export type FocusLayout = 'split' | 'immersive';

export type MiniLayout = 'bar' | 'card';

export type ScrimStrength = 'balanced' | 'deep';

export type BackdropCategory = 'photo' | 'painting' | 'solid' | 'custom';

export interface PrepareData {
  accomplish: string;
  why: string;
  complete: string;
  risks: string;
  clarity: ClarityLevel;
  noteworthy: string;
}

export interface WorkCycle {
  id: string;
  num: number;
  target: string;
  firstStep: string;
  firstStepDone: boolean;
  hazard: string;
  energy: Level3;
  morale: Level3;
  completed: CycleVerdict;
  noteworthy: string;
  distractions: string;
  improve: string;
  completedAt: string | null;
}

export interface ParkedItem {
  id: string;
  text: string;
  resolved: boolean;
  createdAt: string;
}

export interface DebriefData {
  gotDone: string;
  compare: string;
  boggedDown: string;
  wentWell: string;
  takeaways: string;
}

export interface TimerState {
  running: boolean;
  endAt: number | null;
  remainingMs: number;
  overtimeChimed: boolean;
}

export interface WorkSession {
  id: string;
  startedAt: string; // ISO
  startTime: string; // HH:MM (24h)
  cycleMins: number;
  breakMins: number;
  totalCycles: number;
  prepare: PrepareData;
  cycles: WorkCycle[];
  selectedIdx: number;
  mode: SessionMode;
  justRest: boolean;
  timer: TimerState;
  parked: ParkedItem[];
  debrief: DebriefData;
}

export interface CustomBackdrop {
  id: string;
  name: string;
  imageUrl: string;
  createdAt: string;
}

export interface AppearancePrefs {
  backdropId: string;
  scrim: ScrimStrength;
  focusLayout: FocusLayout;
  miniLayout: MiniLayout;
  miniOnMinimize: boolean;
  alwaysOnTop: boolean;
  reducedMotion: boolean;
  chime: boolean;
  sound: SoundPreset;
  lastSound: Exclude<SoundPreset, 'off'>;
  soundVolume: number; // 0..100
}

export interface FocusCyclesDB {
  version: number;
  hasOnboarded: boolean;
  tab: TabId;
  appearance: AppearancePrefs;
  customBackdrops: CustomBackdrop[];
  session: WorkSession;
  history: WorkSession[];
}

export interface EnergyInsight {
  level: Level3;
  logged: number;
  hitRate: number;
}

export interface HistoryAnalytics {
  totalHours: number;
  totalMinutes: number;
  totalCyclesLogged: number;
  hitRate: number;
  streakDays: number;
  peakStartHourLabel: string;
  last7Days: Array<{ dateKey: string; label: string; minutes: number; cycles: number }>;
  recurringBlockers: Array<{ label: string; count: number }>;
  energyInsights: EnergyInsight[];
}

export interface FocusCyclesBridge {
  isElectron: boolean;
  platform: string;
  loadStore: () => Promise<unknown>;
  saveStore: (store: FocusCyclesDB) => Promise<{ ok: boolean; error?: string }>;
  getDataPath: () => Promise<string>;
  updateTrayTitle: (title: string) => Promise<void>;
  notify: (title: string, body: string) => Promise<{ ok: boolean }>;
  setWindowMode: (mode: 'normal' | 'mini', miniLayout?: MiniLayout) => Promise<void>;
  setAlwaysOnTop: (enabled: boolean) => Promise<boolean>;
  getAlwaysOnTop: () => Promise<boolean>;
  saveTextFile: (
    defaultFilename: string,
    content: string
  ) => Promise<{ ok: boolean; canceled?: boolean; path?: string; error?: string }>;
  openMainWindow: (command?: string) => Promise<void>;
  showMiniHud: (miniLayout?: MiniLayout) => Promise<void>;
  hideMiniHud: (restoreMain?: boolean) => Promise<void>;
  sendHudAction: (action: string, payload?: unknown) => Promise<void>;
  setMiniOnMinimize: (enabled: boolean) => Promise<void>;
  hidePopover: () => Promise<void>;
  onStoreUpdated: (listener: (store: FocusCyclesDB) => void) => () => void;
  onMenuCommand: (listener: (command: string) => void) => () => void;
  onHudAction: (listener: (action: string, payload?: unknown) => void) => () => void;
}

declare global {
  interface Window {
    focusCyclesBridge?: FocusCyclesBridge;
  }
}
