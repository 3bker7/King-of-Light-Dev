// V3.829 — supply offers/contracts in the advisor showed the raw
// English resource key on the player's face («يحتاج crops») and the
// offer line's \n breaks were swallowed (no whitespace-pre-line), so
// reason + quantity + escrow + cap read as one line past 12 words —
// against احمد's 2026-12-17 law (details in full must not reach 12
// words) and the Arabic-face rule. Resource names are Arabic now
// (unknown declared, never the raw key), each fact is its own short
// visual line, the advisor preserves the breaks, and old saved
// contract reasons are rebuilt on hydrate.
import { readFileSync } from 'node:fs';
import { createFreshGameState } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import {
  deriveSupplyOffers, sanitizeSupplyContractsOnHydrate,
  supplyResourceNameAr,
} from '../src/game/supplyContracts';

let pass = 0; let fail = 0;
const check = (n: string, c: boolean, d = '') => {
  if (c) { pass++; console.log('ok -', n); } else { fail++; console.log('FAIL -', n, d); }
};
const words = (line: string) => line.split(/\s+/).filter(Boolean).length;
const allShort = (text: string) =>
  text.split('\n').every((l) => words(l) < 12);

// 1) Real offers from a real private shop shortage/surplus/seat.
const s = createFreshGameState(1767225600000, 11, createSeededRng(11));
const owner = s.citizens[0]; const worker = s.citizens[1];
owner.wealth = 500; worker.wealth = 10;
const cube = s.cubes.find((c) => c.owner === 'player' && !c.themeId)!;
cube.themeId = 'shop'; cube.privateOwnerId = owner.id;
const emptyStore = Object.fromEntries(
  ['seeds','wheat','flour','bread','cotton','flax','cloth','clothes','hide','leather','shoes','tools','meal','drink','fish','crops','fruit','lamb','beef']
    .map((k) => [k, 0]));
s.chains.stores[`${cube.id}:0`] = { ...emptyStore, crops: 0, bread: 30 } as never;
s.warehouse.crops = 50; s.warehouse.bread = 0;
s.hungerFlag = true; s.lastMonthStats.unmetFood = 12;
s.privateAds = [{ id: 'ad-test', ownerId: owner.id, cubeId: cube.id, themeId: 'shop', wage: 12, filledBy: worker.id }];

const offers = deriveSupplyOffers(s);
check('offers derived', offers.length >= 3, String(offers.length));
for (const o of offers) {
  check(`${o.kind} reason lines under 12 words`, allShort(o.reasonAr),
    o.reasonAr.replace(/\n/g, ' | '));
  check(`${o.kind} offer lines under 12 words`, allShort(o.lineAr),
    o.lineAr.replace(/\n/g, ' | '));
  check(`${o.kind} no raw resource key on face`,
    !new RegExp(`\\b${o.resource}\\b`).test(o.lineAr), o.lineAr);
}
check('supply reason names the good in Arabic',
  offers.some((o) => o.kind === 'supply' && o.reasonAr.includes('الخضروات')));
check('meal/drink named, unknown declared',
  supplyResourceNameAr('meal') === 'وجبة'
  && supplyResourceNameAr('drink') === 'مشروب'
  && supplyResourceNameAr('nope' as never) === 'سلعة غير معروفة');

// 2) Old saved contract reasons rebuilt: raw key gone, lines short.
const old = sanitizeSupplyContractsOnHydrate([
  { id: 'old-supply', kind: 'supply', counterpartyCitizenId: owner.id,
    cubeId: cube.id, slot: 0, resource: 'flour', quantity: 10,
    unitPriceSilver: 5, escrowSilver: 50, compensationCapSilver: 10,
    createdMonth: 1, dueMonth: 2, status: 'promised',
    reasonAr: `عقد توريد: ${owner.name} يحتاج flour (عنده 0) والمخزن فيه 50` },
  { id: 'old-labor', kind: 'labor_shift', counterpartyCitizenId: owner.id,
    cubeId: cube.id, slot: 0, resource: 'bread', quantity: 1,
    unitPriceSilver: 12, escrowSilver: 12, compensationCapSilver: 2,
    createdMonth: 1, dueMonth: 2, status: 'promised',
    reasonAr: `اتفاق عمل: علاوة بقاء مقعد ${worker.name} عند ${owner.name} (أجر 12 ذهب)` },
], new Set(s.citizens.map((c) => c.id)))!;
check('old supply reason rebuilt Arabic + short',
  old[0].reasonAr.includes('الدقيق') && !old[0].reasonAr.includes('flour')
  && allShort(old[0].reasonAr), old[0].reasonAr.replace(/\n/g, ' | '));
check('old labor reason rebuilt short lines', allShort(old[1].reasonAr),
  old[1].reasonAr.replace(/\n/g, ' | '));

// 3) Advisor preserves offer/contract breaks; contract facts split.
const panel = readFileSync(
  new URL('../src/components/AdvisorOverlay.tsx', import.meta.url), 'utf8');
const offerRender = panel.slice(panel.indexOf('{offer.lineAr}') - 200,
  panel.indexOf('{offer.lineAr}'));
check('advisor preserves offer line breaks',
  offerRender.includes('whitespace-pre-line'), offerRender);
check('contract reason + facts are separate block lines',
  panel.includes('whitespace-pre-line block">{c.reasonAr}')
  && !panel.includes('{c.reasonAr} — سُلّم'));

console.log(fail === 0 ? `v3829 OK ${pass}/${pass}` : `v3829 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
