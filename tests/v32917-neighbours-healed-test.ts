// V3.2917 — stale neighbours healed to current law.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2917',
  Number(GAME_VERSION.replace('V3.', '')) >= 2917, GAME_VERSION);
const runner = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list', runner.includes("'tests/v32917-neighbours-healed-test.ts'"));
const files = [
  'tests/v3926-embassy-plot-gate-comment-face-test.ts',
  'tests/v3927-clothing-monthly-food-household-declared-test.ts',
  'tests/v3928-wages-saving-tax-evasion-declared-test.ts',
  'tests/v3929-minister-weather-pack-declared-test.ts',
  'tests/v3970-land-shipment-face-limits-test.ts',
  'tests/v3972-embassy-clothing-face-promise-test.ts',
];
for (const f of files) {
  const s = readFileSync(f, 'utf8');
  ok(`$tests/v3972-embassy-clothing-face-promise-test.ts no exact version pin`, !s.split('\n').some(l => !l.includes('includes(') && !/^\s*["']GAME_VERSION/.test(l) && /GAME_VERSION\s*===\s*'V3\.\d+'/.test(l)));
}
const T = Date.UTC(2026, 11, 29, 12);
let sim: any = createFreshGameState(T);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
ok('60 ticks bounded', Number.isFinite(sim.gold) && sim.citizens.length > 0);
console.log(`60-tick gold=${sim.gold} pop=${sim.citizens.length} sat=${sim.satisfaction}`);
console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
