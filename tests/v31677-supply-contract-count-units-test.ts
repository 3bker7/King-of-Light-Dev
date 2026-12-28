// V3.1677 — supply-contract counts printed bare: the offer reason
// («عنده 0» / «المخزن فيه 50» / «مخزون الخضروات 5»), the offer
// quantity line, the specialization delivery totals, the contract
// reputation counts and the delivered/quantity line all ended in
// naked numbers while neighbouring faces name «وحدة» / «عقدًا».
// Name every unit. Display only, no economy number changed.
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

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1677, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31677-supply-contract-count-units-test.ts'"));

// Real offers from a real private shop shortage/surplus (v3829 setup).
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
ok('supply offer derived', !!supply, offers.map((o) => o.kind).join(','));
ok('supply reason names units',
  !!supply && /عنده \d+ وحد(?:ة|تان|ات)/.test(supply.reasonAr)
    && /المخزن فيه \d+ وحد(?:ة|تان|ات)/.test(supply.reasonAr),
  supply?.reasonAr.replace(/\n/g, ' | '));
ok('offer quantity line names unit',
  !!supply && /^\d+ وحد(?:ة|تان|ات) × /.test(supply.lineAr.split('\n')[3] ?? ''),
  supply?.lineAr.replace(/\n/g, ' | '));
const stateSupply = offers.find((o) => o.kind === 'state_supply');
ok('state-supply offer derived', !!stateSupply,
  offers.map((o) => o.kind).join(','));
ok('state-supply stock names unit',
  !!stateSupply && /مخزون \S+ \d+ وحد(?:ة|تان|ات)/.test(stateSupply.reasonAr),
  stateSupply?.reasonAr.replace(/\n/g, ' | '));
for (const o of offers) {
  ok(`${o.kind} lines under 12 words`,
    allShort(o.reasonAr) && allShort(o.lineAr),
    o.lineAr.replace(/\n/g, ' | '));
}

// Old saved reasons rebuilt with units too.
const old = sanitizeSupplyContractsOnHydrate([
  { id: 'old-supply', kind: 'supply', counterpartyCitizenId: owner.id,
    cubeId: cube.id, slot: 0, resource: 'flour', quantity: 10,
    unitPriceSilver: 5, escrowSilver: 50, compensationCapSilver: 10,
    createdMonth: 1, dueMonth: 2, status: 'promised',
    reasonAr: `عقد توريد: ${owner.name} يحتاج flour (عنده 0) والمخزن فيه 50` },
  { id: 'old-state', kind: 'state_supply', counterpartyCitizenId: owner.id,
    cubeId: cube.id, slot: 0, resource: 'bread', quantity: 10,
    unitPriceSilver: 5, escrowSilver: 50, compensationCapSilver: 10,
    createdMonth: 1, dueMonth: 2, status: 'promised',
    reasonAr: 'توريد دولة: مخزون bread 5 أقل من حاجة\nالمملكة وفائض عند فلان' },
], new Set(s.citizens.map((c) => c.id)))!;
ok('old supply reason rebuilt with units',
  /عنده 0 وحدة/.test(old[0].reasonAr)
    && /المخزن فيه 50 وحدة/.test(old[0].reasonAr)
    && allShort(old[0].reasonAr),
  old[0].reasonAr.replace(/\n/g, ' | '));
ok('old state reason rebuilt with unit',
  /مخزون \S+ 5 وحدات/.test(old[1].reasonAr) && allShort(old[1].reasonAr),
  old[1].reasonAr.replace(/\n/g, ' | '));

// Interdependence lines: specialization totals, reputation, delivered.
const mkContract = (patch: Record<string, unknown>) => ({
  id: 'c', kind: 'supply', counterpartyCitizenId: owner.id,
  cubeId: cube.id, slot: 0, resource: 'bread', quantity: 10,
  deliveredQuantity: 0, unitPriceSilver: 5, escrowSilver: 50,
  compensationCapSilver: 10, createdMonth: 1, dueMonth: 2,
  status: 'promised', reasonAr: 'عقد توريد', ...patch,
});
s.supplyContracts = [
  mkContract({ id: 'settled', status: 'settled', deliveredQuantity: 10 }),
  mkContract({ id: 'breached', status: 'breached', resource: 'crops' }),
  mkContract({ id: 'due', status: 'delivered', deliveredQuantity: 4 }),
] as never;
const lines = deriveInterdependenceLines(s);
const joined = lines.join('\n');
ok('specialization total names unit',
  lines.some((l) => /: 10 وحدات$/.test(l)), joined.replace(/\n/g, ' | '));
ok('reputation counts name contracts',
  /خلصت 1 عقد من 2 عقدين/.test(joined)
    && /ما كملتش 1 عقد/.test(joined)
    && /قائم 1 عقد/.test(joined),
  joined.replace(/\n/g, ' | '));
ok('delivered line names units',
  joined.includes('سُلّم 4 وحدات من 10 وحدات'),
  joined.replace(/\n/g, ' | '));
ok('interdependence lines under 12 words', allShort(joined),
  joined.replace(/\n/g, ' | '));

// Advisor contract-card twin names units too.
const panel = readFileSync('src/components/AdvisorOverlay.tsx', 'utf8');
ok('advisor delivered line names units',
  panel.includes('سُلّم {unitsCountAr(c.deliveredQuantity)} من {unitsObjectCountAr(c.quantity)}')
    && !panel.includes('سُلّم {c.deliveredQuantity}/{c.quantity}'),
  'advisor twin still bare');

// 60 ticks stay sound.
let t = createFreshGameState(1767225600000, 11, createSeededRng(11));
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `gold=${t.gold} pop=${t.population}`);

console.log(fail === 0 ? `v31677 OK ${pass}/${pass}` : `v31677 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
