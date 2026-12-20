// V3.1566 — warehouse transport total is the sum of every moving
// leg in silver and can pass one gold, but its face named the raw
// silver count («250.5 فضة»), hiding the gold part.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { warehouseHouseView } from '../src/game/houses';
import type { StorageFacility } from '../src/game/storageDistribution';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1566, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31566-warehouse-transport-silver-name-test.ts'"));

const facility = (
  key: string, kind: 'shop' | 'warehouse',
): StorageFacility => ({
  key, cubeId: Number(key.split(':')[0]), slot: 0,
  themeId: kind === 'shop' ? 'shop' : 'warehouse_bldg',
  kind, owner: 'treasury', row: 0, col: 0, stock: {},
});
const wh = facility('9:0', 'warehouse');
const shop = facility('10:0', 'shop');
const viewFor = (costs: number[]) => warehouseHouseView({
  warehouse: wh, facilities: [wh, shop], inbound: [],
  shipments: costs.map((transportCostSilver, i) => ({
    id: i + 1, resource: 'bread' as const, amount: 1,
    direction: 'out' as const, phase: 'to_dest', transportCostSilver,
  })),
  ownerNameAr: null,
});

const mixed = viewFor([200.5, 50]);
ok('mixed transport total named gold and silver',
  mixed.transportCostAr.includes('رحلاتك 2 ذهب و50.5 فضة'),
  mixed.transportCostAr);
ok('mixed transport total not raw silver',
  !mixed.transportCostAr.includes('250.5 فضة'), mixed.transportCostAr);
const whole = viewFor([300]);
ok('whole-gold transport total named gold',
  whole.transportCostAr.includes('رحلاتك 3 ذهب'), whole.transportCostAr);
const under = viewFor([99.5]);
ok('under-gold transport total keeps half named',
  under.transportCostAr.includes('رحلاتك 99.5 فضة'), under.transportCostAr);
for (const view of [mixed, whole, under]) {
  ok('line under 12 words',
    view.transportCostAr.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length < 12,
    view.transportCostAr);
}

const T0 = 1_700_000_000_000;
let sim: any = createFreshGameState(T0, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60-tick simulation sound', !!sim && Number.isFinite(sim.gold));

console.log(`\n==== V31566 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
