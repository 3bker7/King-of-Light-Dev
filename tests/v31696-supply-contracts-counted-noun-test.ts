// V3.1696 — supply-contract faces printed the 11-99 counted
// form for every count: «5 وحدة», «3 عقدًا», «الشهر الماضي 5
// مواطنًا», while Arabic 3-10 takes the plural («5 وحدات»,
// «3 عقود», «5 مواطنين») and 2 the dual via the V3.1689
// countedNounAr helper. Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import {
  deriveInterdependenceLines, deriveSupplyOffers,
  sanitizeSupplyContractsOnHydrate,
} from '../src/game/supplyContracts';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (line: string) => line.split(/\s+/).filter(Boolean).length;
const allShort = (text: string) =>
  text.split('\n').every((l) => words(l) < 12);

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1696, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31696-supply-contracts-counted-noun-test.ts'"));

// Real offers from a real private shop shortage/surplus (v31677 setup).
const s = createFreshGameState(1767225600000, 11, createSeededRng(11));
const owner = s.citizens[0]; const worker = s.citizens[1];
owner.wealth = 500; worker.wealth = 10;
const cube = s.cubes.find((c) => c.owner === 'player' && !c.themeId)!;
cube.themeId = 'shop'; cube.privateOwnerId = owner.id;
const emptyStore = Object.fromEntries(
  ['seeds','wheat','flour','bread','cotton','flax','cloth','clothes','hide','leather','shoes','tools','meal','drink','fish','crops','fruit','lamb','beef']
    .map((k) => [k, 0]));
s.chains.stores[`${cube.id}:0`] = { ...emptyStore, crops: 0, bread: 30 } as never;
s.warehouse.crops = 50; s.warehouse.bread = 5;
s.hungerFlag = false; s.lastMonthStats.unmetFood = 0;
s.privateAds = [{ id: 'ad-test', ownerId: owner.id, cubeId: cube.id, themeId: 'shop', wage: 12, filledBy: worker.id }];

const offers = deriveSupplyOffers(s);
const supply = offers.find((o) => o.kind === 'supply');
ok('supply reason counted form',
  !!supply && supply.reasonAr.includes('عنده 0 وحدة')
    && supply.reasonAr.includes('المخزن فيه 50 وحدة'),
  supply?.reasonAr.replace(/\n/g, ' | '));
ok('offer quantity 10 plural',
  !!supply && supply.lineAr.includes('10 وحدات ×'),
  supply?.lineAr.replace(/\n/g, ' | '));
const stateSupply = offers.find((o) => o.kind === 'state_supply');
ok('state-supply stock 5 plural',
  !!stateSupply && /مخزون \S+ 5 وحدات/.test(stateSupply.reasonAr),
  stateSupply?.reasonAr.replace(/\n/g, ' | '));
for (const o of offers) {
  ok(`${o.kind} lines under 12 words`,
    allShort(o.reasonAr) && allShort(o.lineAr),
    o.lineAr.replace(/\n/g, ' | '));
}

// Rescue reason: 5 unmet-food citizens take the plural.
s.hungerFlag = true; s.lastMonthStats.unmetFood = 5;
const rescue = deriveSupplyOffers(s).find((o) => o.kind === 'rescue');
ok('rescue citizens 5 plural',
  !!rescue && rescue.reasonAr.includes('الشهر الماضي 5 مواطنين'),
  rescue?.reasonAr.replace(/\n/g, ' | '));

