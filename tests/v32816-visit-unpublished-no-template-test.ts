// V3.2816 — visit with no published shape drew an inferred
// founding template (buildings + land invented). احمد law:
// never invent land/clothing; declare unpublished instead.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { parseWorldKingdomSummary } from '../src/net/worldMap';
import { visitTruth } from '../src/game/kingdomShape';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2816',
  Number(GAME_VERSION.replace('V3.', '')) >= 2816, GAME_VERSION);
ok('guard in curated list',
  readFileSync('scripts/run-tests.mjs', 'utf8')
    .includes("'tests/v32816-visit-unpublished-no-template-test.ts'"));
const k = parseWorldKingdomSummary('u1', {
  uid: 'u1', nameAr: 'مملكة', rulerName: 'ملك', wx: 3, wy: 1,
  reputation: 10, population: 5, provincesCount: 1,
  goldBand: 'mid', updatedAt: 100,
});
ok('summary parses', !!k);
ok('no invented shape', !k?.shape, JSON.stringify(k?.shape?.cells));
const truth = visitTruth(k?.shape, { registryPopulation: 5 });
ok('buildings unpublished', truth.buildings === 'unpublished', truth.buildings);
ok('land unpublished', truth.land === 'unpublished', truth.land);
ok('no people drawn on invented land', truth.displayedPeople === 0,
  String(truth.displayedPeople));
ok('notice declares unpublished, no invention',
  truth.noticesAr.some((l) => l.includes('غير منشور'))
    && truth.noticesAr.some((l) => l.includes('لا تُخترع')),
  truth.noticesAr.join(' | '));
const published = parseWorldKingdomSummary('u1', {
  uid: 'u1', nameAr: 'مملكة', rulerName: 'ملك', wx: 3, wy: 1,
  reputation: 10, population: 9, provincesCount: 1,
  goldBand: 'mid', updatedAt: 200,
  shape: {
    cells: [{ r: 10, c: 10, theme: 'palace', s: 0, p: 'base' }],
    counts: { palace: 1 }, updatedAt: 200,
  },
});
ok('published shape kept as-is', published?.shape?.cells.length === 1);
const T = Date.UTC(2026, 11, 28, 12);
let sim: any = createFreshGameState(T);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
ok('60 ticks bounded', Number.isFinite(sim.gold) && sim.citizens.length > 0);
console.log(`60-tick gold=${sim.gold} pop=${sim.citizens.length} sat=${sim.satisfaction}`);
console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
