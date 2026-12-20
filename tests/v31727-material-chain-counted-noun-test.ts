// V3.1727 — material-chain pulse printed one fixed counted
// form for every count: clothes «بيع للمواطنين 3 قطعة», shoes
// «3 زوجًا», shelf fish «3 وحدة», carpenter wood «3 خشبًا»,
// wood/stone stock «3 وحدة», chain line «3 مبنى» / stock and
// in-transit «3 وحدة», while the counted noun 3-10 takes the
// plural and 2 the dual. Now via countedNounAr («3 قطع»,
// «3 أزواج», «3 وحدات», «3 مبانٍ»). Display only.
import { readFileSync } from 'node:fs';
import { pairsCountAr } from '../src/game/countNounAr';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { deriveMaterialChainPulse } from '../src/game/materialChains';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1727, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31727-material-chain-counted-noun-test.ts'"));

ok('pairs 1/2/3/11',
  pairsCountAr(1) === '1 زوج' && pairsCountAr(2) === '2 زوجان'
  && pairsCountAr(3) === '3 أزواج' && pairsCountAr(11) === '11 زوجًا');

const base = createFreshGameState(21);
const mk = (n: number) => ({
  ...base,
  chains: {
    ...base.chains,
    totals: {
      ...base.chains.totals,
      clothesSoldToCitizens: n, shoesSoldToCitizens: n,
      woodConsumedByCarpenter: n,
    },
  },
  lastMonthStats: { ...base.lastMonthStats, shelfFoodUnitsSold: n },
  warehouse: { ...base.warehouse, wood: n, stone: n },
}) as never;
const byId = (n: number) => Object.fromEntries(
  deriveMaterialChainPulse(mk(n)).chains.map((c) => [c.id, c]));

const p3 = byId(3);
ok('clothes sold 3 plural', p3.clothes.salesAr.includes('3 قطع'), p3.clothes.salesAr);
ok('shoes sold 3 plural', p3.leather.salesAr.includes('3 أزواج'), p3.leather.salesAr);
ok('fish shelf 3 plural', p3.fish.salesAr.includes('3 وحدات'), p3.fish.salesAr);
ok('carpenter wood 3 plural', p3.wood.salesAr.includes('3 وحدات'), p3.wood.salesAr);
ok('wood stock 3 plural', p3.wood.unmetAr.includes('3 وحدات'), p3.wood.unmetAr);
ok('stone stock 3 plural', p3.stone.unmetAr.includes('3 وحدات'), p3.stone.unmetAr);

const p2 = byId(2);
ok('clothes sold 2 dual', p2.clothes.salesAr.includes('2 قطعتان'), p2.clothes.salesAr);
ok('shoes sold 2 dual', p2.leather.salesAr.includes('2 زوجان'), p2.leather.salesAr);
ok('fish shelf 2 dual', p2.fish.salesAr.includes('2 وحدتان'), p2.fish.salesAr);

const p11 = byId(11);
ok('clothes sold 11 singular', p11.clothes.salesAr.includes('11 قطعة'), p11.clothes.salesAr);
ok('shoes sold 11 accusative', p11.leather.salesAr.includes('11 زوجًا'), p11.leather.salesAr);
ok('fish shelf 11 singular', p11.fish.salesAr.includes('11 وحدة'), p11.fish.salesAr);

const src = readFileSync('src/game/materialChains.ts', 'utf8');
ok('no raw fixed forms in chain pulse',
  !src.includes('} قطعة`') && !src.includes('} زوجًا`')
  && !src.includes('} وحدة`') && !src.includes('} خشبًا`')
  && !src.includes('} مبنى.`') && !src.includes('} وحدة.`'));
ok('chain lines under 12 words',
  Object.values(p3).every((c) =>
    c.lineAr.split('\n').every((l) => words(l) < 12)),
  Object.values(p3).map((c) => c.lineAr).join(' | '));

let state = createFreshGameState(Date.UTC(2026, 11, 20, 12), 7, createSeededRng(7));
for (let i = 0; i < 60; i++) {
  state = gameReducer(state, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(state.gold) && state.population > 0,
  `gold=${state.gold} pop=${state.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
