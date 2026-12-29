// Noor Al-Shaab — V5 Prompt 1 (living clock) verification
// Run: bun tests/clock-test.ts
import { createFreshGameState, gameReducer, hydrateGameState } from '../src/game/gameState';
import { serializeGameState, simulateOfflineProgress } from '../src/game/save';
import { runLaborMatching } from '../src/game/laborOffice';
import {
  CLOCK_CONSTANTS, createInitialClock, advanceClock, sanitizeClockOnHydrate,
  minuteOfDayOf, formatClock, isNightMinute, sunProgressOf,
} from '../src/game/clock';
import { computeStreetLampPlacements, MAX_STREET_LAMP_POINT_LIGHTS } from '../src/world3d/streetLamps';

let pass = 0;
let fail = 0;
function check(name: string, cond: boolean, detail = '') {
  if (cond) { pass++; console.log(`PASS  ${name}`); }
  else { fail++; console.log(`FAIL  ${name} ${detail}`); }
}
const cubeAt = (s: any, row: number, col: number) => s.cubes.find((c: any) => c.row === row && c.col === col);

// 1. Locked constants — as amended by A1 (day = 1 real hour)
check('real seconds per game day = 3600', CLOCK_CONSTANTS.REAL_SECONDS_PER_GAME_DAY === 3_600);
check('game seconds per tick = 24', CLOCK_CONSTANTS.GAME_SECONDS_PER_TICK === 24);
check('fresh clock starts at 08:00', createInitialClock().secondsOfDay === 8 * 3600);
check('offline cap = 90 game days', CLOCK_CONSTANTS.MAX_OFFLINE_GAME_DAYS === 90);
check('sunrise 06:00 / sunset 18:00', CLOCK_CONSTANTS.SUNRISE_MINUTE === 360 && CLOCK_CONSTANTS.SUNSET_MINUTE === 1080);

// 2. advanceClock math
{
  const c0 = createInitialClock();
  const one = advanceClock(c0, 1);
  check('1 real second = +24 game seconds', one.clock.secondsOfDay === c0.secondsOfDay + 24 && one.daysWrapped === 0);
  const day = advanceClock(c0, 3_600);
  check('3,600 real seconds = exactly 1 day, same time of day', day.daysWrapped === 1 && day.clock.secondsOfDay === c0.secondsOfDay);
  check('totalGameSeconds accumulates exactly', day.clock.totalGameSeconds === 86_400);
  const hour = advanceClock(c0, 150);
  check('150 real seconds = 1 game hour', hour.clock.secondsOfDay === c0.secondsOfDay + 3_600 && hour.daysWrapped === 0);
  const forged = advanceClock({ secondsOfDay: 999_999, totalGameSeconds: -5 } as any, 1);
  check('forged clock values are clamped, never negative', forged.clock.secondsOfDay >= 0 && forged.clock.secondsOfDay < 86_400 && forged.clock.totalGameSeconds >= 0);
}

// 3. TICK wiring + exactly-one rollover at midnight
{
  let s: any = createFreshGameState(1_000_000);
  for (let i = 0; i < 100; i++) s = gameReducer(s, { type: 'TICK' });
  check('100 TICKs advance the clock by 2400 game seconds', s.clock.totalGameSeconds === 2_400 && s.clock.secondsOfDay === 28_800 + 2_400);
  const dayBefore = s.day;
  // Time-of-day derives from totalGameSeconds (one-clock invariant):
  // 23:59:50 is total 57_590 from the 08:00 start.
  s = { ...s, clock: { secondsOfDay: 86_390, totalGameSeconds: 57_590 } };
  for (let i = 0; i < 10; i++) s = gameReducer(s, { type: 'TICK' });
  check('crossing midnight fires exactly one day rollover', s.day === dayBefore + 1 && s.clock.secondsOfDay === 230, `day ${dayBefore} -> ${s.day}, sod=${s.clock.secondsOfDay}`);
}

// 4. Village still joins after 2 loyal days — at the NEW rate (test-staleness check)
{
  let s: any = createFreshGameState(1_000_000);
  s = { ...s, reputation: 90 };
  const crossMidnight = (st: any) => {
    let x = { ...st, clock: { secondsOfDay: 86_399, totalGameSeconds: 57_599 + st.day * 86_400 } };
    return gameReducer(x, { type: 'TICK' });
  };
  s = crossMidnight(s);
  s = crossMidnight(s);
  const v = cubeAt(s, 8, 9);
  check('village (8,9) joins free after 2 day-rollovers at rep 90', v.owner === 'player' && !v.isVillage, `owner=${v.owner}`);
  check('joined village got its 2 houses', v.themeId === 'house' && v.secondThemeId === 'house');
}

