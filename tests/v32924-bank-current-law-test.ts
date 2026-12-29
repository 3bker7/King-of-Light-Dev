// V3.2924 — bank test values collateral at land+building (V3.357 law),
// vocabulary gate distinguishes finance interest / facility naming.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
import { getCollateralCubeValue, isEligibleCollateralCube } from '../src/game/bank';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2924',
  Number(GAME_VERSION.replace('V3.', '')) >= 2924, GAME_VERSION);
const runner = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list', runner.includes("'tests/v32924-bank-current-law-test.ts'"));
const s = createFreshGameState();
const palace = s.cubes.find((c) => c.themeId === 'palace');
const elig = s.cubes.filter((c) => isEligibleCollateralCube(s.cubes, c, palace?.id ?? null));
ok('eligible collateral exists with positive value',
  elig.length > 0 && elig.every((c) => getCollateralCubeValue(s.cubes, c) > 0),
  `elig=${elig.length}`);
const legacy = readFileSync('tests/bank-test.ts', 'utf8');
ok('legacy test values collateral land+building',
  legacy.includes('getCollateralCubeValue') &&
  !legacy.includes('getCubePurchasePrice(base.cubes'));
ok('vocabulary gate is finance-scoped',
  legacy.includes('interest\\\\b') || legacy.includes('interest\\b'));
const T = Date.UTC(2026, 11, 29, 12);
let sim: any = createFreshGameState(T);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
ok('60 ticks bounded', Number.isFinite(sim.gold) && sim.citizens.length > 0);
console.log(`60-tick gold=${sim.gold} pop=${sim.citizens.length} sat=${sim.satisfaction}`);
console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
