import type {
  ClarityLevel,
  CycleVerdict,
  EnergyInsight,
  FocusCyclesDB,
  HistoryAnalytics,
  Level3,
  SoundPreset,
  TabId,
  WorkCycle,
  WorkSession,
} from '../types/cycles';

export const STORAGE_KEY = 'focus-cycles-electron-v2';

export interface CadencePreset {
  id: string;
  title: string;
  shortLabel: string;
  meta: string;
  note: string;
  totalCycles: number;
  cycleMins: number;
  breakMins: number;
}

export const CADENCE_PRESETS: CadencePreset[] = [
  {
    id: 'sprint',
    title: 'Sprint',
    shortLabel: 'Sprint · 30m',
    meta: '1 × 30m',
    note: 'One block',
    totalCycles: 1,
    cycleMins: 30,
    breakMins: 5,
  },
  {
    id: 'work',
    title: 'Work Block',
    shortLabel: 'Work · 4×30/10',
    meta: '4 × 30/10',
    note: '2h 30m',
    totalCycles: 4,
    cycleMins: 30,
    breakMins: 10,
  },
  {
    id: 'deep',
    title: 'Deep Session',
    shortLabel: 'Deep · 3×40/10',
    meta: '3 × 40/10',
    note: '2h 20m',
    totalCycles: 3,
    cycleMins: 40,
    breakMins: 10,
  },
];

export const COMMON_HAZARDS = ['Phone', 'Slack', 'Email', 'Tabs', 'Perfectionism'];

export const PACE_CHIPS = ['2× faster', 'Steadier', 'Normal', 'Slower'];

