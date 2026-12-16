// V3.333 — bourse price/deal/source honesty: one view over the
// traded goods, today's volumes, the receipt book and the two
// purses a king's trade settles between. A buy's silver goes to the
// People's Palace and the goods land in the central warehouse with
// no named seller and no proven counterpart stock; a sell is paid
// by the palace fund and fills only in part when it is short; a buy
// stops at the storage room left and now says so; the engine gate
// reads the same effective level the panel opens on. No numbers
// changed.
import { readFileSync } from 'node:fs';
import { boursePriceDealSourceView } from '../src/game/bourseView';
import { executeTrade } from '../src/game/economy';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { GameState } from '../src/game/types';

let failures = 0;
function ok(cond: boolean, label: string, extra?: unknown): void {
  if (cond) console.log(`  ok — ${label}`);
  else { failures++; console.error(`  FAIL — ${label}`, extra ?? ''); }
}

ok(/^V3\.\d+$/.test(GAME_VERSION), `version stamped V3.333 (${GAME_VERSION})`);

const T0 = 1_700_000_000_000;
const fresh = createFreshGameState(T0, T0, undefined, true, undefined, true);
const view = boursePriceDealSourceView(fresh);
ok(view.titleAr === 'البورصة — سعر وصفقة ومصدر' &&
  view.resourceCount > 0 && view.level === 1 &&
  view.treasurySilver === Math.floor(fresh.gold) * 100 + Math.floor(fresh.treasurySilver ?? 0) &&
  view.palaceSilver === Math.floor(fresh.palaceOfPeople.gold) * 100 + Math.floor(fresh.palaceOfPeople.silver ?? 0),
  'fresh kingdom: goods, level and both purses read live', view);
ok(view.linesAr.join(' ').includes('من غير بائع مسمى ولا مخزون مقابل مثبت') &&
  view.linesAr.join(' ').includes('دي مش سوق اللاعبين'),
  'no named seller / no proven counterpart stock declared');
ok(view.linesAr.join(' ').includes('فضة الشراء بتروح لصندوق قصر الشعب') &&
  view.linesAr.join(' ').includes('البيع بيتنفذ جزئي على قد اللي معاه') &&
  view.linesAr.join(' ').includes('بيقف عند مكان التخزين الفاضي'),
  'palace source, partial sell and storage bound declared');
ok(view.linesAr.join(' ').includes('مفيش حد لحجم التداول') &&
  view.linesAr.join(' ').includes('مفيش رسم صفقة بيروح لصندوق المهام'),
  'no volume cap and zero mission fee declared');
const worldView = boursePriceDealSourceView(fresh, true);
ok(worldView.linesAr.join(' ').includes('آخر سعر عالم محفوظ') &&
  worldView.linesAr.join(' ').includes('مش بتسجل حجمها في بورصة العالم'),
  'world panel: last saved price, local settlement declared');

// Real engine, effective level: kingdom level still 1 but XP level
// 2 — the panel opens, and the trade must now execute instead of
// silently doing nothing.
const xpLevel2: GameState = {
  ...fresh,
  level: 1,
  personalGoal: fresh.personalGoal
    ? { ...fresh.personalGoal, level: 2 }
    : { level: 2, chosen: null, deferred: false, history: [], completed: 0 },
};
const beforeStock = xpLevel2.warehouse.crops ?? 0;
const bought = gameReducer(xpLevel2, {
  type: 'TRADE_RESOURCE', resource: 'crops', side: 'buy', quantity: 10,
});
ok((bought.warehouse.crops ?? 0) === beforeStock + 10 &&
  bought.dailyBought.crops === (xpLevel2.dailyBought.crops ?? 0) + 10 &&
  (bought.bourseReceipts?.totalDeals ?? 0) === (xpLevel2.bourseReceipts?.totalDeals ?? 0) + 1,
  'XP-level-2 king trades: stock, volume and receipt move', {
    stock: bought.warehouse.crops, deals: bought.bourseReceipts?.totalDeals,
  });
