// V3.1983 — the Mizan inflation/deflation detector lines printed
// raw interval notation on the player's face («فوق [85، 125]»),
// with the band bounds hand-duplicated despite the
// BASKET_INDEX_MIN/MAX constants. Now each line names the crossed
// healthy bound in plain Arabic from the same constant
// («فوق حدّها 125 نقطة»). Display only; no detector
// threshold or frozen-economy number moves.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import {
  runMizanDetectors, BASKET_INDEX_MIN, BASKET_INDEX_MAX,
} from '../src/game/mizanDetectors';
import type { MizanMonthSnapshot } from '../src/game/types';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1983, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31983-mizan-basket-band-plain-test.ts'"));

const snap = (basketIndex: number): MizanMonthSnapshot => ({
  totalMonths: 4,
  basketIndex,
  foodBasketIndex: 100,
  assetIndex: 100,
  silverRatioPct: null,
  arrearsSilver: 0,
  entities: [],
  waitingByTheme: {},
  vacantThemes: [],
});

const hot = runMizanDetectors([snap(130)])
  .find((d) => d.id === 'inflation');
ok('inflation active above band', hot?.active === true, hot?.detailAr);
ok('inflation names plain bound',
  (hot?.detailAr ?? '').includes(`فوق حدّها ${BASKET_INDEX_MAX} نقطة`),
  hot?.detailAr);
ok('inflation no bracket notation',
  !(hot?.detailAr ?? '').includes('['), hot?.detailAr);

const cold = runMizanDetectors([snap(80)])
  .find((d) => d.id === 'deflation');
ok('deflation active below band', cold?.active === true, cold?.detailAr);
ok('deflation names plain bound',
  (cold?.detailAr ?? '').includes(`تحت حدّها ${BASKET_INDEX_MIN} نقطة`),
  cold?.detailAr);
ok('deflation no bracket notation',
  !(cold?.detailAr ?? '').includes('['), cold?.detailAr);

const calm = runMizanDetectors([snap(100)]);
ok('inside band both silent',
  calm.filter((d) => d.id === 'inflation' || d.id === 'deflation')
    .every((d) => !d.active && d.detailAr === ''));
ok('each line under 12 words',
  [hot?.detailAr ?? '', cold?.detailAr ?? '']
    .every((l) => l.split(/\s+/).filter(Boolean).length < 12),
  `${hot?.detailAr} | ${cold?.detailAr}`);

const src = readFileSync('src/game/mizanDetectors.ts', 'utf8');
ok('source uses band constants', src.includes('pointsCountAr(BASKET_INDEX_MAX)')
  && src.includes('pointsCountAr(BASKET_INDEX_MIN)'));
ok('no hand-duplicated band literal', !src.includes('[85، 125]'));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks sound', Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(fail === 0 ? `v31983 OK ${pass}/${pass}` : `v31983 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