export function nowTimeStr(date: Date = new Date()): string {
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

export function makeCycle(num: number): WorkCycle {
  return {
    id: `c_${num}_${Math.random().toString(36).slice(2, 7)}`,
    num,
    target: '',
    firstStep: '',
    firstStepDone: false,
    hazard: '',
    energy: 'Medium',
    morale: 'Medium',
    completed: null,
    noteworthy: '',
    distractions: '',
    improve: '',
    completedAt: null,
  };
}

export function makeSession(
  totalCycles = 4,
  cycleMins = 30,
  breakMins = 10,
  now: Date = new Date()
): WorkSession {
  const safeCount = Math.max(1, Math.min(6, Math.round(totalCycles)));
  const safeCycleMins = Math.max(5, Math.min(90, Math.round(cycleMins)));
  const safeBreakMins = Math.max(1, Math.min(30, Math.round(breakMins)));
  return {
    id: `s_${now.getTime()}_${Math.random().toString(36).slice(2, 5)}`,
    startedAt: now.toISOString(),
    startTime: nowTimeStr(now),
    cycleMins: safeCycleMins,
    breakMins: safeBreakMins,
    totalCycles: safeCount,
    prepare: {
      accomplish: '',
      why: '',
      complete: '',
      risks: '',
      clarity: 'Concrete',
      noteworthy: '',
    },
    cycles: Array.from({ length: safeCount }, (_, i) => makeCycle(i + 1)),
    selectedIdx: 0,
    mode: 'plan',
    justRest: false,
    timer: {
      running: false,
      endAt: null,
      remainingMs: safeCycleMins * 60_000,
      overtimeChimed: false,
    },
    parked: [],
    debrief: {
      gotDone: '',
      compare: '',
      boggedDown: '',
      wentWell: '',
      takeaways: '',
    },
  };
}

export function makeDefaultDB(now: Date = new Date()): FocusCyclesDB {
  return {
    version: 2,
    hasOnboarded: false,
    tab: 'work',
    appearance: {
      backdropId: 'coast-dusk',
      scrim: 'balanced',
      focusLayout: 'split',
      miniLayout: 'bar',
      miniOnMinimize: true,
      alwaysOnTop: false,
      reducedMotion: false,
      chime: true,
      sound: 'off',
      lastSound: 'rain',
      soundVolume: 65,
    },
    customBackdrops: [],
    session: makeSession(4, 30, 10, now),
    history: [],
  };
}

function asLevel3(val: unknown): Level3 {
  return val === 'Low' || val === 'High' ? val : 'Medium';
}

function asVerdict(val: unknown): CycleVerdict {
  return val === 'yes' || val === 'half' || val === 'no' ? val : null;
}

function asClarity(val: unknown): ClarityLevel {
  return val === 'Mostly clear' || val === 'Subjective' ? val : 'Concrete';
}

function asSound(val: unknown): SoundPreset {
  if (val === 'rain' || val === 'ambient' || val === 'warm' || val === 'lofi') return val;
  if (val === 'synthwave') return 'ambient';
  return 'off';
}

function asLastSound(val: unknown): Exclude<SoundPreset, 'off'> {
  if (val === 'rain' || val === 'ambient' || val === 'warm' || val === 'lofi') return val;
  return 'rain';
}

function asTab(val: unknown): TabId {
  return val === 'prepare' || val === 'debrief' || val === 'history' ? val : 'work';
}

function normalizeCycle(raw: unknown, index: number): WorkCycle {
  const base = makeCycle(index + 1);
  if (!raw || typeof raw !== 'object') return base;
  const r = raw as Record<string, unknown>;
  return {
    id: typeof r.id === 'string' && r.id ? r.id : base.id,
    num: index + 1,
    target: typeof r.target === 'string' ? r.target : '',
    firstStep: typeof r.firstStep === 'string' ? r.firstStep : '',
    firstStepDone: Boolean(r.firstStepDone),
    hazard: typeof r.hazard === 'string' ? r.hazard : '',
    energy: asLevel3(r.energy),
    morale: asLevel3(r.morale),
    completed: asVerdict(r.completed),
    noteworthy: typeof r.noteworthy === 'string' ? r.noteworthy : '',
    distractions: typeof r.distractions === 'string' ? r.distractions : '',
    improve: typeof r.improve === 'string' ? r.improve : '',
    completedAt: typeof r.completedAt === 'string' ? r.completedAt : null,
  };
}

export function normalizeSession(raw: unknown, now: Date = new Date()): WorkSession {
  const fallback = makeSession(4, 30, 10, now);
  if (!raw || typeof raw !== 'object') return fallback;
  const s = raw as Record<string, unknown>;
  const cycleMins =
    typeof s.cycleMins === 'number' && Number.isFinite(s.cycleMins)
      ? Math.max(5, Math.min(90, Math.round(s.cycleMins)))
      : fallback.cycleMins;
  const breakMins =
    typeof s.breakMins === 'number' && Number.isFinite(s.breakMins)
      ? Math.max(1, Math.min(30, Math.round(s.breakMins)))
      : fallback.breakMins;
  const totalCycles =
    typeof s.totalCycles === 'number' && Number.isFinite(s.totalCycles)
      ? Math.max(1, Math.min(6, Math.round(s.totalCycles)))
      : fallback.totalCycles;

  const rawCycles = Array.isArray(s.cycles) ? s.cycles : [];
  const cycles: WorkCycle[] = [];
  for (let i = 0; i < totalCycles; i += 1) {
    cycles.push(normalizeCycle(rawCycles[i], i));
  }

  const prep = (s.prepare && typeof s.prepare === 'object' ? s.prepare : {}) as Record<string, unknown>;
  const deb = (s.debrief && typeof s.debrief === 'object' ? s.debrief : {}) as Record<string, unknown>;
  const tmr = (s.timer && typeof s.timer === 'object' ? s.timer : {}) as Record<string, unknown>;

  const rawMode = s.mode;
  const mode =
    rawMode === 'sprint' || rawMode === 'review' || rawMode === 'complete' ? rawMode : 'plan';

  const running = Boolean(tmr.running) && typeof tmr.endAt === 'number' && Number.isFinite(tmr.endAt);
  const remainingMs =
    typeof tmr.remainingMs === 'number' && Number.isFinite(tmr.remainingMs)
      ? tmr.remainingMs
      : cycleMins * 60_000;

  const parked = Array.isArray(s.parked)
    ? s.parked
        .filter((p): p is Record<string, unknown> => Boolean(p && typeof p === 'object'))
        .map((p, idx) => ({
          id: typeof p.id === 'string' && p.id ? p.id : `p_${idx}_${Date.now()}`,
          text: typeof p.text === 'string' ? p.text : '',
          resolved: Boolean(p.resolved),
          createdAt: typeof p.createdAt === 'string' ? p.createdAt : now.toISOString(),
        }))
        .filter((p) => p.text.trim().length > 0)
    : [];

  return {
    id: typeof s.id === 'string' && s.id ? s.id : fallback.id,
    startedAt: typeof s.startedAt === 'string' && s.startedAt ? s.startedAt : fallback.startedAt,
    startTime: typeof s.startTime === 'string' && /^\d{2}:\d{2}$/.test(s.startTime) ? s.startTime : fallback.startTime,
    cycleMins,
    breakMins,
    totalCycles,
    prepare: {
      accomplish: typeof prep.accomplish === 'string' ? prep.accomplish : '',
      why: typeof prep.why === 'string' ? prep.why : '',
      complete: typeof prep.complete === 'string' ? prep.complete : '',
      risks: typeof prep.risks === 'string' ? prep.risks : '',
      clarity: asClarity(prep.clarity),
      noteworthy: typeof prep.noteworthy === 'string' ? prep.noteworthy : '',
    },
    cycles,
    selectedIdx:
      typeof s.selectedIdx === 'number' && Number.isFinite(s.selectedIdx)
        ? Math.max(0, Math.min(cycles.length - 1, Math.round(s.selectedIdx)))
        : 0,
    mode,
    justRest: Boolean(s.justRest),
    timer: {
      running,
      endAt: running ? (tmr.endAt as number) : null,
      remainingMs,
      overtimeChimed: Boolean(tmr.overtimeChimed),
    },
    parked,
    debrief: {
      gotDone: typeof deb.gotDone === 'string' ? deb.gotDone : '',
      compare: typeof deb.compare === 'string' ? deb.compare : '',
      boggedDown: typeof deb.boggedDown === 'string' ? deb.boggedDown : '',
      wentWell: typeof deb.wentWell === 'string' ? deb.wentWell : '',
      takeaways: typeof deb.takeaways === 'string' ? deb.takeaways : '',
    },
  };
}

export function normalizeDB(raw: unknown, now: Date = new Date()): FocusCyclesDB {
  const def = makeDefaultDB(now);
  if (!raw || typeof raw !== 'object') return def;
  const r = raw as Record<string, unknown>;
  const app = (r.appearance && typeof r.appearance === 'object' ? r.appearance : {}) as Record<
    string,
    unknown
  >;

  const customBackdrops = Array.isArray(r.customBackdrops)
    ? r.customBackdrops
        .filter((b): b is Record<string, unknown> => Boolean(b && typeof b === 'object'))
        .map((b) => ({
          id: typeof b.id === 'string' ? b.id : '',
          name: typeof b.name === 'string' ? b.name : 'Custom Photo',
          imageUrl: typeof b.imageUrl === 'string' ? b.imageUrl : '',
          createdAt: typeof b.createdAt === 'string' ? b.createdAt : now.toISOString(),
        }))
        .filter((b) => b.id && b.imageUrl)
    : [];

  const history = Array.isArray(r.history)
    ? r.history.map((item) => normalizeSession(item, now))
    : [];

  return {
    version: 2,
    hasOnboarded: Boolean(r.hasOnboarded),
    tab: asTab(r.tab),
    appearance: {
      backdropId: typeof app.backdropId === 'string' && app.backdropId ? app.backdropId : def.appearance.backdropId,
      scrim: app.scrim === 'deep' ? 'deep' : 'balanced',
      focusLayout: app.focusLayout === 'immersive' ? 'immersive' : 'split',
      miniLayout: app.miniLayout === 'card' ? 'card' : 'bar',
      miniOnMinimize: typeof app.miniOnMinimize === 'boolean' ? app.miniOnMinimize : true,
      alwaysOnTop: Boolean(app.alwaysOnTop),
      reducedMotion: Boolean(app.reducedMotion),
      chime: typeof app.chime === 'boolean' ? app.chime : true,
      sound: asSound(app.sound),
      lastSound: asLastSound(app.lastSound),
      soundVolume:
        typeof app.soundVolume === 'number' && Number.isFinite(app.soundVolume)
          ? Math.max(0, Math.min(100, Math.round(app.soundVolume)))
          : 65,
    },
    customBackdrops,
    session: normalizeSession(r.session, now),
    history,
  };
}

export function loadLocalDB(now: Date = new Date()): FocusCyclesDB {
  if (typeof window === 'undefined') return makeDefaultDB(now);
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return makeDefaultDB(now);
    return normalizeDB(JSON.parse(raw), now);
  } catch {
    return makeDefaultDB(now);
  }
}

