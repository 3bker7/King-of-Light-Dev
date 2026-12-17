// Noor Al-Shaab — B13 player time-speed verification harness
// Run: bun tests/time-speed-test.ts
//
// B13 contract (owner-approved 2026-11-29): pause / 1x / 2x / 4x for the
// LIVE SESSION only. Offline progress stays survival-not-growth under
// the real-time cap; presence / King's-Currency / Diamond gates stay
// anchored to the real-world clock; the speed is session state and is
// never a saved world change.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { advanceClock, CLOCK_CONSTANTS } from '../src/game/clock';
import { serializeGameState } from '../src/game/save';
import {
  DEFAULT_TIME_SPEED,
  TIME_SPEED_OPTIONS,
  gameSecondsPerRealSecond,
  planIntervalTicks,
  sanitizeTimeSpeed,
  type TimeSpeed,
} from '../src/game/timeSpeed';
import type { GameState } from '../src/game/types';

let pass = 0;
let fail = 0;
function check(name: string, cond: boolean, detail = '') {
  if (cond) { pass++; console.log(`PASS  ${name}`); }
  else { fail++; console.log(`FAIL  ${name} ${detail}`); }
}

// The driver, replicated exactly as App.tsx runs it: once per real
// second, dispatch planIntervalTicks(speed) ordinary TICK actions.
function runSessionSeconds(state: GameState, speed: unknown, realSeconds: number): GameState {
  let s = state;
  for (let sec = 0; sec < realSeconds; sec++) {
    const ticks = planIntervalTicks(speed);
    for (let i = 0; i < ticks; i++) s = gameReducer(s, { type: 'TICK' });
  }
  return s;
}

// 1. The declared speed set is exactly pause / 1x / 2x / 4x, default 1x.
check('options are exactly [0,1,2,4]',
  JSON.stringify(TIME_SPEED_OPTIONS) === '[0,1,2,4]');
check('default speed is 1', DEFAULT_TIME_SPEED === 1);

// 2. Sanitizer: the four real speeds pass untouched…
for (const v of [0, 1, 2, 4] as TimeSpeed[]) {
  check(`sanitize(${v}) passes`, sanitizeTimeSpeed(v) === v);
}
// …and every forged / stale / hostile value falls back to 1x — there
// is no input that yields an 11x or 100x world. (V3.448: integer
// rungs 3x and 5x-9x are real PRO speeds, no longer forged.)
for (const forged of [11, 100, -1, 0.5, 2.5, NaN, Infinity, -Infinity, '2', 'fast', null, undefined, {}, []]) {
  check(`sanitize(${String(forged)}) -> 1`, sanitizeTimeSpeed(forged) === 1);
}

// 3. The interval plan IS the speed (pause plans zero ticks).
check('plan(0) = 0 ticks', planIntervalTicks(0) === 0);
check('plan(1) = 1 tick', planIntervalTicks(1) === 1);
check('plan(2) = 2 ticks', planIntervalTicks(2) === 2);
check('plan(4) = 4 ticks', planIntervalTicks(4) === 4);
check('plan(forged 999) = 1 tick', planIntervalTicks(999) === 1);

// 4. UI truth: game-seconds per real second scale exactly by the speed.
check('0x flows 0 game-sec/s', gameSecondsPerRealSecond(0) === 0);
check('1x flows 24 game-sec/s', gameSecondsPerRealSecond(1) === CLOCK_CONSTANTS.GAME_SECONDS_PER_TICK);
check('4x flows 96 game-sec/s', gameSecondsPerRealSecond(4) === 96);

// 5. Pause honestly freezes the world: two real minutes at pause move
// nothing — clock, day and the satisfaction anchor all stand still.
{
  const fresh = createFreshGameState();
  const paused = runSessionSeconds(fresh, 0, 120);
  check('pause: totalGameSeconds frozen at 0', paused.clock.totalGameSeconds === 0);
  check('pause: day unchanged', paused.day === fresh.day);
  check('pause: satisfaction anchor 85 holds', paused.satisfaction === 85, `got ${paused.satisfaction}`);
  check('pause: chains tick frozen', paused.chains.tick === fresh.chains.tick);
}

// 6. Equivalence: N real seconds at speed S are the SAME tick sequence
// as N*S real seconds at 1x — grouping changes nothing in the world.
{
  const TICKS = 600; // 600 ticks = 14,400 game seconds, inside day 1
  const at1x = runSessionSeconds(createFreshGameState(), 1, TICKS);
  const at2x = runSessionSeconds(createFreshGameState(), 2, TICKS / 2);
  const at4x = runSessionSeconds(createFreshGameState(), 4, TICKS / 4);
  for (const [label, s] of [['1x', at1x], ['2x', at2x], ['4x', at4x]] as const) {
    check(`${label}: clock advanced exactly ${TICKS * 24} game-sec`,
      s.clock.totalGameSeconds === TICKS * CLOCK_CONSTANTS.GAME_SECONDS_PER_TICK,
      `got ${s.clock.totalGameSeconds}`);
    check(`${label}: chains tick = ${TICKS}`, s.chains.tick === at1x.chains.tick);
    check(`${label}: day matches 1x`, s.day === at1x.day);
    check(`${label}: gold matches 1x`, s.gold === at1x.gold, `${s.gold} vs ${at1x.gold}`);
    check(`${label}: satisfaction matches 1x`, s.satisfaction === at1x.satisfaction);
  }
}

// 7. Session-only, never saved: the serialized payload carries no
// speed, and the save / state modules never mention it — a reload
// cannot resurrect a speed, and no offline computation can read one.
{
  const payload = JSON.stringify(serializeGameState(createFreshGameState(), 1_700_000_000_000));
  check('serialized save has no timeSpeed field', !payload.includes('timeSpeed'));
  const saveSrc = readFileSync(new URL('../src/game/save.ts', import.meta.url), 'utf8');
  const stateSrc = readFileSync(new URL('../src/game/gameState.ts', import.meta.url), 'utf8');
  const typesSrc = readFileSync(new URL('../src/game/types.ts', import.meta.url), 'utf8');
  check('save.ts never references timeSpeed', !saveSrc.includes('timeSpeed'));
  check('gameState.ts never references timeSpeed', !stateSrc.includes('timeSpeed'));
  check('types.ts never references TimeSpeed', !typesSrc.includes('TimeSpeed'));
  const appSrc = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
  check('App holds speed in useState (session only)', appSrc.includes('useState<TimeSpeed>'));
  check('App never writes speed to storage',
    !/localStorage\.setItem\([^)]*timeSpeed/i.test(appSrc));
}

// 8. Offline isolation regression guard: the 90-day real-time cap
// inside advanceClock is untouched by the speed work — an absurd
// elapsed call still clamps to the cap, at any speed setting.
{
  const clock = { secondsOfDay: 0, totalGameSeconds: 0 };
  const wrapped = advanceClock(clock, 1e12);
  check('offline cap still clamps 1e12s to <= 90 game days',
    wrapped.clock.totalGameSeconds <=
      CLOCK_CONSTANTS.MAX_OFFLINE_GAME_DAYS * CLOCK_CONSTANTS.GAME_SECONDS_PER_DAY,
    `got ${wrapped.clock.totalGameSeconds}`);
}

console.log(`\n==== TIME-SPEED RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
