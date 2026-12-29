// V3.2925 — building card wage quotes floored settlement wage (V3.2399).
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
import { getBuildingInfo } from '../src/game/buildingInfo';
import { GENESIS_MINIMUM_WAGE_GOLD, THEMES, WAGE_BY_THEME } from '../src/game/constants';
import { flooredWage } from '../src/game/payroll';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2925',
  Number(GAME_VERSION.replace('V3.', '')) >= 2925, GAME_VERSION);
const runner = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list', runner.includes("'tests/v32925-building-info-wage-current-law-test.ts'"));
for (const id of ['wheat_farm', 'well', 'forest'] as const) {
  const info = getBuildingInfo(id)!;
  const expected = THEMES[id].workers > 0 ? flooredWage(WAGE_BY_THEME[id] ?? 0, GENESIS_MINIMUM_WAGE_GOLD, 1) : 0;
  ok(`${id} card wage is floored settlement wage`,
    info.wagePerWorker === expected && info.monthlyWage === THEMES[id].workers * expected,
    `card=${info.wagePerWorker}/${info.monthlyWage} expected=${expected}`);
}
const legacy = readFileSync('tests/building-info-cards-test.ts', 'utf8');
ok('legacy test expects floored wage', legacy.includes('flooredWage'));
const T = Date.UTC(2026, 11, 29, 12);
let sim: any = createFreshGameState(T);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
ok('60 ticks bounded', Number.isFinite(sim.gold) && sim.citizens.length > 0);
console.log(`60-tick gold=${sim.gold} pop=${sim.citizens.length} sat=${sim.satisfaction}`);
console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
