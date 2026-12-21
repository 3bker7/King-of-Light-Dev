// V3.1961 — the class-inflation detector printed both index
// numbers bare: «تضخم طبقي: أكل 125، حاجات تتباع 100», while
// its sibling inflation/deflation lines name the counted noun
// through pointsCountAr (V3.1689, already imported here).
// Both indexes now name it. Display only; no detector band,
// divergence threshold or frozen-economy number moves.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { runMizanDetectors } from '../src/game/mizanDetectors';
import { pointsCountAr } from '../src/game/countNounAr';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { MizanMonthSnapshot } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1961, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31961-class-inflation-index-points-counted-noun-test.ts'"));

const snap = (foodBasketIndex: number, assetIndex: number): MizanMonthSnapshot => ({
  totalMonths: 10, basketIndex: 100, foodBasketIndex, assetIndex,
  silverRatioPct: null, arrearsSilver: 0,
  entities: [], waitingByTheme: {}, vacantThemes: [],
});
const detail = (food: number, asset: number): string =>
  runMizanDetectors([snap(food, asset)])
    .find((r) => r.id === 'class_inflation')!.detailAr;

const main = detail(125, 100);
ok('food index named', main.includes('أكل 125 نقطة'), main);
ok('asset index named', main.includes('حاجات تتباع 100 نقطة'), main);
const compound = detail(103, 85);
ok('compound food index named', compound.includes('أكل 103 نقاط'), compound);
ok('asset index accusative named', compound.includes('حاجات تتباع 85 نقطة'), compound);
ok('helper forms pinned',
  pointsCountAr(85) === '85 نقطة' && pointsCountAr(100) === '100 نقطة'
  && pointsCountAr(103) === '103 نقاط' && pointsCountAr(125) === '125 نقطة');
for (const [name, text] of [['main', main], ['compound', compound]] as const) {
  ok(`${name} lines under 12 words`,
    text.split('\n').every((l) => l.split(/\s+/).filter(Boolean).length < 12), text);
}

const src = readFileSync('src/game/mizanDetectors.ts', 'utf8');
ok('source uses pointsCountAr for both indexes',
  src.includes('pointsCountAr(Math.round(last.foodBasketIndex))')
  && src.includes('pointsCountAr(Math.round(last.assetIndex))'));
ok('no bare class-inflation indexes left',
  !src.includes('أكل ${Math.round(last.foodBasketIndex)}')
  && !src.includes('حاجات تتباع ${Math.round(last.assetIndex)}'));

// 60 ticks stay sound.
let t = createFreshGameState(Date.UTC(2026, 11, 21, 12), 11, createSeededRng(11));
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `gold=${t.gold} pop=${t.population}`);

console.log(fail === 0 ? `v31961 OK ${pass}/${pass}` : `v31961 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
