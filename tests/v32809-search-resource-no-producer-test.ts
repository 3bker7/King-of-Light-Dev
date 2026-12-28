// V3.2809 — resource with no producer building: search
// press closed the panel and did nothing.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { searchEverything } from '../src/game/globalSearch';
import { MATERIAL_PRODUCER_THEME } from '../src/game/constants';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2809',
  Number(GAME_VERSION.replace('V3.', '')) >= 2809, GAME_VERSION);
ok('guard in curated list',
  readFileSync('scripts/run-tests.mjs', 'utf8')
    .includes("'tests/v32809-search-resource-no-producer-test.ts'"));
const fish = searchEverything('سمك').find((r: any) => r.kind === 'resource');
ok('fish resource found', !!fish, JSON.stringify(searchEverything('سمك')));
ok('fish has no producer', !!fish &&
  !MATERIAL_PRODUCER_THEME[(fish as any).resource]);
ok('hint names stock destination', (fish?.hintAr ?? '').includes('المخزون'),
  fish?.hintAr ?? '');
const app = readFileSync('src/App.tsx', 'utf8');
ok('no-producer press opens stock',
  /if \(!producerTheme\) \{[^}]*setStockOpen\(true\)/.test(app));
const T = Date.UTC(2026, 11, 28, 12);
let sim: any = createFreshGameState(T);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
ok('60 ticks bounded', Number.isFinite(sim.gold) && sim.citizens.length > 0);
console.log(`60-tick gold=${sim.gold} pop=${sim.citizens.length} sat=${sim.satisfaction}`);
console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