export function saveLocalDB(db: FocusCyclesDB): { ok: boolean; error?: string } {
  if (typeof window === 'undefined') return { ok: true };
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Local storage full' };
  }
}

export function parseStartMinutes(startTime: string): number {
  const [h, m] = (startTime || '09:00').split(':').map(Number);
  const safeH = Number.isFinite(h) ? h : 9;
  const safeM = Number.isFinite(m) ? m : 0;
  return safeH * 60 + safeM;
}

export function formatTimeOfDay(totalMinutes: number): string {
  const wrapped = ((Math.round(totalMinutes) % 1440) + 1440) % 1440;
  const h24 = Math.floor(wrapped / 60);
  const m = wrapped % 60;
  const h12 = h24 % 12 || 12;
  const meridiem = h24 >= 12 ? 'PM' : 'AM';
  return `${h12}:${String(m).padStart(2, '0')} ${meridiem}`;
}

export function formatDurationMins(totalMins: number): string {
  const mins = Math.max(0, Math.round(totalMins));
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h === 0) return `${m} min`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

export function getTimedSessionMinutes(totalCycles: number, cycleMins: number, breakMins: number): number {
  return totalCycles * cycleMins + Math.max(0, totalCycles - 1) * breakMins;
}

export function getCycleStartTimeLabel(session: WorkSession, index: number): string {
  const base = parseStartMinutes(session.startTime);
  return formatTimeOfDay(base + index * (session.cycleMins + session.breakMins));
}

