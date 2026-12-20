// V3.1538 — arrears silver settles in half steps to 99.5 and every
// face now reads the exact half, but the settlement itself floored
// the pool at 99: arrears of 0.5 silver alone were never paid and
// vanished, and mixed arrears lost their half before paying.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { runLaborMatching } from '../src/game/laborOffice';
import { settleArrearsPool } from '../src/game/wageSettlement';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { GameState } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1538, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31538-arrears-settlement-half-silver-test.ts'"));

const NO_TAX = { mode: 'none' as const, percent: 0 };

function fixture(): GameState {
  let s = createFreshGameState(13);
  for (const c of s.cubes) {
    if (c.owner !== 'player' || c.themeId !== null || c.secondThemeId !== null) continue;
    const next = gameReducer(s, { type: 'PLACE_THEME', cubeId: c.id, themeId: 'sea' });
    if (next.cubes[c.id].themeId === 'sea') { s = next; break; }
  }
  s = gameReducer(s, {
    type: 'PLACE_THEME',
    cubeId: s.cubes[11 * 12 + 9].id,
    themeId: 'farm',
  });
  const matched = runLaborMatching(s.citizens, s.cubes, s.population, s.totalMonths);
  return { ...s, citizens: matched.citizens };
}

const s = fixture();
const purseBefore = s.citizens.reduce(
  (a, c) => a + Math.floor(c.wealth) * 100 + (c.wageSilver ?? 0), 0);

function settle(arrearsGold: number, arrearsSilver: number,
  treasuryGold: number, treasurySilver: number) {
  return settleArrearsPool({
    citizens: s.citizens, cubes: s.cubes, population: s.population,
    minimumWageGold: 12, taxPolicy: NO_TAX,
    treasury: { gold: treasuryGold, silver: treasurySilver }, palaceGold: 0,
    arrears: { gold: arrearsGold, silver: arrearsSilver },
  });
}

// Half silver alone: owed, paid from a half-silver treasury, cleared.
{
  const r = settle(0, 0.5, 0, 0.5);
  ok('half silver alone is owed', r.crewDueSilver === 0.5, `${r.crewDueSilver}`);
  ok('half silver alone is paid', r.crewPaidSilver === 0.5, `${r.crewPaidSilver}`);
  ok('half silver arrears cleared',
    r.arrears.gold === 0 && r.arrears.silver === 0, JSON.stringify(r.arrears));
  const purseAfter = r.citizens.reduce(
    (a, c) => a + Math.floor(c.wealth) * 100 + (c.wageSilver ?? 0), 0);
  ok('half silver reached a citizen purse',
    Math.abs(purseAfter - purseBefore - 0.5) < 1e-9,
    `${purseBefore} -> ${purseAfter}`);
}

// Mixed arrears keep the half through payment.
{
  const r = settle(2, 98.5, 10, 0);
  ok('mixed arrears owed exact', r.crewDueSilver === 298.5, `${r.crewDueSilver}`);
  ok('mixed arrears paid exact', r.crewPaidSilver === 298.5, `${r.crewPaidSilver}`);
  ok('mixed arrears cleared',
    r.arrears.gold === 0 && r.arrears.silver === 0, JSON.stringify(r.arrears));
}

// Unpaid half stays owed when the treasury is empty — never erased.
{
  const r = settle(0, 0.5, 0, 0);
  ok('unpaid half stays in pool',
    r.arrears.gold === 0 && r.arrears.silver === 0.5, JSON.stringify(r.arrears));
}

// Forged arrears silver clamped at 99.5, whole silver unchanged.
{
  const r = settle(0, 5000, 0, 0);
  ok('forged arrears silver clamped at 99.5',
    r.arrears.gold === 0 && r.arrears.silver === 99.5, JSON.stringify(r.arrears));
  const whole = settle(1, 50, 10, 0);
  ok('whole silver unchanged',
    whole.crewDueSilver === 150 && whole.crewPaidSilver === 150 &&
    whole.arrears.gold === 0 && whole.arrears.silver === 0,
    `${whole.crewDueSilver}/${whole.crewPaidSilver} ${JSON.stringify(whole.arrears)}`);
}

const T0 = 1_700_000_000_000;
let sim: any = createFreshGameState(T0, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60-tick simulation sound', !!sim && Number.isFinite(sim.gold));

console.log(`\n==== V31538 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