// Old saved reasons rebuilt with the counted form too.
const old = sanitizeSupplyContractsOnHydrate([
  { id: 'old-supply', kind: 'supply', counterpartyCitizenId: owner.id,
    cubeId: cube.id, slot: 0, resource: 'flour', quantity: 10,
    unitPriceSilver: 5, escrowSilver: 50, compensationCapSilver: 10,
    createdMonth: 1, dueMonth: 2, status: 'promised',
    reasonAr: `عقد توريد: ${owner.name} يحتاج flour (عنده 3) والمخزن فيه 50` },
  { id: 'old-state', kind: 'state_supply', counterpartyCitizenId: owner.id,
    cubeId: cube.id, slot: 0, resource: 'bread', quantity: 10,
    unitPriceSilver: 5, escrowSilver: 50, compensationCapSilver: 10,
    createdMonth: 1, dueMonth: 2, status: 'promised',
    reasonAr: 'توريد دولة: مخزون bread 5 أقل من حاجة\nالمملكة وفائض عند فلان' },
  { id: 'old-rescue', kind: 'rescue', counterpartyCitizenId: owner.id,
    cubeId: cube.id, slot: 0, resource: 'bread', quantity: 10,
    unitPriceSilver: 5, escrowSilver: 50, compensationCapSilver: 10,
    createdMonth: 1, dueMonth: 2, status: 'promised',
    reasonAr: 'إنقاذ تحالف: غذاء غير ملبّى الشهر الماضي 5\nوفائض bread عند فلان' },
], new Set(s.citizens.map((c) => c.id)))!;
ok('old supply reason 3 plural',
  old[0].reasonAr.includes('عنده 3 وحدات')
    && old[0].reasonAr.includes('المخزن فيه 50 وحدة')
    && allShort(old[0].reasonAr),
  old[0].reasonAr.replace(/\n/g, ' | '));
ok('old state reason 5 plural',
  /مخزون \S+ 5 وحدات/.test(old[1].reasonAr) && allShort(old[1].reasonAr),
  old[1].reasonAr.replace(/\n/g, ' | '));
ok('old rescue reason 5 citizens plural',
  old[2].reasonAr.includes('الشهر الماضي 5 مواطنين')
    && allShort(old[2].reasonAr),
  old[2].reasonAr.replace(/\n/g, ' | '));

// Interdependence: 3 settled (5 delivered), 4 breached, 2 due.
const mkContract = (patch: Record<string, unknown>) => ({
  id: 'c', kind: 'supply', counterpartyCitizenId: owner.id,
  cubeId: cube.id, slot: 0, resource: 'bread', quantity: 10,
  deliveredQuantity: 0, unitPriceSilver: 5, escrowSilver: 50,
  compensationCapSilver: 10, createdMonth: 1, dueMonth: 2,
  status: 'promised', reasonAr: 'عقد توريد', ...patch,
});
s.supplyContracts = [
  mkContract({ id: 's1', status: 'settled', deliveredQuantity: 5 }),
  mkContract({ id: 's2', status: 'settled', resource: 'crops' }),
  mkContract({ id: 's3', status: 'settled', resource: 'crops' }),
  mkContract({ id: 'b1', status: 'breached', resource: 'crops' }),
  mkContract({ id: 'b2', status: 'breached', resource: 'crops' }),
  mkContract({ id: 'b3', status: 'breached', resource: 'crops' }),
  mkContract({ id: 'b4', status: 'breached', resource: 'crops' }),
  mkContract({ id: 'd1', status: 'delivered', deliveredQuantity: 4 }),
  mkContract({ id: 'd2', status: 'promised' }),
] as never;
const lines = deriveInterdependenceLines(s);
const joined = lines.join('\n');
ok('specialization total 5 plural',
  lines.some((l) => /: 5 وحدات$/.test(l)), joined.replace(/\n/g, ' | '));
ok('reputation counts counted form',
  joined.includes('خلصت 3 عقود من 7 عقود')
    && joined.includes('ما كملتش 4 عقود، قائمان 2 عقدان'),
  joined.replace(/\n/g, ' | '));
ok('delivered line counted form',
  joined.includes('سُلّم 4 وحدات من 10 وحدات'),
  joined.replace(/\n/g, ' | '));
ok('interdependence lines under 12 words', allShort(joined),
  joined.replace(/\n/g, ' | '));

// 60 ticks stay sound.
let t = createFreshGameState(1767225600000, 11, createSeededRng(11));
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `gold=${t.gold} pop=${t.population}`);

console.log(fail === 0 ? `v31696 OK ${pass}/${pass}` : `v31696 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
