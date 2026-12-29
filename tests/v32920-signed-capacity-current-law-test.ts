// V3.2920 — signed capacity label follows current «فوق السعة» law.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
import { SHOP_CAPACITY, remainingCapacity, signedCapacityAr } from '../src/game/storageDistribution';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2920',
  Number(GAME_VERSION.replace('V3.', '')) >= 2920, GAME_VERSION);
const runner = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list', runner.includes("'tests/v32920-signed-capacity-current-law-test.ts'"));
const audit = readFileSync('tests/audit-v381-test.ts', 'utf8');
ok('audit test names فوق السعة, not retired فائض label',
  audit.includes('/فوق السعة/') && !audit.includes('/فائض/'));
const rem = remainingCapacity({ bread: 50 }, SHOP_CAPACITY);
ok('negative remainder signed, not clipped', rem.volumeMl === -5000, JSON.stringify(rem));
ok('label names فوق السعة with signed litres',
  /فوق السعة/.test(signedCapacityAr(rem)) && /-5\.0/.test(signedCapacityAr(rem)), signedCapacityAr(rem));
const T = Date.UTC(2026, 11, 29, 12);
let sim: any = createFreshGameState(T);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
ok('60 ticks bounded', Number.isFinite(sim.gold) && sim.citizens.length > 0);
console.log(`60-tick gold=${sim.gold} pop=${sim.citizens.length} sat=${sim.satisfaction}`);
console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
