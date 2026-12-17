// V3.599: absence settlement lived the world (wages/production/
// daily) but prayerLog got no lines at all for prayers during the
// absence (Instinct: closed 44min, 196 dhuhr/asr/maghrib/isha +
// 197 fajr missing; live catch-up recorded attendance/zero).
// Absence must settle prayers like the live tick: select attendees
// at the prayer minute, apply completion (memory/mood/buff), log.
import { createFreshGameState } from '../src/game/gameState';
import { serializeGameState, simulateOfflineProgress } from '../src/game/save';
import { GAME_VERSION } from '../src/game/updateGuard';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => {
  if (!c) { fails++; console.log('FAIL', n, d); }
};
ok('version >=V3.599', parseFloat(GAME_VERSION.slice(1)) >= 3.599, GAME_VERSION);

const savedAt = 1_700_000_000_000;
{
  const s = createFreshGameState(42);
  const persisted = serializeGameState(s, savedAt);
  // 54 real minutes away = 21.6 game hours from 08:00 day 1:
  // crosses dhuhr/asr/maghrib/isha day 1 and fajr day 2.
  const { restored } = simulateOfflineProgress(
    persisted, savedAt + 54 * 60 * 1000
  );
  const log = restored.prayerLog ?? [];
  const keys = log.map((e) => `${e.day}:${e.key}`);
  ok('absence logs dhuhr day1', keys.includes('1:dhuhr'), keys.join(','));
  ok('absence logs asr day1', keys.includes('1:asr'), keys.join(','));
  ok('absence logs maghrib day1', keys.includes('1:maghrib'), keys.join(','));
  ok('absence logs isha day1', keys.includes('1:isha'), keys.join(','));
  ok('absence logs fajr day2', keys.includes('2:fajr'), keys.join(','));
  ok('absence attendance real (>0 somewhere)',
    log.some((e) => e.attendance > 0), JSON.stringify(log));
  const memories = (restored.citizens ?? []).reduce(
    (n, c) => n + (c.memories ?? []).filter(
      (m) => m.kind === 'prayer_attended'
    ).length, 0
  );
  ok('absence prayer completion memories applied', memories > 0,
    String(memories));
  ok('last prayer trigger advanced',
    restored.lastPrayerTriggerKey === '2:fajr',
    String(restored.lastPrayerTriggerKey));
}
{
  // Control: no mosque -> live law logs nothing.
  const s = createFreshGameState(42);
  const noMosque = {
    ...s,
    cubes: s.cubes.map((c) =>
      c.themeId === 'mosque' ? { ...c, themeId: null } : c
    ),
  };
  const persisted = serializeGameState(noMosque as never, savedAt);
  const { restored } = simulateOfflineProgress(
    persisted, savedAt + 54 * 60 * 1000
  );
  ok('no mosque absence logs nothing (control)',
    (restored.prayerLog ?? []).length === 0,
    JSON.stringify(restored.prayerLog));
}

console.log(fails ? `${fails} FAIL` : 'v3599 ok');
process.exit(fails ? 1 : 0);