const buySilver = bought.bourseReceipts?.lastByResource.crops?.priceSilver ?? 0;
const treasuryDelta =
  (Math.floor(xpLevel2.gold) * 100 + (xpLevel2.treasurySilver ?? 0)) -
  (Math.floor(bought.gold) * 100 + (bought.treasurySilver ?? 0));
const palaceDelta =
  (Math.floor(bought.palaceOfPeople.gold) * 100 + (bought.palaceOfPeople.silver ?? 0)) -
  (Math.floor(xpLevel2.palaceOfPeople.gold) * 100 + (xpLevel2.palaceOfPeople.silver ?? 0));
ok(buySilver > 0 && Math.abs(treasuryDelta - buySilver) < 1 &&
  Math.abs(palaceDelta - buySilver) < 1,
  'buy silver leaves treasury and lands in palace exactly',
  { buySilver, treasuryDelta, palaceDelta });

// Level 1 both ways still refuses.
const refused = gameReducer(fresh, {
  type: 'TRADE_RESOURCE', resource: 'crops', side: 'buy', quantity: 10,
});
ok((refused.warehouse.crops ?? 0) === (fresh.warehouse.crops ?? 0),
  'level-1 king still cannot trade');

// Storage bound: explicit buy above the room left fills in part and
// the result names the request; a full store fills zero, named too.
const roomState: GameState = {
  ...xpLevel2,
  warehouse: { ...xpLevel2.warehouse, crops: 2995 },
};
const partial = gameReducer(roomState, {
  type: 'TRADE_RESOURCE', resource: 'crops', side: 'buy', quantity: 10,
});
ok((partial.warehouse.crops ?? 0) === 3000 &&
  partial.toasts.some((t) => t.message.includes('اشترى 5 من 10')),
  'storage-short buy fills 5 of 10 and says so',
  partial.toasts.map((t) => t.message));
const fullTrade = executeTrade(
  roomState.cubes, 1000, { ...roomState.warehouse, crops: 3000 },
  roomState.prices, {}, {}, 'crops', 'buy', 10, undefined, 1000
);
ok(fullTrade.tradedQty === 0 && fullTrade.requestedQty === 10 &&
  fullTrade.storageLimited,
  'full store: zero filled, request and storage limit named', fullTrade);

// Palace-short sell fills in part only.
const sellTrade = executeTrade(
  xpLevel2.cubes, 0, { ...xpLevel2.warehouse, crops: 100 },
  xpLevel2.prices, {}, {}, 'crops', 'sell', 100, undefined, 0.1
);
ok(sellTrade.tradedQty > 0 && sellTrade.tradedQty < 100 &&
  sellTrade.palaceLimited && !sellTrade.storageLimited,
  'palace-short sell fills in part, palace limit named', sellTrade);

// One minute of real ticks: invariant holds, view stays truthful.
let sim: GameState = fresh;
for (let i = 0; i < 60; i += 1) sim = gameReducer(sim, { type: 'TICK' });
const simView = boursePriceDealSourceView(sim);
ok(sim.population === sim.citizens.length && simView.linesAr.length === 6,
  '60 ticks keep population === citizens and the view truthful',
  { population: sim.population, citizens: sim.citizens.length });

// Wiring: panel reads the one view, caps buy by storage room, and
// shows palace gold+silver together.
const panel = readFileSync(new URL('../src/components/BoursePanel.tsx', import.meta.url), 'utf8');
ok(panel.includes('boursePriceDealSourceView(state, isWorldBourse)') &&
  panel.includes('bourseView.titleAr') && panel.includes('bourseView.linesAr.map'),
  'bourse panel reads the one view');
ok(panel.includes('getStorageHeadroom(state.cubes, state.warehouse, resource)') &&
  panel.includes('مكان تخزين السلعة دي مليان') &&
  panel.includes('(state.palaceOfPeople.silver ?? 0) / 100'),
  'buy capped by storage room; palace silver shown');

if (failures) { console.error(`${failures} failure(s)`); process.exit(1); }
console.log('v3333 bourse price/deal/source: all ok');
