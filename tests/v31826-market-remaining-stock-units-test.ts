// V3.1826 — Market listing remaining stock printed bare
// («ويتبقى في مخزنك 2») beside unitsCountAr for the reserved
// quantity; name the counted noun for the remainder too.
// Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { unitsCountAr } from '../src/game/countNounAr';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1826, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31826-market-remaining-stock-units-test.ts'"));

for (const [n, want] of [
  [0, '0 وحدة'], [1, '1 وحدة'], [2, '2 وحدتان'], [3, '3 وحدات'],
  [11, '11 وحدة'],
] as const) {
  ok(`units ${n}`, unitsCountAr(n) === want, unitsCountAr(n));
  ok(`remaining line under 12 words ${n}`,
    words(`ستحجز الآن ${unitsCountAr(2)} ويتبقى في مخزنك ${unitsCountAr(n)}.`) < 12);
}

const src = readFileSync('src/components/MarketOverlay.tsx', 'utf8');
ok('remaining stock names counted noun',
  src.includes('ويتبقى في مخزنك ${unitsCountAr(stockForForm - formQty)}'));
ok('no bare remaining stock',
  !src.includes('ويتبقى في مخزنك ${stockForForm - formQty}'));

let sim = createFreshGameState(1_700_000_000_000, 4242, undefined, true, undefined, true);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as never);
ok('60 ticks sound',
  Number.isFinite(sim.gold) && sim.population > 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
