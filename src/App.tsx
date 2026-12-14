import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getAllBackdrops, getBackdropById } from './constants/backdrops';
import type {
  AppearancePrefs,
  DebriefData,
  FocusCyclesDB,
  PrepareData,
  SoundPreset,
  TabId,
  WorkCycle,
  WorkSession,
} from './types/cycles';
import {
  buildHistoryCsv,
  buildUltraworkingMarkdown,
  getLearnedHazards,
  getSessionEndTimeLabel,
  loadLocalDB,
  makeSession,
  normalizeDB,
  saveLocalDB,
  sessionHasMeaningfulData,
  syncSessionCycleCount,
  toLocalDateKey,
} from './utils/cyclesEngine';
import {
  formatTrayStatus,
  formatWindowTitle,
  startBackgroundTicker,
} from './utils/backgroundTimer';
import { focusAudio, getSoundLabel } from './utils/focusAudio';
import { BackdropCanvas } from './components/BackdropCanvas';
import { WelcomeOnboarding, type OnboardingAnswers } from './components/WelcomeOnboarding';
import { TopBar } from './components/TopBar';
import { WorkTab } from './components/WorkTab';
import { PrepareTab } from './components/PrepareTab';
import { DebriefTab } from './components/DebriefTab';
import { HistoryTab } from './components/HistoryTab';
import { StudioRail } from './components/StudioRail';
import { FocusStage } from './components/FocusStage';
import { BackgroundModal } from './components/BackgroundModal';
import { SoundPopover } from './components/SoundPopover';
import { CommandPalette, type CommandItem } from './components/CommandPalette';
import { ParkDistractionModal } from './components/ParkDistractionModal';
import { SettingsModal } from './components/SettingsModal';
import { MiniView } from './components/MiniView';
import { MenuBarPopover } from './components/MenuBarPopover';
import { SlidingTabsTrack } from './components/Transitions';

function isTypingTarget(el: EventTarget | null): boolean {
  if (!(el instanceof HTMLElement)) return false;
  const tag = el.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable;
}

