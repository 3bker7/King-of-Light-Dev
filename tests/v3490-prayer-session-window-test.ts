// V3.490 — Instinct live defect: Asr/Maghrib selected 10, log
// attendance 0, no memory/mood change. Root cause: session window
// was 5 game-minutes = 12.5 real seconds, while one land cell is
// 10 world units at ~2 units/s walk speed (5s/cell) plus the
// 1 game-minute prayer itself — anyone 2+ cells away could never
// complete before the deadline logged 0 and cancelled the walk.
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { PRAYER_SESSION_MAX_MINUTES, PRAYER_DURATION_MINUTES } from '../src/game/prayer';
import { mosquePrayerSatisfactionExistenceView } from '../src/game/mosqueView';
import { computeCitizenMood } from '../src/game/decisions';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { GameState } from '../src/game/types';

let pass = 0; let fail = 0;
const ok = (c: boolean, n: string, d = '') => {
  if (c) { pass++; console.log('ok -', n); }
  else { fail++; console.log('FAIL -', n, d); }
};
ok(/^V3\.\d+$/.test(GAME_VERSION), 'version stamp', GAME_VERSION);
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;

// Walk budget: 2 real seconds per game-minute... clock is 2.5 real
// seconds per game minute; a cell takes ~5 real seconds = 2 game
// minutes. Window must cover several cells + prayer duration.
ok(PRAYER_SESSION_MAX_MINUTES >= 6 * 2 + PRAYER_DURATION_MINUTES,
  'session window covers walk + prayer', String(PRAYER_SESSION_MAX_MINUTES));

const T = Date.now();
let sim = createFreshGameState(T, 11, createSeededRng(11), undefined, undefined, true);
for (let i = 0; i < 3600; i++) sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
console.log('simulation population', sim.citizens.length, 'satisfaction', sim.satisfaction);
ok(sim.citizens.length > 0, 'one-minute simulation ran');

const fresh = createFreshGameState(1_700_000_000_000, 1_700_000_000_000, undefined, true, undefined, true);
const mosque = fresh.cubes.find((c) => c.themeId === 'mosque')!;

// Crossing Dhuhr: deadline is trigger + full window.
let crossing: GameState = {
  ...fresh,
  clock: { secondsOfDay: 719 * 60, totalGameSeconds: (719 - 480) * 60 },
  lastPrayerTriggerKey: null,
};
for (let i = 0; i < 4 && !crossing.prayerBanner; i += 1) {
  crossing = gameReducer(crossing, { type: 'TICK' });
}
ok(crossing.activePrayer !== null, 'session started');
if (crossing.activePrayer) {
  ok(crossing.activePrayer.deadlineAbsMinute
    - crossing.activePrayer.triggerAbsMinute === PRAYER_SESSION_MAX_MINUTES,
  'deadline = trigger + window',
  `${crossing.activePrayer.triggerAbsMinute}->${crossing.activePrayer.deadlineAbsMinute}`);
  // Completing writes memory and lifts mood by piety weight.
  const attendee = crossing.activePrayer.attendees[0];
  const before = crossing.citizens.find((c) => c.id === attendee.citizenId)!;
  const moodBefore = computeCitizenMood(before, crossing.totalMonths);
  const done = gameReducer(crossing, {
    type: 'PRAYER_CITIZEN_COMPLETED',
    sessionId: crossing.activePrayer.id,
    citizenId: attendee.citizenId,
  });
  const after = done.citizens.find((c) => c.id === attendee.citizenId)!;
  ok(after.memories.some((m) => m.kind === 'prayer_attended'),
    'completion writes prayer memory');
  ok(computeCitizenMood(after, done.totalMonths) > moodBefore,
    'completion lifts mood',
    `${moodBefore} -> ${computeCitizenMood(after, done.totalMonths)} piety=${after.traits.piety}`);
}

// Mosque explanation lines under 12 words.
const view = mosquePrayerSatisfactionExistenceView(fresh, mosque.id, 0);
for (const line of view.linesAr.flatMap((l) => l.split('\n'))) {
  ok(words(line) < 12, 'mosque line under 12', `${words(line)}: ${line}`);
}

console.log(`${pass}/${pass + fail}`);
if (fail > 0) process.exit(1);