export function getSessionEndTimeLabel(session: WorkSession): string {
  const base = parseStartMinutes(session.startTime);
  const totalMins = getTimedSessionMinutes(session.totalCycles, session.cycleMins, session.breakMins);
  return formatTimeOfDay(base + totalMins);
}

/**
 * Formats countdown milliseconds. Positive values round up (ceil) so 00:01 stays visible
 * until crossing 0. Negative values render graceful overtime (`+00:12`).
 */
export function formatSignedMMSS(ms: number): string {
  const isOvertime = ms < 0;
  const abs = Math.abs(ms);
  const secs = isOvertime ? Math.floor(abs / 1000) : Math.ceil(abs / 1000);
  const mins = Math.floor(secs / 60);
  const remSecs = secs % 60;
  return `${isOvertime ? '+' : ''}${String(mins).padStart(2, '0')}:${String(remSecs).padStart(2, '0')}`;
}

export function toLocalDateKey(input: Date | string): string {
  const d = typeof input === 'string' ? new Date(input) : input;
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
}

export function syncSessionCycleCount(session: WorkSession, count: number): WorkSession {
  const nextCount = Math.max(1, Math.min(6, Math.round(count)));
  const nextCycles = [...session.cycles];
  while (nextCycles.length < nextCount) {
    nextCycles.push(makeCycle(nextCycles.length + 1));
  }
  const trimmed = nextCycles.slice(0, nextCount);
  return {
    ...session,
    totalCycles: nextCount,
    cycles: trimmed,
    selectedIdx: Math.min(session.selectedIdx, trimmed.length - 1),
  };
}

export function getCreditedSessionMinutes(session: WorkSession): number {
  const mins = session.cycleMins || 30;
  return Math.round(
    session.cycles.reduce((sum, c) => {
      if (c.completed === 'yes') return sum + mins;
      if (c.completed === 'half') return sum + mins * 0.5;
      return sum;
    }, 0)
  );
}

export function getLearnedHazards(sessions: WorkSession[]): string[] {
  const counts = new Map<string, number>();
  for (const s of sessions) {
    for (const c of s.cycles || []) {
      const cleaned = (c.hazard || '').trim();
      if (cleaned) {
        counts.set(cleaned, (counts.get(cleaned) ?? 0) + 1);
      }
    }
  }
  const learned = Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([label]) => label);
  return Array.from(new Set([...learned, ...COMMON_HAZARDS])).slice(0, 6);
}

export function sessionHasMeaningfulData(session: WorkSession): boolean {
  if (session.prepare.accomplish.trim()) return true;
  if (session.debrief.gotDone.trim()) return true;
  return session.cycles.some((c) => Boolean(c.target.trim() || c.completed));
}