export default function App() {
  const [db, setDb] = useState<FocusCyclesDB>(() => loadLocalDB());
  const [hydrated, setHydrated] = useState(() => !window.focusCyclesBridge);
  const [dataPath, setDataPath] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const [nowMs, setNowMs] = useState(() => Date.now());
  const [webMiniMode, setWebMiniMode] = useState(false);
  const [previewBackdropId, setPreviewBackdropId] = useState<string | null>(null);
  const [scenesOpen, setScenesOpen] = useState(false);
  const [soundOpen, setSoundOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [parkOpen, setParkOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [ghosted, setGhosted] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const lastToastRef = useRef<string>('');
  if (toast) lastToastRef.current = toast;
  const [deletedHistoryBackup, setDeletedHistoryBackup] = useState<WorkSession[] | null>(null);

  const targetInputRef = useRef<HTMLTextAreaElement | null>(null);
  const saveTimerRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const ghostTimerRef = useRef<number | null>(null);
  const skipNextPersistRef = useRef(false);
  const lastTrayTitleRef = useRef<string | null>(null);

  const searchParams =
    typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
  const isPopoverMode = searchParams?.get('popover') === '1';
  const isMiniHudWindow = searchParams?.get('mini') === '1';
  const isSecondaryWindow = isPopoverMode || isMiniHudWindow;

  const isMacElectron = Boolean(
    window.focusCyclesBridge?.isElectron && window.focusCyclesBridge.platform === 'darwin'
  );

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2200);
  }, []);

  // Hydrate from Electron atomic disk store
  useEffect(() => {
    const bridge = window.focusCyclesBridge;
    if (!bridge) return;

    let cancelled = false;
    Promise.all([
      bridge.loadStore().catch(() => null),
      bridge.getDataPath().catch(() => null),
    ]).then(([diskData, path]) => {
      if (cancelled) return;
      if (path) setDataPath(path);
      const next = diskData ? normalizeDB(diskData) : loadLocalDB();
      setDb(next);
      setHydrated(true);
      if (!isSecondaryWindow) {
        void bridge.setAlwaysOnTop(next.appearance.alwaysOnTop).catch(() => {});
        void bridge.setMiniOnMinimize(next.appearance.miniOnMinimize).catch(() => {});
      }
    });

    return () => {
      cancelled = true;
    };
  }, [isSecondaryWindow]);

  // Sync live updates across main window, menu bar popover, and floating Mini Bar HUD
  useEffect(() => {
    const bridge = window.focusCyclesBridge;
    if (!bridge?.onStoreUpdated) return;
    return bridge.onStoreUpdated((incoming) => {
      skipNextPersistRef.current = true;
      setDb(normalizeDB(incoming));
    });
  }, []);

  // Persist to localStorage immediately + atomic Electron write with truthful error reporting
  const persistToDisk = useCallback((payload: FocusCyclesDB) => {
    const localRes = saveLocalDB(payload);
    if (!localRes.ok) {
      setSaveError(localRes.error || 'Local storage failed');
    }
    const bridge = window.focusCyclesBridge;
    if (!bridge) {
      if (localRes.ok) setSaveError(null);
      return;
    }
    bridge
      .saveStore(payload)
      .then((res) => {
        if (res.ok) setSaveError(null);
        else setSaveError(res.error || 'Could not save to disk');
      })
      .catch(() => {
        // Fallback already saved to localStorage
      });
  }, []);

  useEffect(() => {
    if (!hydrated || isSecondaryWindow) return;
    if (skipNextPersistRef.current) {
      skipNextPersistRef.current = false;
      saveLocalDB(db);
      return;
    }
    saveLocalDB(db);
    if (!window.focusCyclesBridge) return;
    if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    saveTimerRef.current = window.setTimeout(() => {
      persistToDisk(db);
    }, 120);
    return () => {
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    };
  }, [db, hydrated, isSecondaryWindow, persistToDisk]);

  // Sync reduced motion, volume, and soundscape (main window owns audio playback)
  useEffect(() => {
    document.documentElement.classList.toggle('reduced-motion', db.appearance.reducedMotion);
  }, [db.appearance.reducedMotion]);

  useEffect(() => {
    if (isSecondaryWindow) return;
    focusAudio.setVolume(db.appearance.soundVolume);
  }, [db.appearance.soundVolume, isSecondaryWindow]);

  useEffect(() => {
    if (isSecondaryWindow) return;
    focusAudio.setPreset(db.appearance.sound);
  }, [db.appearance.sound, isSecondaryWindow]);

  useEffect(() => {
    return () => {
      if (!isSecondaryWindow) focusAudio.dispose();
    };
  }, [isSecondaryWindow]);

  const session = db.session;
  const activeCycle = session.cycles[session.selectedIdx] ?? session.cycles[0];

  // Background-resilient Web Worker ticker
  useEffect(() => {
    if (!session.timer.running) return;
    setNowMs(Date.now());
    const ticker = startBackgroundTicker((ts) => {
      setNowMs(ts);
    }, 250);
    return () => ticker.stop();
  }, [session.timer.running]);

  const signedRemainingMs = useMemo(() => {
    if (session.timer.running && session.timer.endAt !== null) {
      return session.timer.endAt - nowMs;
    }
    return session.timer.remainingMs;
  }, [session.timer.running, session.timer.endAt, session.timer.remainingMs, nowMs]);

  // Update macOS window title + native Menu Bar tray clock
  useEffect(() => {
    if (isSecondaryWindow) return;
    const statusParams = {
      running: session.timer.running,
      mode: session.mode,
      signedRemainingMs,
      cycleNum: activeCycle.num,
      totalCycles: session.cycles.length,
    };
    document.title = formatWindowTitle(statusParams);
    const trayText = formatTrayStatus(statusParams);
    if (trayText !== lastTrayTitleRef.current) {
      lastTrayTitleRef.current = trayText;
      void window.focusCyclesBridge?.updateTrayTitle(trayText).catch(() => {});
    }
  }, [
    isSecondaryWindow,
    session.timer.running,
    session.mode,
    signedRemainingMs,
    activeCycle.num,
    session.cycles.length,
  ]);

  // Fire completion chime & macOS notification once when crossing 00:00,
  // plus one gentle overtime reminder chime at +01:00 if still working.
  const overtimeRemindedRef = useRef(false);

  useEffect(() => {
    if (signedRemainingMs > 0 || session.mode !== 'sprint') {
      overtimeRemindedRef.current = false;
    }
  }, [signedRemainingMs, session.mode]);

  useEffect(() => {
    if (isSecondaryWindow) return;
    if (!session.timer.running || session.timer.endAt === null) return;
    if (signedRemainingMs <= 0 && !session.timer.overtimeChimed) {
      const isBreak = session.mode === 'review';
      focusAudio.chime(db.appearance.chime, isBreak ? 'break' : 'sprint');
      void window.focusCyclesBridge
        ?.notify(
          isBreak ? 'Break finished' : `Time's up · Cycle ${activeCycle.num} complete`,
          isBreak
            ? 'Ready for the next cycle.'
            : activeCycle.target
            ? `Review: ${activeCycle.target}`
            : 'Take a break and review.'
        )
        .catch(() => {});
      setDb((prev) => ({
        ...prev,
        session: {
          ...prev.session,
          timer: {
            ...prev.session.timer,
            overtimeChimed: true,
            ...(prev.session.mode === 'review'
              ? { running: false, endAt: null, remainingMs: 0 }
              : {}),
          },
        },
      }));
    } else if (
      session.mode === 'sprint' &&
      session.timer.overtimeChimed &&
      signedRemainingMs <= -60_000 &&
      !overtimeRemindedRef.current
    ) {
      overtimeRemindedRef.current = true;
      focusAudio.chime(db.appearance.chime, 'reminder');
    }
  }, [
    isSecondaryWindow,
    session.timer.running,
    session.timer.endAt,
    session.timer.overtimeChimed,
    session.mode,
    signedRemainingMs,
    db.appearance.chime,
    activeCycle.num,
    activeCycle.target,
  ]);

  // Auto-ghost controls during Immersive sprints after 3.5s of stillness
  const resetGhostTimer = useCallback(() => {
    setGhosted(false);
    if (ghostTimerRef.current) window.clearTimeout(ghostTimerRef.current);
    if (
      session.mode === 'sprint' &&
      session.timer.running &&
      db.appearance.focusLayout === 'immersive'
    ) {
      ghostTimerRef.current = window.setTimeout(() => setGhosted(true), 3500);
    }
  }, [session.mode, session.timer.running, db.appearance.focusLayout]);

  useEffect(() => {
    resetGhostTimer();
    return () => {
      if (ghostTimerRef.current) window.clearTimeout(ghostTimerRef.current);
    };
  }, [resetGhostTimer]);

  const updateSession = useCallback((updater: (s: WorkSession) => WorkSession) => {
    setDb((prev) => ({
      ...prev,
      session: updater(prev.session),
    }));
  }, []);

  const updateAppearance = useCallback((patch: Partial<AppearancePrefs>) => {
    setDb((prev) => {
      const next = { ...prev.appearance, ...patch };
      if (patch.miniOnMinimize !== undefined) {
        void window.focusCyclesBridge?.setMiniOnMinimize(patch.miniOnMinimize).catch(() => {});
      }
      return { ...prev, appearance: next };
    });
  }, []);

  const handleSelectSound = useCallback(
    (preset: SoundPreset) => {
      updateAppearance(
        preset === 'off' ? { sound: 'off' } : { sound: preset, lastSound: preset }
      );
    },
    [updateAppearance]
  );

  const handleToggleSoundOnOff = useCallback(() => {
    const next: SoundPreset =
      db.appearance.sound === 'off' ? db.appearance.lastSound || 'rain' : 'off';
    updateAppearance({ sound: next });
    showToast(next === 'off' ? 'Sound off' : getSoundLabel(next));
  }, [db.appearance.sound, db.appearance.lastSound, updateAppearance, showToast]);

  const handleUpdateSchedule = useCallback(
    (patch: {
      startTime?: string;
      cycleMins?: number;
      breakMins?: number;
      totalCycles?: number;
    }) => {
      updateSession((s) => {
        let next = { ...s };
        if (patch.startTime !== undefined) next.startTime = patch.startTime;
        if (patch.cycleMins !== undefined) {
          next.cycleMins = patch.cycleMins;
          if (!next.timer.running && next.mode === 'plan') {
            next.timer = { ...next.timer, remainingMs: patch.cycleMins * 60_000 };
          }
        }
        if (patch.breakMins !== undefined) next.breakMins = patch.breakMins;
        if (patch.totalCycles !== undefined) {
          next = syncSessionCycleCount(next, patch.totalCycles);
        }
        return next;
      });
    },
    [updateSession]
  );

  const handleUpdatePrepare = useCallback(
    (patch: Partial<PrepareData>) => {
      updateSession((s) => ({
        ...s,
        prepare: { ...s.prepare, ...patch },
      }));
    },
    [updateSession]
  );

  const handleUpdateCycle = useCallback(
    (patch: Partial<WorkCycle>) => {
      updateSession((s) => {
        const idx = s.selectedIdx;
        const nextCycles = s.cycles.map((c, i) => {
          if (i !== idx) return c;
          const updated: WorkCycle = { ...c, ...patch };
          if (patch.completed !== undefined) {
            updated.completedAt = patch.completed ? new Date().toISOString() : null;
          }
          return updated;
        });
        return { ...s, cycles: nextCycles };
      });
    },
    [updateSession]
  );

  const handleUpdateDebrief = useCallback(
    (patch: Partial<DebriefData>) => {
      updateSession((s) => ({
        ...s,
        debrief: { ...s.debrief, ...patch },
      }));
    },
    [updateSession]
  );

  const handleStartSprint = useCallback(() => {
    focusAudio.tick();
    const now = Date.now();
    setNowMs(now);
    updateSession((s) => {
      const durMs =
        s.mode === 'sprint' && s.timer.remainingMs > 0
          ? s.timer.remainingMs
          : s.cycleMins * 60_000;
      return {
        ...s,
        mode: 'sprint',
        justRest: false,
        timer: {
          running: true,
          endAt: now + durMs,
          remainingMs: durMs,
          overtimeChimed: false,
        },
      };
    });
  }, [updateSession]);

  const handleStartBreak = useCallback(() => {
    focusAudio.tick();
    const now = Date.now();
    setNowMs(now);
    updateSession((s) => {
      const durMs = s.breakMins * 60_000;
      return {
        ...s,
        mode: 'review',
        justRest: false,
        timer: {
          running: true,
          endAt: now + durMs,
          remainingMs: durMs,
          overtimeChimed: false,
        },
      };
    });
  }, [updateSession]);

  const handleToggleTimer = useCallback(() => {
    focusAudio.tick();
    const now = Date.now();
    setNowMs(now);

    if (session.mode === 'plan') {
      handleStartSprint();
      return;
    }
    if (session.mode === 'sprint' && signedRemainingMs <= 0) {
      handleStartBreak();
      return;
    }

    updateSession((s) => {
      if (s.timer.running && s.timer.endAt !== null) {
        const left = s.timer.endAt - now;
        return {
          ...s,
          timer: { ...s.timer, running: false, endAt: null, remainingMs: left },
        };
      }
      const left = s.timer.remainingMs > 0 ? s.timer.remainingMs : s.cycleMins * 60_000;
      return {
        ...s,
        timer: {
          ...s.timer,
          running: true,
          endAt: now + left,
          remainingMs: left,
        },
      };
    });
  }, [session.mode, signedRemainingMs, handleStartSprint, handleStartBreak, updateSession]);

  const handleAddTwoMinutes = useCallback(() => {
    focusAudio.tick();
    const extra = 2 * 60_000;
    const now = Date.now();
    setNowMs(now);
    updateSession((s) => {
      if (s.timer.running && s.timer.endAt !== null) {
        const nextEnd = Math.max(now, s.timer.endAt) + extra;
        return {
          ...s,
          timer: {
            ...s.timer,
            endAt: nextEnd,
            remainingMs: nextEnd - now,
            overtimeChimed: false,
          },
        };
      }
      const nextRem = Math.max(0, s.timer.remainingMs) + extra;
      return {
        ...s,
        timer: { ...s.timer, remainingMs: nextRem, overtimeChimed: false },
      };
    });
    showToast('+2m');
  }, [updateSession, showToast]);

  const parkToastIdxRef = useRef(0);
  const handleParkThought = useCallback(
    (text: string) => {
      const parkToasts = [
        'Parked for the break. Back to it.',
        'Safe until the bell.',
        'Tucked away. Keep going.',
        'Waiting for you at the break.',
      ];
      focusAudio.parkTap();
      updateSession((s) => ({
        ...s,
        parked: [
          ...s.parked,
          {
            id: `p_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
            text,
            resolved: false,
            createdAt: new Date().toISOString(),
          },
        ],
      }));
      const msg = parkToasts[parkToastIdxRef.current % parkToasts.length];
      parkToastIdxRef.current += 1;
      showToast(msg);
    },
    [updateSession, showToast]
  );

  const handleToggleParkedResolved = useCallback(
    (parkedId: string) => {
      focusAudio.tick();
      updateSession((s) => ({
        ...s,
        parked: s.parked.map((p) => (p.id === parkedId ? { ...p, resolved: !p.resolved } : p)),
      }));
    },
    [updateSession]
  );

  const handleAdvanceFromReview = useCallback(() => {
    focusAudio.tick();
    setDb((prev) => {
      const s = prev.session;
      const cur = s.cycles[s.selectedIdx];
      const hasNext = s.selectedIdx + 1 < s.cycles.length;
      if (!hasNext) {
        return {
          ...prev,
          tab: 'debrief',
          session: {
            ...s,
            mode: 'plan',
            justRest: false,
            timer: {
              running: false,
              endAt: null,
              remainingMs: s.cycleMins * 60_000,
              overtimeChimed: false,
            },
          },
        };
      }

      const nextIdx = s.selectedIdx + 1;
      const shouldCarry =
        (cur?.completed === 'half' || cur?.completed === 'no') &&
        Boolean(cur.target.trim()) &&
        !s.cycles[nextIdx].target.trim();

      const nextCycles = s.cycles.map((c, idx) =>
        idx === nextIdx && shouldCarry ? { ...c, target: cur.target } : c
      );

      return {
        ...prev,
        tab: 'work',
        session: {
          ...s,
          cycles: nextCycles,
          selectedIdx: nextIdx,
          mode: 'plan',
          justRest: false,
          timer: {
            running: false,
            endAt: null,
            remainingMs: s.cycleMins * 60_000,
            overtimeChimed: false,
          },
        },
      };
    });
  }, []);

  const handleCompleteSession = useCallback(() => {
    const isSweep =
      session.cycles.length > 0 && session.cycles.every((c) => c.completed === 'yes');
    focusAudio.chime(db.appearance.chime, isSweep ? 'sweep' : 'sprint');
    updateSession((s) => ({
      ...s,
      mode: 'complete',
      justRest: false,
      timer: { ...s.timer, running: false, endAt: null },
    }));
  }, [db.appearance.chime, session.cycles, updateSession]);

  const handleArchiveAndReset = useCallback(
    (goHistory: boolean) => {
      setDb((prev) => {
        const shouldSave = sessionHasMeaningfulData(prev.session);
        const archived: WorkSession = {
          ...prev.session,
          mode: 'complete',
          timer: { ...prev.session.timer, running: false, endAt: null },
        };
        const nextHistory = shouldSave
          ? [archived, ...prev.history.filter((h) => h.id !== archived.id)]
          : prev.history;
        return {
          ...prev,
          tab: goHistory ? 'history' : 'work',
          history: nextHistory,
          session: makeSession(
            prev.session.totalCycles,
            prev.session.cycleMins,
            prev.session.breakMins
          ),
        };
      });
      showToast(goHistory ? 'Saved to History' : 'New session ready');
    },
    [showToast]
  );

  const handleCompleteOnboarding = useCallback(
    (answers: OnboardingAnswers, startImmediately: boolean) => {
      focusAudio.tick();
      const now = Date.now();
      setNowMs(now);
      setDb((prev) => {
        const s = prev.session;
        const sessionGoal = answers.sessionGoal.trim();
        const sessionDone = answers.sessionDone.trim();
        const blockTarget = answers.blockTarget.trim();
        const first = answers.firstStep.trim();
        const haz = answers.hazard.trim();
        const nextCycles = s.cycles.map((c, idx) =>
          idx === 0
            ? {
                ...c,
                target: blockTarget || (s.totalCycles === 1 ? sessionGoal : '') || c.target,
                firstStep: first || c.firstStep,
                hazard: haz || c.hazard,
              }
            : c
        );
        const durMs = s.cycleMins * 60_000;
        return {
          ...prev,
          hasOnboarded: true,
          tab: 'work',
          session: {
            ...s,
            prepare: {
              ...s.prepare,
              accomplish: sessionGoal || s.prepare.accomplish,
              complete: sessionDone || s.prepare.complete,
              risks: haz || s.prepare.risks,
            },
            cycles: nextCycles,
            selectedIdx: 0,
            mode: startImmediately ? 'sprint' : 'plan',
            timer: startImmediately
              ? { running: true, endAt: now + durMs, remainingMs: durMs, overtimeChimed: false }
              : { running: false, endAt: null, remainingMs: durMs, overtimeChimed: false },
          },
        };
      });
    },
    []
  );

  const allBackdrops = useMemo(() => getAllBackdrops(db.customBackdrops), [db.customBackdrops]);

  const handleNextBackdrop = useCallback(() => {
    const idx = allBackdrops.findIndex((b) => b.id === db.appearance.backdropId);
    const next = allBackdrops[(idx + 1) % allBackdrops.length];
    updateAppearance({ backdropId: next.id });
    showToast(next.name);
  }, [allBackdrops, db.appearance.backdropId, updateAppearance, showToast]);

  const handleToggleMini = useCallback(() => {
    if (window.focusCyclesBridge?.showMiniHud) {
      void window.focusCyclesBridge.showMiniHud(db.appearance.miniLayout).catch(() => {});
      return;
    }
    setWebMiniMode((prev) => !prev);
  }, [db.appearance.miniLayout]);

  const handleToggleAlwaysOnTop = useCallback(async () => {
    const next = !db.appearance.alwaysOnTop;
    updateAppearance({ alwaysOnTop: next });
    if (window.focusCyclesBridge) {
      await window.focusCyclesBridge.setAlwaysOnTop(next).catch(() => {});
    }
    showToast(next ? 'Pinned on top' : 'Unpinned');
  }, [db.appearance.alwaysOnTop, updateAppearance, showToast]);

  const handleDownloadMarkdown = useCallback(
    async (targetSession: WorkSession = session) => {
      const md = buildUltraworkingMarkdown(targetSession);
      const filename = `focus-cycles-${toLocalDateKey(targetSession.startedAt)}.md`;
      if (window.focusCyclesBridge?.saveTextFile) {
        const res = await window.focusCyclesBridge.saveTextFile(filename, md);
        if (res.ok) showToast('Saved Markdown');
        else if (!res.canceled) showToast(res.error || 'Export failed');
        return;
      }
      const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast('Exported Markdown');
    },
    [session, showToast]
  );

  const handleCopyMarkdown = useCallback(async () => {
    const md = buildUltraworkingMarkdown(session);
    try {
      await navigator.clipboard.writeText(md);
      showToast('Copied Markdown');
    } catch {
      showToast('Could not copy');
    }
  }, [session, showToast]);

  const handleExportCsv = useCallback(
    async (sessionsToExport: WorkSession[]) => {
      const csv = buildHistoryCsv(sessionsToExport);
      const filename = `focus-cycles-history-${toLocalDateKey(new Date())}.csv`;
      if (window.focusCyclesBridge?.saveTextFile) {
        const res = await window.focusCyclesBridge.saveTextFile(filename, csv);
        if (res.ok) showToast('Saved CSV');
        else if (!res.canceled) showToast(res.error || 'Export failed');
        return;
      }
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast('Exported CSV');
    },
    [showToast]
  );

  const handleDeleteHistorySession = useCallback(
    (sessionId: string) => {
      setDb((prev) => {
        setDeletedHistoryBackup(prev.history);
        return {
          ...prev,
          history: prev.history.filter((h) => h.id !== sessionId),
        };
      });
      showToast('Removed · Undo available');
    },
    [showToast]
  );

  const handleUndoDeleteHistory = useCallback(() => {
    if (!deletedHistoryBackup) return;
    setDb((prev) => ({ ...prev, history: deletedHistoryBackup }));
    setDeletedHistoryBackup(null);
    showToast('Restored');
  }, [deletedHistoryBackup, showToast]);

  // Listen to actions sent from the floating Mini Bar HUD window
  useEffect(() => {
    const bridge = window.focusCyclesBridge;
    if (!bridge?.onHudAction || isSecondaryWindow) return;
    return bridge.onHudAction((action, payload) => {
      if (action === 'toggle-timer') handleToggleTimer();
      else if (action === 'add-two') handleAddTwoMinutes();
      else if (action === 'toggle-sound') handleToggleSoundOnOff();
      else if (action === 'start-break') {
        handleStartBreak();
        void bridge.hideMiniHud(true).catch(() => {});
      } else if (action === 'park-text' && typeof payload === 'string') {
        handleParkThought(payload);
      } else if (action === 'toggle-layout') {
        updateAppearance({
          miniLayout: db.appearance.miniLayout === 'bar' ? 'card' : 'bar',
        });
      }
    });
  }, [
    isSecondaryWindow,
    db.appearance.miniLayout,
    handleToggleTimer,
    handleAddTwoMinutes,
    handleToggleSoundOnOff,
    handleStartBreak,
    handleParkThought,
    updateAppearance,
  ]);

  // Listen to native macOS menu & tray commands
  useEffect(() => {
    const bridge = window.focusCyclesBridge;
    if (!bridge?.onMenuCommand || isSecondaryWindow) return;
    return bridge.onMenuCommand((cmd) => {
      if (cmd === 'command-palette') setCommandOpen((v) => !v);
      else if (cmd === 'open-settings') setSettingsOpen(true);
      else if (cmd === 'open-backgrounds') setScenesOpen(true);
      else if (cmd === 'toggle-mini') handleToggleMini();
      else if (cmd === 'toggle-pin') void handleToggleAlwaysOnTop();
      else if (cmd === 'toggle-timer') handleToggleTimer();
      else if (cmd === 'park-thought') setParkOpen(true);
      else if (cmd === 'export-md') void handleDownloadMarkdown();
      else if (cmd === 'new-session') handleArchiveAndReset(false);
      else if (cmd === 'replay-intro') setDb((prev) => ({ ...prev, hasOnboarded: false }));
      else if (cmd === 'tab-work') {
        setDb((prev) => ({ ...prev, hasOnboarded: true, tab: 'work', session: { ...prev.session, mode: 'plan' } }));
      } else if (cmd === 'tab-prepare') {
        setDb((prev) => ({ ...prev, hasOnboarded: true, tab: 'prepare', session: { ...prev.session, mode: 'plan' } }));
      } else if (cmd === 'tab-debrief') {
        setDb((prev) => ({ ...prev, hasOnboarded: true, tab: 'debrief', session: { ...prev.session, mode: 'plan' } }));
      } else if (cmd === 'tab-history') {
        setDb((prev) => ({ ...prev, hasOnboarded: true, tab: 'history', session: { ...prev.session, mode: 'plan' } }));
      }
    });
  }, [
    isSecondaryWindow,
    handleToggleMini,
    handleToggleAlwaysOnTop,
    handleToggleTimer,
    handleDownloadMarkdown,
    handleArchiveAndReset,
  ]);

  // Global keyboard shortcuts
  useEffect(() => {
    if (isSecondaryWindow) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;
      const typing = isTypingTarget(e.target);

      if (mod && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen((v) => !v);
        return;
      }
      if (mod && e.key === ',') {
        e.preventDefault();
        setSettingsOpen((v) => !v);
        return;
      }
      if (mod && e.key.toLowerCase() === 'm') {
        e.preventDefault();
        handleToggleMini();
        return;
      }
      if (mod && e.key === 'Enter') {
        if (commandOpen || scenesOpen || settingsOpen || parkOpen || soundOpen) return;
        e.preventDefault();
        if (!db.hasOnboarded) return;
        if (session.mode === 'review') {
          handleAdvanceFromReview();
        } else if (session.mode === 'plan') {
          if (db.tab === 'prepare') setDb((prev) => ({ ...prev, tab: 'work' }));
          else if (db.tab === 'work') handleStartSprint();
          else if (db.tab === 'debrief') handleCompleteSession();
        }
        return;
      }

      if (e.key === 'Escape') {
        if (commandOpen) setCommandOpen(false);
        else if (soundOpen) setSoundOpen(false);
        else if (parkOpen) setParkOpen(false);
        else if (scenesOpen) {
          setPreviewBackdropId(null);
          setScenesOpen(false);
        } else if (settingsOpen) setSettingsOpen(false);
        else if (webMiniMode) setWebMiniMode(false);
        return;
      }

      if (
        typing ||
        mod ||
        e.altKey ||
        commandOpen ||
        scenesOpen ||
        settingsOpen ||
        parkOpen ||
        soundOpen
      ) {
        return;
      }

      const lower = e.key.toLowerCase();
      if (lower === 'd' && db.hasOnboarded) {
        e.preventDefault();
        setParkOpen(true);
      } else if (lower === 'b') {
        e.preventDefault();
        handleNextBackdrop();
      } else if (lower === 'm') {
        e.preventDefault();
        handleToggleSoundOnOff();
      } else if (e.key === ' ' && session.mode === 'sprint') {
        e.preventDefault();
        handleToggleTimer();
      } else if (session.mode === 'review' && !session.justRest) {
        if (e.key === '1') handleUpdateCycle({ completed: 'yes' });
        else if (e.key === '2') handleUpdateCycle({ completed: 'half' });
        else if (e.key === '3') handleUpdateCycle({ completed: 'no' });
      } else if (db.hasOnboarded && session.mode === 'plan' && !webMiniMode) {
        if (e.key === '1') setDb((p) => ({ ...p, tab: 'work' }));
        else if (e.key === '2') setDb((p) => ({ ...p, tab: 'prepare' }));
        else if (e.key === '3') setDb((p) => ({ ...p, tab: 'debrief' }));
        else if (e.key === '4') setDb((p) => ({ ...p, tab: 'history' }));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    isSecondaryWindow,
    db.hasOnboarded,
    db.tab,
    session.mode,
    session.justRest,
    commandOpen,
    scenesOpen,
    settingsOpen,
    parkOpen,
    soundOpen,
    webMiniMode,
    handleToggleMini,
    handleAdvanceFromReview,
    handleStartSprint,
    handleCompleteSession,
    handleNextBackdrop,
    handleToggleSoundOnOff,
    handleToggleTimer,
    handleUpdateCycle,
  ]);

  const learnedHazards = useMemo(
    () => getLearnedHazards([session, ...db.history]),
    [session, db.history]
  );

  const backdrop = useMemo(
    () => getBackdropById(previewBackdropId ?? db.appearance.backdropId, db.customBackdrops),
    [previewBackdropId, db.appearance.backdropId, db.customBackdrops]
  );

  const commands: CommandItem[] = useMemo(
    () => [
      {
        id: 'toggle-timer',
        label: session.timer.running ? 'Pause Timer' : 'Start / Resume Cycle',
        shortcut: 'Space',
        run: handleToggleTimer,
      },
      {
        id: 'park',
        label: 'Park a Thought',
        shortcut: 'D',
        run: () => setParkOpen(true),
      },
      {
        id: 'mini',
        label: 'Float Mini Bar',
        shortcut: '⌘M',
        run: handleToggleMini,
      },
      {
        id: 'sound-menu',
        label: `Focus Sound (${getSoundLabel(db.appearance.sound)})`,
        shortcut: 'M',
        run: () => setSoundOpen(true),
      },
      {
        id: 'focus-layout',
        label:
          db.appearance.focusLayout === 'split'
            ? 'Focus Layout: Immersive'
            : 'Focus Layout: Split',
        run: () =>
          updateAppearance({
            focusLayout: db.appearance.focusLayout === 'split' ? 'immersive' : 'split',
          }),
      },
      {
        id: 'preset-sprint',
        label: 'Sprint (1 × 30m)',
        run: () => {
          handleUpdateSchedule({ totalCycles: 1, cycleMins: 30, breakMins: 5 });
          setDb((p) => ({ ...p, hasOnboarded: true, tab: 'work' }));
        },
      },
      {
        id: 'preset-work',
        label: 'Work Block (4 × 30/10)',
        run: () => {
          handleUpdateSchedule({ totalCycles: 4, cycleMins: 30, breakMins: 10 });
          setDb((p) => ({ ...p, hasOnboarded: true, tab: 'work' }));
        },
      },
      {
        id: 'preset-deep',
        label: 'Deep Session (3 × 40/10)',
        run: () => {
          handleUpdateSchedule({ totalCycles: 3, cycleMins: 40, breakMins: 10 });
          setDb((p) => ({ ...p, hasOnboarded: true, tab: 'work' }));
        },
      },
      {
        id: 'tab-work',
        label: 'Go to Cycles',
        shortcut: '1',
        run: () =>
          setDb((p) => ({
            ...p,
            hasOnboarded: true,
            tab: 'work',
            session: { ...p.session, mode: 'plan' },
          })),
      },
      {
        id: 'tab-prepare',
        label: 'Go to Prepare',
        shortcut: '2',
        run: () =>
          setDb((p) => ({
            ...p,
            hasOnboarded: true,
            tab: 'prepare',
            session: { ...p.session, mode: 'plan' },
          })),
      },
      {
        id: 'tab-debrief',
        label: 'Go to Debrief',
        shortcut: '3',
        run: () =>
          setDb((p) => ({
            ...p,
            hasOnboarded: true,
            tab: 'debrief',
            session: { ...p.session, mode: 'plan' },
          })),
      },
      {
        id: 'tab-history',
        label: 'Go to History',
        shortcut: '4',
        run: () =>
          setDb((p) => ({
            ...p,
            hasOnboarded: true,
            tab: 'history',
            session: { ...p.session, mode: 'plan' },
          })),
      },
      {
        id: 'scenes',
        label: 'Change Scene…',
        run: () => setScenesOpen(true),
      },
      {
        id: 'next-scene',
        label: 'Next Scene',
        shortcut: 'B',
        run: handleNextBackdrop,
      },
      {
        id: 'export-md',
        label: 'Export Session Markdown',
        run: () => {
          void handleDownloadMarkdown();
        },
      },
      {
        id: 'settings',
        label: 'Settings',
        shortcut: '⌘,',
        run: () => setSettingsOpen(true),
      },
      {
        id: 'replay',
        label: 'Show Introduction',
        run: () => setDb((p) => ({ ...p, hasOnboarded: false })),
      },
    ],
    [
      session.timer.running,
      db.appearance.focusLayout,
      db.appearance.sound,
      handleToggleTimer,
      handleToggleMini,
      updateAppearance,
      handleUpdateSchedule,
      handleNextBackdrop,
      handleDownloadMarkdown,
    ]
  );

  // Secondary Window 1: Native macOS Menu Bar Popover (?popover=1)
  if (isPopoverMode) {
    return (
      <MenuBarPopover
        session={session}
        signedRemainingMs={signedRemainingMs}
        onToggleTimer={() => {
          void window.focusCyclesBridge?.openMainWindow('toggle-timer');
        }}
        onOpenPark={() => {
          void window.focusCyclesBridge?.openMainWindow('park-thought');
        }}
        onOpenMini={() => {
          void window.focusCyclesBridge?.openMainWindow('toggle-mini');
        }}
        onOpenFull={() => {
          void window.focusCyclesBridge?.openMainWindow();
        }}
      />
    );
  }

  // Secondary Window 2: Native Floating Always-On-Top Mini Bar HUD (?mini=1)
  if (isMiniHudWindow) {
    return (
      <MiniView
        session={session}
        backdrop={backdrop}
        miniLayout={db.appearance.miniLayout}
        sound={db.appearance.sound}
        signedRemainingMs={signedRemainingMs}
        onToggleTimer={() => void window.focusCyclesBridge?.sendHudAction('toggle-timer')}
        onAddTwoMinutes={() => void window.focusCyclesBridge?.sendHudAction('add-two')}
        onParkInline={(text) => void window.focusCyclesBridge?.sendHudAction('park-text', text)}
        onToggleSound={() => void window.focusCyclesBridge?.sendHudAction('toggle-sound')}
        onStartBreak={() => void window.focusCyclesBridge?.sendHudAction('start-break')}
        onToggleMiniLayout={() => void window.focusCyclesBridge?.sendHudAction('toggle-layout')}
        onExpandStudio={() => void window.focusCyclesBridge?.sendHudAction('expand')}
      />
    );
  }

  return (
    <div
      className="relative h-full w-full overflow-hidden flex flex-col"
      style={{ color: backdrop.textColor }}
    >
      {/* Living Full-Bleed Hermes Atmosphere */}
      <BackdropCanvas
        backdrop={backdrop}
        scrim={db.appearance.scrim}
        drift={!db.appearance.reducedMotion && (session.mode !== 'plan' || !db.hasOnboarded)}
      />

      {/* Web preview fallback Mini Bar */}
      {webMiniMode ? (
        <div className="relative z-20 flex-1 flex items-center justify-center p-6">
          <div className="w-full max-w-[590px] h-[68px]">
            <MiniView
              session={session}
              backdrop={backdrop}
              miniLayout={db.appearance.miniLayout}
              sound={db.appearance.sound}
              signedRemainingMs={signedRemainingMs}
              onToggleTimer={handleToggleTimer}
              onAddTwoMinutes={handleAddTwoMinutes}
              onParkInline={handleParkThought}
              onToggleSound={handleToggleSoundOnOff}
              onStartBreak={handleStartBreak}
              onToggleMiniLayout={() =>
                updateAppearance({
                  miniLayout: db.appearance.miniLayout === 'bar' ? 'card' : 'bar',
                })
              }
              onExpandStudio={() => setWebMiniMode(false)}
            />
          </div>
        </div>
      ) : !db.hasOnboarded ? (
        /* Mode 1: Fast Interactive 2-Step Onboarding */
        <WelcomeOnboarding
          session={session}
          backdrop={backdrop}
          sound={db.appearance.sound}
          isMacElectron={isMacElectron}
          onSelectCadence={(preset) => handleUpdateSchedule(preset)}
          onNextBackdrop={handleNextBackdrop}
          onSelectSound={handleSelectSound}
          onComplete={handleCompleteOnboarding}
          onSkip={() => setDb((prev) => ({ ...prev, hasOnboarded: true }))}
        />
      ) : session.mode !== 'plan' ? (
        /* Mode 2: Active Focus Stage (Split / Immersive), Review Card, Breathing Rest, Complete */
        <FocusStage
          session={session}
          backdrop={backdrop}
          sound={db.appearance.sound}
          focusLayout={db.appearance.focusLayout}
          signedRemainingMs={signedRemainingMs}
          ghosted={ghosted}
          isMacElectron={isMacElectron}
          onUserActivity={resetGhostTimer}
          onReturnToStudio={() => {
            updateSession((s) => ({ ...s, mode: 'plan', justRest: false }));
          }}
          onToggleFocusLayout={() =>
            updateAppearance({
              focusLayout: db.appearance.focusLayout === 'split' ? 'immersive' : 'split',
            })
          }
          onToggleMini={handleToggleMini}
          onCycleSound={() => setSoundOpen((v) => !v)}
          onOpenScenes={() => setScenesOpen(true)}
          onToggleFirstStepDone={() =>
            handleUpdateCycle({ firstStepDone: !activeCycle.firstStepDone })
          }
          onToggleTimer={handleToggleTimer}
          onAddTwoMinutes={handleAddTwoMinutes}
          onOpenPark={() => setParkOpen(true)}
          onStartBreak={handleStartBreak}
          onSetJustRest={(rest) => updateSession((s) => ({ ...s, justRest: rest }))}
          onUpdateCycle={handleUpdateCycle}
          onToggleParkedResolved={handleToggleParkedResolved}
          onAdvanceFromReview={handleAdvanceFromReview}
          onGoToDebrief={() =>
            setDb((prev) => ({
              ...prev,
              tab: 'debrief',
              session: {
                ...prev.session,
                mode: 'plan',
                justRest: false,
                timer: {
                  running: false,
                  endAt: null,
                  remainingMs: prev.session.cycleMins * 60_000,
                  overtimeChimed: false,
                },
              },
            }))
          }
          onArchiveAndReset={handleArchiveAndReset}
        />
      ) : (
        /* Mode 3: Hermes Split Studio Workspace */
        <div className="relative z-10 flex flex-col h-full w-full overflow-hidden">
          <TopBar
            backdrop={backdrop}
            activeTab={db.tab}
            sound={db.appearance.sound}
            isMacElectron={isMacElectron}
            saveError={saveError}
            onRetrySave={() => persistToDisk(db)}
            onSelectTab={(tab: TabId) => setDb((prev) => ({ ...prev, tab }))}
            onCycleSound={() => setSoundOpen((v) => !v)}
            onOpenScenes={() => setScenesOpen(true)}
            onToggleMini={handleToggleMini}
            onOpenCommand={() => setCommandOpen(true)}
            onOpenSettings={() => setSettingsOpen(true)}
          />

          <div className="flex-1 flex min-h-0 overflow-hidden px-4 sm:px-6 lg:px-10 pt-2 pb-5 sm:pb-7 gap-6 xl:gap-12 max-w-[1260px] w-full mx-auto">
            {db.tab === 'history' ? (
              /* Centered Floating Glass Archive over Full-Bleed Photograph */
              <main
                className="flex-1 min-w-0 max-w-[820px] mx-auto overflow-y-auto rounded-[22px] backdrop-blur-xl shadow-[0_24px_72px_rgba(0,0,0,0.34)]"
                style={{
                  backgroundColor: backdrop.isLight
                    ? 'rgba(250, 248, 243, 0.76)'
                    : 'rgba(11, 24, 33, 0.60)',
                  border: `1px solid ${
                    backdrop.isLight
                      ? 'rgba(22, 40, 33, 0.10)'
                      : 'rgba(244, 243, 238, 0.15)'
                  }`,
                }}
              >
                <HistoryTab
                  currentSession={session}
                  history={db.history}
                  backdrop={backdrop}
                  canUndoDelete={Boolean(deletedHistoryBackup)}
                  onExportCsv={(sessions) => void handleExportCsv(sessions)}
                  onDownloadMarkdown={(s) => void handleDownloadMarkdown(s)}
                  onDeleteHistorySession={handleDeleteHistorySession}
                  onUndoDeleteHistory={handleUndoDeleteHistory}
                />
              </main>
            ) : (
              <>
                {/* Left: Floating Translucent Glass Card for Today's Session */}
                <main
                  className="flex-1 min-w-0 max-w-[660px] flex flex-col rounded-[22px] backdrop-blur-xl shadow-[0_24px_72px_rgba(0,0,0,0.34)] overflow-hidden"
                  style={{
                    backgroundColor: backdrop.isLight
                      ? 'rgba(250, 248, 243, 0.74)'
                      : 'rgba(11, 24, 33, 0.58)',
                    border: `1px solid ${
                      backdrop.isLight
                        ? 'rgba(22, 40, 33, 0.10)'
                        : 'rgba(244, 243, 238, 0.15)'
                    }`,
                  }}
                >
                  {/* Nested Session Stepper (Clear 2nd-level hierarchy inside Today) */}
                  <div
                    className="px-5 sm:px-7 py-3 flex items-center justify-between gap-3 shrink-0"
                    style={{
                      borderBottom: `1px solid ${backdrop.lineColor}`,
                    }}
                  >
                    <SlidingTabsTrack
                      activeKey={db.tab}
                      ariaLabel="Session phases"
                      className="gap-1 p-0.5 rounded-[10px]"
                      pillClassName="rounded-[8px]"
                      pillStyle={{
                        backgroundColor: backdrop.isLight
                          ? 'rgba(22, 40, 33, 0.10)'
                          : 'rgba(244, 243, 238, 0.13)',
                      }}
                    >
                      {(session.totalCycles > 1 || db.tab === 'prepare'
                        ? [
                            { id: 'prepare' as TabId, label: '1. Plan' },
                            {
                              id: 'work' as TabId,
                              label:
                                session.totalCycles === 1
                                  ? '2. Sprint'
                                  : `2. Blocks (${session.selectedIdx + 1}/${session.cycles.length})`,
                            },
                            { id: 'debrief' as TabId, label: '3. Debrief' },
                          ]
                        : [
                            { id: 'work' as TabId, label: '1. Sprint' },
                            { id: 'debrief' as TabId, label: '2. Debrief' },
                          ]
                      ).map((phase) => {
                        const active = db.tab === phase.id;
                        return (
                          <button
                            key={phase.id}
                            type="button"
                            data-tab-active={active ? 'true' : 'false'}
                            onClick={() => setDb((prev) => ({ ...prev, tab: phase.id }))}
                            className="relative z-10 px-3 py-1 rounded-[8px] text-[12px] font-medium transition-colors whitespace-nowrap"
                            style={{
                              color: active
                                ? backdrop.isLight
                                  ? backdrop.textColor
                                  : '#f4f3ee'
                                : backdrop.mutedColor,
                            }}
                          >
                            {phase.label}
                          </button>
                        );
                      })}
                    </SlidingTabsTrack>

                    <span
                      className="hidden sm:inline font-mono-num text-[11px] whitespace-nowrap"
                      style={{ color: backdrop.mutedColor }}
                    >
                      Ends {getSessionEndTimeLabel(session)}
                    </span>
                  </div>

                  {/* Scrollable Active Phase Content */}
                  <div className="flex-1 min-h-0 overflow-y-auto">
                    {db.tab === 'work' && (
                      <WorkTab
                        session={session}
                        backdrop={backdrop}
                        learnedHazards={learnedHazards}
                        targetInputRef={targetInputRef}
                        onSelectCycle={(idx) =>
                          updateSession((s) => ({ ...s, selectedIdx: idx }))
                        }
                        onUpdateCycle={handleUpdateCycle}
                        onUpdateSchedule={handleUpdateSchedule}
                        onToggleParkedResolved={handleToggleParkedResolved}
                        onStartSprint={handleStartSprint}
                        onOpenSessionPlan={() => setDb((prev) => ({ ...prev, tab: 'prepare' }))}
                      />
                    )}

                    {db.tab === 'prepare' && (
                      <PrepareTab
                        session={session}
                        backdrop={backdrop}
                        onUpdateSchedule={handleUpdateSchedule}
                        onUpdatePrepare={handleUpdatePrepare}
                        onProceedToWork={() => setDb((prev) => ({ ...prev, tab: 'work' }))}
                        onResetSession={() => handleArchiveAndReset(false)}
                      />
                    )}

                    {db.tab === 'debrief' && (
                      <DebriefTab
                        session={session}
                        backdrop={backdrop}
                        onUpdateDebrief={handleUpdateDebrief}
                        onDownloadMarkdown={() => void handleDownloadMarkdown(session)}
                        onCopyMarkdown={() => void handleCopyMarkdown()}
                        onCompleteSession={handleCompleteSession}
                      />
                    )}
                  </div>
                </main>

                {/* Right: Open-Air Living Photograph Stage */}
                <StudioRail
                  session={session}
                  backdrop={backdrop}
                  signedRemainingMs={signedRemainingMs}
                  onStartSprint={handleStartSprint}
                  onNextBackdrop={handleNextBackdrop}
                  onOpenScenes={() => setScenesOpen(true)}
                />
              </>
            )}
          </div>
        </div>
      )}

      {/* Sound Popover (anchored under top-right Sound button) */}
      <SoundPopover
        open={soundOpen}
        sound={db.appearance.sound}
        volume={db.appearance.soundVolume}
        chime={db.appearance.chime}
        backdrop={backdrop}
        onSelectSound={handleSelectSound}
        onChangeVolume={(vol) => updateAppearance({ soundVolume: vol })}
        onToggleChime={() => updateAppearance({ chime: !db.appearance.chime })}
        onTestChime={() => focusAudio.chime(true)}
        onClose={() => setSoundOpen(false)}
      />

      {/* Overlays & Modals */}
      <BackgroundModal
        open={scenesOpen}
        currentBackdropId={db.appearance.backdropId}
        scrim={db.appearance.scrim}
        customBackdrops={db.customBackdrops}
        activeBackdrop={backdrop}
        onSelectBackdrop={(id) => updateAppearance({ backdropId: id })}
        onPreviewBackdrop={setPreviewBackdropId}
        onChangeScrim={(scrim) => updateAppearance({ scrim })}
        onAddCustomPhoto={(name, imageUrl) => {
          const id = `custom_${Date.now()}`;
          setDb((prev) => ({
            ...prev,
            customBackdrops: [
              ...prev.customBackdrops,
              { id, name, imageUrl, createdAt: new Date().toISOString() },
            ],
            appearance: { ...prev.appearance, backdropId: id },
          }));
          showToast(`Added "${name}"`);
        }}
        onRemoveCustomPhoto={(id) => {
          setDb((prev) => ({
            ...prev,
            customBackdrops: prev.customBackdrops.filter((c) => c.id !== id),
            appearance:
              prev.appearance.backdropId === id
                ? { ...prev.appearance, backdropId: 'coast-dusk' }
                : prev.appearance,
          }));
        }}
        onClose={() => setScenesOpen(false)}
      />

      <CommandPalette
        open={commandOpen}
        commands={commands}
        backdrop={backdrop}
        onClose={() => setCommandOpen(false)}
      />

      <ParkDistractionModal
        open={parkOpen}
        backdrop={backdrop}
        onPark={handleParkThought}
        onClose={() => setParkOpen(false)}
      />

      <SettingsModal
        open={settingsOpen}
        appearance={db.appearance}
        backdrop={backdrop}
        dataPath={dataPath}
        onUpdateAppearance={updateAppearance}
        onToggleAlwaysOnTop={() => void handleToggleAlwaysOnTop()}
        onReplayOnboarding={() => setDb((prev) => ({ ...prev, hasOnboarded: false }))}
        onClose={() => setSettingsOpen(false)}
      />

      {/* Quiet Toast (22-toast open / close with cross-blur asymmetry) */}
      <div
        role="status"
        aria-live="polite"
        className={`t-toast ${toast ? 'is-open' : ''} fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-3.5 py-2 rounded-full text-xs font-medium backdrop-blur-xl shadow-lg`}
        style={{
          backgroundColor: backdrop.panelBgElevated,
          border: `1px solid ${backdrop.lineColor}`,
          color: backdrop.textColor,
        }}
      >
        {toast ?? lastToastRef.current}
      </div>
    </div>
  );
}
