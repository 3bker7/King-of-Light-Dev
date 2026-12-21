// V3.1827 — Building info card printed entertainment with a fixed
// singular («+10 نقطة» for the cafe) and shelters with no counted
// noun («يؤوي: 5 من السكان»); name both counted nouns via the
// existing pointsCountAr/citizensCountAr. Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { getBuildingInfo } from '../src/game/buildingInfo';
import { citizensCountAr, pointsCountAr } from '../src/game/countNounAr';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1827, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31827-building-info-points-shelters-count-test.ts'"));

for (const [n, want] of [
  [1, '1 نقطة'], [2, '2 نقطتان'], [3, '3 نقاط'], [10, '10 نقاط'],
  [11, '11 نقطة'], [15, '15 نقطة'],
] as const) {
  ok(`points ${n}`, pointsCountAr(n) === want, pointsCountAr(n));
  ok(`entertainment line under 12 words ${n}`,
    words(`ترفيه: +${pointsCountAr(n)} لرضا المملكة`) < 12);
}
for (const [n, want] of [
  [1, '1 مواطن'], [2, '2 مواطنان'], [5, '5 مواطنين'], [11, '11 مواطنًا'],
] as const) {
  ok(`citizens ${n}`, citizensCountAr(n) === want, citizensCountAr(n));
  ok(`shelters line under 12 words ${n}`,
    words(`يؤوي: ${citizensCountAr(n)}`) < 12);
}

// Reachable values: cafe entertainment is 10 (few form), house
// shelters 5 — both printed wrong/bare before this slice.
ok('cafe entertainment reachable 10',
  getBuildingInfo('cafe')?.entertainment === 10,
  String(getBuildingInfo('cafe')?.entertainment));
ok('house shelters reachable 5',
  getBuildingInfo('house')?.shelters === 5,
  String(getBuildingInfo('house')?.shelters));

const src = readFileSync('src/components/BuildingInfoCard.tsx', 'utf8');
ok('entertainment names counted noun',
  src.includes('ترفيه: +{pointsCountAr(info.entertainment)} لرضا المملكة'));
ok('no fixed singular points',
  !src.includes('+{info.entertainment} نقطة'));
ok('shelters names counted noun',
  src.includes('`${citizensCountAr(info.shelters)}`'));
ok('no bare shelters count',
  !src.includes('`${info.shelters} من السكان`'));

let sim = createFreshGameState(1_700_000_000_000, 4242, undefined, true, undefined, true);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as never);
ok('60 ticks sound',
  Number.isFinite(sim.gold) && sim.population > 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