// 5. Offline at the new rate
{
  let s: any = createFreshGameState(1_000_000);
  // Genesis fixture repair (world-placement fix round 2, 2026-12-06):
  // (9,10) is the genesis Diamond & Designs Store's own cube now — the
  // sea and the well take the first two lawful owned plots by scan.
  // Farm-spacing gate-fix (2026-12-07): first-empty 119 is a
  // pair-trap sea plot and a seam-breaking well plot. Lawful
  // genesis plots: sea@117 (leaves the farm achievable), well@143.
  // Genesis board is full: 117 is the farm, 143 the one empty owned
  // plot and sea placement there is pair-trapped. Fixture sea stands
  // on 143 directly; the genesis well already stands at (11,10).
  s.cubes[143].themeId = 'sea';
  s.cubes[143].builtAt = 1;
  // Tier 2-C: the sea is crewed now — seat fishermen via the game's own
  // labor matching (as the monthly processor does) before going offline.
  s = { ...s, citizens: runLaborMatching(s.citizens, s.cubes, s.population, s.totalMonths).citizens };
  const savedAt = Date.now();
  const persisted = serializeGameState(s, savedAt);
  const h1 = simulateOfflineProgress(persisted, savedAt + 1 * 3600 * 1000);
  check('1 real hour away = exactly 1 game day', h1.awayReport?.daysElapsed === 1, `got ${h1.awayReport?.daysElapsed}`);
  check('offline day still produces fish', (h1.awayReport?.resourcesProduced.fish ?? 0) > 0, `fish=${h1.awayReport?.resourcesProduced.fish}`);
  const h8 = simulateOfflineProgress(persisted, savedAt + 8 * 3600 * 1000);
  check('8 real hours away = 8 game days', h8.awayReport?.daysElapsed === 8, `got ${h8.awayReport?.daysElapsed}`);
  const h20 = simulateOfflineProgress(persisted, savedAt + 20 * 3600 * 1000);
  check('20 real hours away = 20 game days', h20.awayReport?.daysElapsed === 20, `got ${h20.awayReport?.daysElapsed}`);
  const hHuge = simulateOfflineProgress(persisted, savedAt + 100 * 24 * 3600 * 1000);
  check('a 100-day absence is capped at exactly 90 game days', hHuge.awayReport?.daysElapsed === 90, `got ${hHuge.awayReport?.daysElapsed}`);
}

// 6. Hydrate sanitization + roundtrip at night
{
  const sane = sanitizeClockOnHydrate({ secondsOfDay: 999_999, totalGameSeconds: -50 });
  check('hydrate clamps forged secondsOfDay into range', sane.secondsOfDay >= 0 && sane.secondsOfDay < 86_400);
  check('hydrate never yields negative totalGameSeconds', sane.totalGameSeconds >= 0);
  let s: any = createFreshGameState(1_000_000);
  s = { ...s, clock: { secondsOfDay: 21 * 3600 + 40 * 60, totalGameSeconds: 49_200 } };
  const h = hydrateGameState(serializeGameState(s, 5_000));
  check('save/load roundtrip preserves 21:40', h.clock.secondsOfDay === 21 * 3600 + 40 * 60);
}

// 7. Display helpers
check('formatClock(0) = 12:00 صباحًا', formatClock(0) === '12:00 صباحًا');
check('formatClock(875) = 2:35 مساءً', formatClock(875) === '2:35 مساءً');
check('noon is not night, 01:00 is night', !isNightMinute(720) && isNightMinute(60));
check('sunProgress: 0 at 06:00, 0.5 at 12:00, 1 at 18:00', sunProgressOf(360) === 0 && sunProgressOf(720) === 0.5 && sunProgressOf(1080) === 1);
check('minuteOfDayOf reads the state clock', minuteOfDayOf(createFreshGameState(1_000_000) as any) === 480);

// 8. Street lamps: the every-six-lands rule + light budget
{
  const s: any = createFreshGameState(1_000_000);
  const lamps = computeStreetLampPlacements(s.cubes);
  check('fresh kingdom gets exactly 1 lamp (every six owned lands)', lamps.length === 1, `got ${lamps.length}`);
  check('lamps sit on player land, never rocky or sea', lamps.every((l) => {
    const c = s.cubes.find((x: any) => x.id === l.cubeId);
    return c && c.owner === 'player' && !c.isRocky && c.themeId !== 'sea';
  }));
  check('PointLight budget constant is 8', MAX_STREET_LAMP_POINT_LIGHTS === 8);
}

console.log(`\n==== CLOCK RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
