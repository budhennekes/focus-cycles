import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildHistoryCsv,
  buildUltraworkingMarkdown,
  computeHistoryAnalytics,
  formatDurationMins,
  formatSignedMMSS,
  getCreditedSessionMinutes,
  getCycleStartTimeLabel,
  getLearnedHazards,
  getSessionEndTimeLabel,
  makeSession,
  normalizeDB,
  syncSessionCycleCount,
} from './cyclesEngine.ts';
import { formatTrayStatus } from './backgroundTimer.ts';

test('formats positive countdown with ceil and negative overtime with +MM:SS', () => {
  assert.equal(formatSignedMMSS(1000), '00:01');
  assert.equal(formatSignedMMSS(100), '00:01');
  assert.equal(formatSignedMMSS(0), '00:00');
  assert.equal(formatSignedMMSS(-12_400), '+00:12');
  assert.equal(formatSignedMMSS(25 * 60_000), '25:00');
});

test('calculates honest cycle schedule times and end time', () => {
  const s = makeSession(4, 30, 10, new Date('2026-12-08T12:00:00'));
  s.startTime = '12:00';
  assert.equal(getCycleStartTimeLabel(s, 0), '12:00 PM');
  assert.equal(getCycleStartTimeLabel(s, 1), '12:40 PM');
  assert.equal(getCycleStartTimeLabel(s, 3), '2:00 PM');
  // 4*30 + 3*10 = 150m -> 2:30 PM
  assert.equal(getSessionEndTimeLabel(s), '2:30 PM');
  assert.equal(formatDurationMins(150), '2h 30m');
});

test('credits only completed/partial cycles, never skipped or missed ones', () => {
  const s = makeSession(4, 30, 10);
  s.cycles[0].completed = 'yes';
  s.cycles[1].completed = 'half';
  s.cycles[2].completed = 'no';
  s.cycles[3].completed = null;
  // 30 + 15 + 0 + 0 = 45m
  assert.equal(getCreditedSessionMinutes(s), 45);
});

test('computes accurate analytics including hit rate, streak, blockers, and energy breakdown', () => {
  const now = new Date('2026-12-08T14:00:00');
  const s1 = makeSession(2, 30, 10, new Date('2026-12-08T09:00:00'));
  s1.startTime = '09:00';
  s1.cycles[0].target = 'Draft spec';
  s1.cycles[0].hazard = 'Slack';
  s1.cycles[0].energy = 'High';
  s1.cycles[0].completed = 'yes';
  s1.cycles[0].completedAt = new Date('2026-12-08T09:30:00').toISOString();

  s1.cycles[1].target = 'Polish copy';
  s1.cycles[1].hazard = 'Slack';
  s1.cycles[1].energy = 'Low';
  s1.cycles[1].completed = 'half';
  s1.cycles[1].completedAt = new Date('2026-12-08T10:10:00').toISOString();

  const analytics = computeHistoryAnalytics([s1], now);
  assert.equal(analytics.totalCyclesLogged, 2);
  assert.equal(analytics.totalMinutes, 45);
  assert.equal(analytics.hitRate, 75);
  assert.equal(analytics.streakDays, 1);
  assert.equal(analytics.peakStartHourLabel, '9 AM');
  assert.equal(analytics.recurringBlockers[0].label, 'Slack');
  assert.equal(analytics.recurringBlockers[0].count, 2);

  const highEnergy = analytics.energyInsights.find((e) => e.level === 'High');
  const lowEnergy = analytics.energyInsights.find((e) => e.level === 'Low');
  assert.equal(highEnergy?.hitRate, 100);
  assert.equal(lowEnergy?.hitRate, 50);

  const learned = getLearnedHazards([s1]);
  assert.equal(learned[0], 'Slack');
});

test('syncSessionCycleCount preserves existing cycle entries and clamps index', () => {
  const s = makeSession(4, 30, 10);
  s.cycles[0].target = 'Keep me';
  s.selectedIdx = 3;
  const shrunk = syncSessionCycleCount(s, 2);
  assert.equal(shrunk.cycles.length, 2);
  assert.equal(shrunk.cycles[0].target, 'Keep me');
  assert.equal(shrunk.selectedIdx, 1);
});

test('normalizes corrupt/partial storage payloads safely without crashing', () => {
  const db = normalizeDB({
    hasOnboarded: true,
    tab: 'invalid',
    appearance: { backdropId: 'horizon', focusLayout: 'immersive' },
    session: { totalCycles: 99, cycleMins: -5, mode: 'broken' },
  });
  assert.equal(db.hasOnboarded, true);
  assert.equal(db.tab, 'work');
  assert.equal(db.appearance.backdropId, 'horizon');
  assert.equal(db.appearance.focusLayout, 'immersive');
  assert.equal(db.session.totalCycles, 6);
  assert.equal(db.session.cycleMins, 5);
  assert.equal(db.session.mode, 'plan');
});

test('exports safe CSV (formula guarded) and Markdown', () => {
  const s = makeSession(1, 30, 5, new Date('2026-12-08T10:00:00'));
  s.prepare.accomplish = '=HYPERLINK("bad")';
  s.cycles[0].target = 'Ship release note';
  s.cycles[0].completed = 'yes';
  const csv = buildHistoryCsv([s]);
  assert.ok(csv.includes("'=HYPERLINK"));
  assert.ok(csv.includes('Ship release note'));

  const md = buildUltraworkingMarkdown(s);
  assert.ok(md.includes('## 1. Prepare'));
  assert.ok(md.includes('Ship release note'));
  assert.ok(md.includes('Credited focus: 30 min'));
});

test('formats menu bar tray status cleanly across modes', () => {
  assert.equal(
    formatTrayStatus({
      running: true,
      mode: 'sprint',
      signedRemainingMs: 24 * 60_000 + 38_000,
      cycleNum: 1,
      totalCycles: 4,
    }),
    '24:38 C1/4'
  );
  assert.equal(
    formatTrayStatus({
      running: false,
      mode: 'plan',
      signedRemainingMs: 30 * 60_000,
      cycleNum: 1,
      totalCycles: 4,
    }),
    ''
  );
  assert.equal(
    formatTrayStatus({
      running: true,
      mode: 'sprint',
      signedRemainingMs: -14_000,
      cycleNum: 1,
      totalCycles: 4,
    }),
    'Done +00:14'
  );
  assert.equal(
    formatTrayStatus({
      running: false,
      mode: 'review',
      signedRemainingMs: 0,
      cycleNum: 1,
      totalCycles: 4,
    }),
    'Break done'
  );
  assert.equal(
    formatTrayStatus({
      running: false,
      mode: 'complete',
      signedRemainingMs: 0,
      cycleNum: 4,
      totalCycles: 4,
    }),
    '✓'
  );
});
