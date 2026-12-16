// V3.323 — materials required/missing/route honesty: one view in
// the material card declares the central-warehouse requirement,
// missing units and exact silver, a covered material has no
// missing quantity or purchase routes, the producer route only
// navigates, the bourse settles instantly to the palace with no
// named seller proven, a market request escrows and fulfils only
// from a real local private store, and an alliance request is
// recorded only awaiting the ally. No numbers changed.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { materialRequirementsView } from '../src/game/materialRequirements';
import { checkMaterialCosts } from '../src/game/production';

let n = 0;
let failed = 0;
const ok = (c: boolean, m: string) => {
  n++;
  if (!c) { failed++; console.log(`FAIL ${m}`); }
};

ok(/^V3\.\d+$/.test(GAME_VERSION), `version stamped V3.323 (${GAME_VERSION})`);

const T = Date.UTC(2026, 11, 15, 12);
const fresh = createFreshGameState(T, 11, createSeededRng(11));
const empty = { ...fresh.warehouse, wood: 0, stone: 0 };

// Level 2 missing: exact counts and silver from live prices.
const view = materialRequirementsView({
  themeId: 'bakery', level: 2, warehouse: empty,
  gold: 0.5, prices: fresh.prices, cubes: fresh.cubes,
});
ok(view.bindsNow && view.requiredTypes === 2 && view.coveredTypes === 0
  && view.missingTypes === 2 && view.missingUnits === 4,
  `missing counts (${view.coveredTypes}/${view.missingTypes}/${view.missingUnits})`);
ok(view.totalBuySilver === 40 && view.treasurySilver === 50
  && view.canAffordBuyAll,
  `exact silver incl treasury remainder (${view.totalBuySilver}/${view.treasurySilver})`);
ok(view.entries.every((e) => e.producer && e.fitsStorage),
  'producer and storage room read per entry');
ok(view.linesAr.some((l) => l.includes('مخزن المملكة المركزي بس')
  && l.includes('الوضع الناجح')), 'central warehouse + placement deduction declared');
ok(view.linesAr.some((l) => l.includes('مش بيبنيه ولا بيطلع الخامة فورًا')),
  'producer route navigation-only declared');
ok(view.linesAr.some((l) => l.includes('مفيش بائع أو مخزون مقابل مسمى مثبت')),
  'bourse counterparty limit declared');
ok(view.linesAr.some((l) => l.includes('مش سوق اللاعبين المشترك')
  && l.includes('مفيش تاريخ تسليم مضمون')), 'market request local/no-date declared');
ok(view.linesAr.some((l) => l.includes('مش بيتسجل من غير حليف')),
  'alliance no-ally declared');

// Covered: no missing quantity, no buy cost, no routes needed.
const covered = materialRequirementsView({
  themeId: 'bakery', level: 2,
  warehouse: { ...empty, wood: 5, stone: 2 },
  gold: 0, prices: fresh.prices, cubes: fresh.cubes,
});
ok(covered.missingTypes === 0 && covered.missingUnits === 0
  && covered.totalBuySilver === 0
  && covered.entries.every((e) => e.covered && e.missing === 0),
  'covered material has zero missing');
ok(covered.linesAr.some((l) => l.includes('مفيش ناقص ومفيش طرق شراء لازمة')),
  'covered no-routes declared');
ok(checkMaterialCosts({ ...empty, wood: 5, stone: 2 }, 'bakery', 2).ok,
  'engine material gate agrees covered');

// Level 1: explanatory, binds nothing.
const level1 = materialRequirementsView({
  themeId: 'bakery', level: 1, warehouse: empty,
  gold: fresh.gold, prices: fresh.prices, cubes: fresh.cubes,
});
ok(!level1.bindsNow
  && level1.linesAr.some((l) => l.includes('من المستوى 2 بس')
    && l.includes('مفيش خصم')),
  'level1 waived declared');
ok(checkMaterialCosts(empty, 'bakery', 1).ok
  && !checkMaterialCosts(empty, 'bakery', 2).ok,
  'engine gate waived level1, binding level2');

// Engine bourse route: treasury silver remainder pays, goods land.
const buyer = { ...fresh, level: 2, gold: 0, treasurySilver: 50, warehouse: empty };
const bought = gameReducer(buyer,
  { type: 'BUY_MATERIALS', items: { wood: 2 } });
ok(bought.warehouse.wood === 2 && bought.gold === 0
  && bought.treasurySilver === 34,
  `bourse buy settles exact silver (${bought.warehouse.wood}/${bought.treasurySilver})`);

// Engine market request: escrow held, no goods from thin air,
// cancel refunds whole.
const published = gameReducer(buyer, {
  type: 'PUBLISH_MATERIAL_REQUEST', channel: 'market',
  resource: 'wood', quantity: 2, alliedCount: 0,
});
const req = published.materialRequests?.[0];
ok(req?.status === 'open' && req.escrowSilver === 16
  && published.treasurySilver === 34 && published.warehouse.wood === 0,
  'market request escrows, delivers nothing without stock');
const cancelled = gameReducer(published,
  { type: 'CANCEL_MATERIAL_REQUEST', requestId: req!.id });
ok(cancelled.treasurySilver === 50
  && cancelled.materialRequests?.[0].status === 'cancelled',
  'market cancel refunds escrow whole');

// Engine alliance request: refused without ally, recorded with one.
const noAlly = gameReducer(buyer, {
  type: 'PUBLISH_MATERIAL_REQUEST', channel: 'alliance',
  resource: 'wood', quantity: 2, alliedCount: 0,
});
ok((noAlly.materialRequests ?? []).length === 0
  && noAlly.treasurySilver === 50,
  'alliance request refused without ally, nothing held');
const withAlly = gameReducer(buyer, {
  type: 'PUBLISH_MATERIAL_REQUEST', channel: 'alliance',
  resource: 'wood', quantity: 2, alliedCount: 1,
});
ok(withAlly.materialRequests?.[0].status === 'open'
  && withAlly.warehouse.wood === 0 && withAlly.treasurySilver === 34,
  'alliance request recorded only, escrow held, no delivery');

// UI: one view rendered; covered chip opens no routes; inspector
// passes requests/allies/cancel through like the build dock.
const card = readFileSync('src/components/MaterialRequirementsCard.tsx', 'utf8');
ok(card.includes('تفاصيل الخامات') && card.includes('<details')
  && card.includes('materialRequirementsView('),
  'material card rendered from the one view');
ok(card.includes('مفيش ناقص ولا طريق شراء لازم')
  && card.includes('{missingQty > 0 && ('),
  'covered chip opens no purchase routes');
ok(!card.includes('Math.max(1, needed - have)'),
  'covered material no longer invents missing 1');
const inspector = readFileSync('src/components/Inspector.tsx', 'utf8');
ok((inspector.match(/onCancelMaterialRequest=\{onCancelMaterialRequest\}/g) ?? []).length === 2
  && (inspector.match(/materialRequests=\{state\.materialRequests\}/g) ?? []).length === 2,
  'inspector material cards wired with requests and cancel');

console.log(`v3323 material required missing route: ${n - failed}/${n} passed`);
if (failed > 0) process.exit(1);
