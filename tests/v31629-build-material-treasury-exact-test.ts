// V3.1629 — build dock and material card read raw treasury silver:
// callers passed gold + treasurySilver/100, so forged 9000 silver
// invented 90 gold of buying power on the material card and build
// dock, NaN silver poisoned both, negative subtracted gold.
// Callers now share treasuryExactGold (half-silver steps, forged
// clamped 99.5, NaN/negative zero). Display/gate only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { treasuryExactGold } from '../src/game/silver';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1629, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31629-build-material-treasury-exact-test.ts'"));

const app = readFileSync('src/App.tsx', 'utf8');
const inspector = readFileSync('src/components/Inspector.tsx', 'utf8');
ok('build dock reads exact treasury',
  app.includes('gold={treasuryExactGold(state.gold, state.treasurySilver)}'));
ok('material cards read exact treasury',
  inspector.split('gold={treasuryExactGold(state.gold, state.treasurySilver)}').length - 1 >= 2);
ok('raw silver division gone from faces',
  !app.includes('gold={state.gold + (state.treasurySilver ?? 0) / 100}')
  && !inspector.includes('gold={state.gold + (state.treasurySilver ?? 0) / 100}'));

ok('half silver kept', treasuryExactGold(1, 99.5) === 1.995);
ok('forged silver clamped', treasuryExactGold(1, 9000) === 1.995);
ok('NaN silver keeps gold', treasuryExactGold(10, NaN) === 10);
ok('negative silver zero', treasuryExactGold(10, -5000) === 10);

let s = createFreshGameState(Date.UTC(2026, 11, 20, 12), 4242);
for (let i = 0; i < 60; i++) s = gameReducer(s, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(s.gold) && s.population >= 0,
  `${s.gold}/${s.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
