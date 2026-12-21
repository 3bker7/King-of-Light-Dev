// V3.1909 — the accept-decision refusal named how many more units
// fit by weight and by volume as bare counts («يسع 36 بالوزن و0
// بالحجم»), while the partial branch's own accepted count names its
// unit («يقبل 2 وحدتين فقط»). Name both room counts via
// unitsObjectCountAr. Display only; no capacity or frozen-economy
// number changed.
import { readFileSync } from 'node:fs';
import { acceptDecision, SHOP_CAPACITY } from '../src/game/storageDistribution';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1909, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31909-accept-room-units-test.ts'"));

// Full branch: shop 20kg/40L, 44 bread on shelf (11kg/39.6L) leaves
// 9kg/0.4L — room for 36 by weight, 0 by volume; 1 more refused.
const full = acceptDecision({
  stock: { bread: 44 }, good: 'bread', qty: 1,
  capacity: SHOP_CAPACITY, facilityAr: 'المحل', reserved: {},
});
ok('full refused', !full.ok && full.qtyAllowed === 0, full.reasonAr);
ok('full room counts named',
  full.reasonAr.includes('يسع 36 وحدة بالوزن و0 وحدة بالحجم'),
  full.reasonAr);
ok('full no bare room counts',
  !full.reasonAr.includes('يسع 36 بالوزن'), full.reasonAr);

// Partial branch: 42 bread (10.5kg/37.8L) leaves 9.5kg/2.2L — room
// for 38 by weight, 2 by volume; asking 5 accepts 2.
const partial = acceptDecision({
  stock: { bread: 42 }, good: 'bread', qty: 5,
  capacity: SHOP_CAPACITY, facilityAr: 'المحل', reserved: {},
});
ok('partial accepts two', !partial.ok && partial.qtyAllowed === 2,
  partial.reasonAr);
ok('partial room counts named',
  partial.reasonAr.includes('يسع 38 وحدة بالوزن و2 وحدتين بالحجم'),
  partial.reasonAr);
ok('partial no bare room counts',
  !partial.reasonAr.includes('يسع 38 بالوزن'), partial.reasonAr);

for (const line of [...full.reasonAr.split('\n'), ...partial.reasonAr.split('\n')])
  ok('line under 12 words', words(line) < 12, `${words(line)} ${line}`);

const dist = readFileSync('src/game/storageDistribution.ts', 'utf8');
ok('no bare byWeight template',
  !dist.includes('يسع ${Math.max(0, byWeight)} بالوزن'));
ok('room counts via unitsObjectCountAr',
  dist.includes('يسع ${unitsObjectCountAr(Math.max(0, byWeight))} بالوزن'));

// 60 ticks stay sound.
const state = createFreshGameState(Date.UTC(2026, 11, 20, 12), 4242);
let t = state;
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `gold=${t.gold} pop=${t.population}`);

console.log(fail === 0 ? `v31909 OK ${pass}/${pass}` : `v31909 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