export function computeHistoryAnalytics(
  sessions: WorkSession[],
  now: Date = new Date()
): HistoryAnalytics {
  const relevant = sessions.filter(sessionHasMeaningfulData);
  let totalCyclesLogged = 0;
  let weightedHits = 0;
  let focusedMinutes = 0;
  const activeDateKeys = new Set<string>();
  const hourCounts = new Map<number, number>();
  const blockerCounts = new Map<string, number>();
  const energyTotals: Record<Level3, { logged: number; hits: number }> = {
    High: { logged: 0, hits: 0 },
    Medium: { logged: 0, hits: 0 },
    Low: { logged: 0, hits: 0 },
  };

  for (const s of relevant) {
    const startH = Math.floor(parseStartMinutes(s.startTime) / 60) % 24;
    let sessionHadLoggedCycle = false;

    for (const c of s.cycles || []) {
      const haz = (c.hazard || '').trim();
      if (haz) blockerCounts.set(haz, (blockerCounts.get(haz) ?? 0) + 1);

      if (!c.completed) continue;
      sessionHadLoggedCycle = true;
      totalCyclesLogged += 1;
      energyTotals[c.energy].logged += 1;
      const mins = s.cycleMins || 30;
      if (c.completed === 'yes') {
        weightedHits += 1;
        focusedMinutes += mins;
        energyTotals[c.energy].hits += 1;
      } else if (c.completed === 'half') {
        weightedHits += 0.5;
        focusedMinutes += mins * 0.5;
        energyTotals[c.energy].hits += 0.5;
      }
      const stamp = c.completedAt || s.startedAt;
      activeDateKeys.add(toLocalDateKey(stamp));
    }

    if (sessionHadLoggedCycle) {
      hourCounts.set(startH, (hourCounts.get(startH) ?? 0) + 1);
    }
  }

  // Streak calculation (grace for yesterday if today not logged yet)
  let streakDays = 0;
  const cursor = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (!activeDateKeys.has(toLocalDateKey(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
  }
  while (activeDateKeys.has(toLocalDateKey(cursor))) {
    streakDays += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  // Peak start hour
  let peakHour: number | null = null;
  let peakCount = 0;
  for (const [h, count] of hourCounts.entries()) {
    if (count > peakCount) {
      peakCount = count;
      peakHour = h;
    }
  }
  const peakStartHourLabel =
    peakHour !== null ? formatTimeOfDay(peakHour * 60).replace(':00 ', ' ') : '—';

  // Last 7 days timeline
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const last7Days: HistoryAnalytics['last7Days'] = [];
  for (let offset = 6; offset >= 0; offset -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - offset);
    const key = toLocalDateKey(d);
    let minutes = 0;
    let cycles = 0;
    for (const s of relevant) {
      for (const c of s.cycles || []) {
        if (!c.completed) continue;
        const stamp = c.completedAt || s.startedAt;
        if (toLocalDateKey(stamp) === key) {
          cycles += 1;
          const dur = s.cycleMins || 30;
          if (c.completed === 'yes') minutes += dur;
          else if (c.completed === 'half') minutes += dur * 0.5;
        }
      }
    }
    last7Days.push({
      dateKey: key,
      label: offset === 0 ? 'Today' : dayNames[d.getDay()],
      minutes: Math.round(minutes),
      cycles,
    });
  }

  const recurringBlockers = Array.from(blockerCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([label, count]) => ({ label, count }));

  const energyInsights: EnergyInsight[] = (['High', 'Medium', 'Low'] as Level3[]).map((level) => ({
    level,
    logged: energyTotals[level].logged,
    hitRate:
      energyTotals[level].logged > 0
        ? Math.round((energyTotals[level].hits / energyTotals[level].logged) * 100)
        : 0,
  }));

  return {
    totalHours: Math.round((focusedMinutes / 60) * 10) / 10,
    totalMinutes: Math.round(focusedMinutes),
    totalCyclesLogged,
    hitRate: totalCyclesLogged > 0 ? Math.round((weightedHits / totalCyclesLogged) * 100) : 0,
    streakDays,
    peakStartHourLabel,
    last7Days,
    recurringBlockers,
    energyInsights,
  };
}

export function buildUltraworkingMarkdown(session: WorkSession): string {
  const dateLabel = toLocalDateKey(session.startedAt);
  const creditedMins = getCreditedSessionMinutes(session);
  const lines: string[] = [
    `# Focus Cycles — ${dateLabel}`,
    `Schedule: ${formatTimeOfDay(parseStartMinutes(session.startTime))} – ${getSessionEndTimeLabel(session)} (${session.totalCycles} × ${session.cycleMins}m / ${session.breakMins}m break) · Credited focus: ${formatDurationMins(creditedMins)}`,
    '',
    '## 1. Prepare',
  ];

  const p = session.prepare;
  if (p.accomplish) lines.push(`- **Accomplish:** ${p.accomplish}`);
  if (p.why) lines.push(`- **Why it matters:** ${p.why}`);
  if (p.complete) lines.push(`- **Complete when:** ${p.complete}`);
  if (p.risks) lines.push(`- **Risks / hazards:** ${p.risks}`);
  lines.push(`- **Clarity:** ${p.clarity}`);
  if (p.noteworthy) lines.push(`- **Noteworthy:** ${p.noteworthy}`);

  lines.push('', '## 2. Work Cycles');
  session.cycles.forEach((c, idx) => {
    if (!c.target && !c.completed) return;
    const box = c.completed === 'yes' ? '[x]' : c.completed === 'half' ? '[/]' : '[ ]';
    lines.push(
      `- ${box} **Cycle ${c.num} (${getCycleStartTimeLabel(session, idx)}):** ${
        c.target || 'Untitled cycle'
      } *(Energy: ${c.energy} · Morale: ${c.morale})*`
    );
    if (c.firstStep) lines.push(`  - First move: ${c.firstStep}`);
    if (c.hazard) lines.push(`  - Hazards: ${c.hazard}`);
    if (c.noteworthy) lines.push(`  - What helped / notes: ${c.noteworthy}`);
    if (c.distractions) lines.push(`  - Distractions: ${c.distractions}`);
    if (c.improve) lines.push(`  - Improve next: ${c.improve}`);
  });

  if (session.parked.length > 0) {
    lines.push('', '### Parked Thoughts');
    session.parked.forEach((item) => {
      lines.push(`- [${item.resolved ? 'x' : ' '}] ${item.text}`);
    });
  }

  lines.push('', '## 3. Debrief');
  const d = session.debrief;
  if (d.gotDone) lines.push(`- **What got done:** ${d.gotDone}`);
  if (d.compare) lines.push(`- **Compared to normal:** ${d.compare}`);
  if (d.boggedDown) lines.push(`- **Bogged down:** ${d.boggedDown}`);
  if (d.wentWell) lines.push(`- **Went well:** ${d.wentWell}`);
  if (d.takeaways) lines.push(`- **Takeaways:** ${d.takeaways}`);

  return lines.join('\n') + '\n';
}

function csvEscape(value: string | number): string {
  const raw = String(value ?? '');
  // Guard spreadsheet formula injection on string values
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  if (safe.includes(',') || safe.includes('"') || safe.includes('\n')) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function buildHistoryCsv(sessions: WorkSession[]): string {
  const headers = [
    'Date',
    'Start Time',
    'Session Goal',
    'Cycle #',
    'Cycle Target',
    'First Move',
    'Duration (m)',
    'Outcome',
    'Energy',
    'Morale',
    'Hazard',
    'Distractions',
    'Improve Next',
    'Takeaways',
  ];

  const rows: string[] = [];
  for (const s of sessions) {
    const dateKey = toLocalDateKey(s.startedAt);
    for (const c of s.cycles || []) {
      if (!c.target && !c.completed) continue;
      rows.push(
        [
          dateKey,
          s.startTime,
          s.prepare.accomplish,
          c.num,
          c.target,
          c.firstStep,
          s.cycleMins,
          c.completed === 'yes'
            ? 'Yes'
            : c.completed === 'half'
            ? 'Partial'
            : c.completed === 'no'
            ? 'No'
            : 'Planned',
          c.energy,
          c.morale,
          c.hazard,
          c.distractions,
          c.improve,
          s.debrief.takeaways,
        ]
          .map(csvEscape)
          .join(',')
      );
    }
  }
  return [headers.join(','), ...rows].join('\n') + '\n';
}
