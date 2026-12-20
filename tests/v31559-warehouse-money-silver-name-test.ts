// V3.1559 — warehouse/shop frozen sale price and trip-cost totals are
// silver amounts routinely past one gold, but their face named the
// raw silver count («250 فضة» / «تكلفة الرحلات المحسوبة 250 فضة»),
// hiding the gold part.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { makeSlotKey } from '../src/game/production';
import { formatSilverAr } from '../src/game/silver';
import { GAME_VERSION } from '../src/game/updateGuard';
import { warehouseShopShipmentCapacityTransportView } from '../src/game/warehouseShopView';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1559, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31559-warehouse-money-silver-name-test.ts'"));

const T0 = 1_700_000_000_000;
const fresh: any = createFreshGameState(T0, T0, undefined, true, undefined, true);
const shop = fresh.cubes.find((c: any) => c.themeId === 'shop')!;
const key = makeSlotKey(shop.id, 0);
const job: any = {
  id: 999001, resource: 'wheat', amount: 5,
  fromKey: 'elsewhere', toKey: key, phase: 'to_dest',
  transportCostSilver: 250, order: { priceSilver: 250 },
};
const state: any = {
  ...fresh,
  chains: { ...fresh.chains, jobs: [...(fresh.chains.jobs ?? []), job] },
};
const view = warehouseShopShipmentCapacityTransportView(state, shop.id, 0);
const text = view.linesAr.join('\n');
ok('frozen sale price named gold and silver',
  text.includes(`${formatSilverAr(250)} وبيتسوى عند التسليم`), text);
ok('frozen sale price not raw silver count',
  !text.includes('250 فضة وبيتسوى'), text);
ok('trip cost named gold and silver',
  text.includes(`تكلفة الرحلات المحسوبة ${formatSilverAr(250)}`), text);
ok('trip cost not raw silver count',
  !text.includes('المحسوبة 250 فضة'), text);
ok('every visual line under 12 words',
  view.linesAr.flatMap((b) => b.split('\n'))
    .every((l) => l.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length < 12),
  text);

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60-tick simulation sound',
  sim.satisfaction >= 0 && sim.satisfaction <= 100);

console.log(`\n==== V31559 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
