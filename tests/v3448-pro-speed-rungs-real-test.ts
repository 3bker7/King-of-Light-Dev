// V3.448 — PRO speed rungs 3x and 5x-9x were display-only: the
// unlocked (developer/PRO) tap applied them, the header face showed
// e.g. «5×», but sanitizeTimeSpeed silently fell back to 1x in the
// tick plan and TIME_SPEED_NAME_AR[5] was undefined in the aria
// label/title. Owner law: every listed rung is real; free stays
// capped at 2x, PRO opens every rung, forged values still clamp.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import {
  FREE_MAX_TIME_SPEED,
  PRO_TIME_SPEED_RUNGS,
  TIME_SPEED_NAME_AR,
  isTimeSpeedRungLocked,
  planIntervalTicks,
  proTimeSpeedNameAr,
  sanitizeTimeSpeed,
  type TimeSpeed,
} from '../src/game/timeSpeed';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0; let fail = 0;
const check = (name: string, cond: boolean, extra = '') => {
  if (cond) { pass++; console.log('ok -', name); }
  else { fail++; console.log('FAIL -', name, extra); }
};
check('version stamp', /^V3\.\d+$/.test(GAME_VERSION), GAME_VERSION);

// Every rung the menu can apply actually runs at that speed.
for (const rung of [0, 1, 2, ...PRO_TIME_SPEED_RUNGS]) {
  check(`sanitize(${rung}) passes`, sanitizeTimeSpeed(rung) === rung);
  check(`plan(${rung}) = ${rung} ticks`, planIntervalTicks(rung) === rung);
  const name = TIME_SPEED_NAME_AR[rung as TimeSpeed];
  check(`name(${rung}) defined`, typeof name === 'string' && name.length > 0, String(name));
  if (rung >= 3) {
    check(`pro name(${rung}) matches face name`, proTimeSpeedNameAr(rung) === name);
  }
}

// Availability law unchanged: free capped, PRO open.
check('free cap still 2x', FREE_MAX_TIME_SPEED === 2);
for (const rung of PRO_TIME_SPEED_RUNGS) {
  check(`free locked at ${rung}x`, isTimeSpeedRungLocked(rung, false) === true);
  check(`PRO open at ${rung}x`, isTimeSpeedRungLocked(rung, true) === false);
}

// Forged values still clamp to 1x — no 11x/100x world.
for (const forged of [11, 100, -1, 0.5, 2.5, NaN, Infinity, '5', null, undefined, {}]) {
  check(`sanitize(${String(forged)}) -> 1`, sanitizeTimeSpeed(forged) === 1);
}

// Source wiring: TopBar unlocked arm applies through the same
// handler, and no display-only wording remains in timeSpeed.ts.
const topBar = readFileSync('src/components/TopBar.tsx', 'utf8');
check('TopBar unlocked rung applies speed',
  topBar.includes('onTimeSpeedChange(speed as TimeSpeed)'));
const ts = readFileSync('src/game/timeSpeed.ts', 'utf8');
check('no display-only rung wording left', !ts.includes('display rungs only'));

// One-minute simulation at a real PRO rung: 60 real seconds at 5x
// dispatch 300 ordinary TICKs, state stays sane.
const T = Date.UTC(2026, 11, 17, 12);
let sim: any = createFreshGameState(T, 11, createSeededRng(11));
const ticks = planIntervalTicks(5) * 60;
check('one minute at 5x plans 300 ticks', ticks === 300, String(ticks));
for (let i = 0; i < ticks; i++) {
  sim = gameReducer(sim, { type: 'TICK', now: T + i * 200 } as never) as any;
}
check('one-minute simulation clean',
  Number.isFinite(sim.gold) && sim.citizens.length > 0);
console.log(`simulation population ${sim.population}, satisfaction ${sim.satisfaction}`);
console.log(`\n${pass}/${pass + fail} checks passed`);
if (fail > 0) process.exit(1);
