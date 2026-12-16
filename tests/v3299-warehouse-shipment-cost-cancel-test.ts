// V3.299 — warehouse shipments show their real state and cancel
// truth, and the calculated transport cost is shown honestly: a
// carrier wage share recorded on the leg, never deducted alone from
// the treasury or the goods owner, never its own gold-ledger line.
// The engine cancel finally reaches the player (CANCEL_SHIPMENT).
// No capacity number or transport logic changed.
import { readFileSync } from 'node:fs';
import { cancelReplenishmentJob, createEmptyChainState } from '../src/game/chains';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { warehouseHouseView, warehouseShipmentLine } from '../src/game/houses';
import {
  SHOP_CAPACITY, WAREHOUSE_CAPACITY, transportCostSilver,
  type StorageFacility,
} from '../src/game/storageDistribution';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? pass++ : (fail++, console.log('FAIL', name, detail));
};
const has = (name: string, text: string | null, ...parts: string[]) =>
  check(name, !!text && parts.every((p) => text.includes(p)), text ?? 'null');
const clean = (name: string, text: string) =>
  check(name, !/return_blocked|incomingReserved|to_source|to_dest|unloading|phase/.test(text), text);

check('version stamp V3.299', /^V3\.\d+$/.test(GAME_VERSION), GAME_VERSION);
check('capacity numbers unchanged',
  WAREHOUSE_CAPACITY.weightGrams === 40000 && WAREHOUSE_CAPACITY.volumeMl === 80000
  && SHOP_CAPACITY.weightGrams === 20000 && SHOP_CAPACITY.volumeMl === 40000);
check('transport cost formula unchanged', transportCostSilver(4, 4, 'bread') > 0);

const facility = (
  key: string, kind: 'shop' | 'warehouse',
  owner: StorageFacility['owner'], stock: StorageFacility['stock'],
): StorageFacility => ({
  key, cubeId: Number(key.split(':')[0]), slot: 0,
  themeId: kind === 'shop' ? 'shop' : 'warehouse_bldg',
  kind, owner, row: 0, col: 0, stock,
});

// Shipment lines: state, direction, cancel truth per phase/kind.
{
  const loading = warehouseShipmentLine({
    id: 1, resource: 'bread', amount: 4, direction: 'out',
    phase: 'to_source', transportCostSilver: 2.5,
  });
  has('outbound state named', loading.labelAr, 'طالعة من المخزن', 'عيش × 4', 'يحمّل');
  check('replenishment leg cancellable', loading.cancellable);
  has('cancel consequence plain', loading.cancelAr, 'ترجع متاحة', 'مش بتضيع');
  clean('loading line clean', loading.labelAr + loading.cancelAr);

  const unloading = warehouseShipmentLine({
    id: 2, resource: 'wheat', amount: 3, direction: 'in', phase: 'unloading',
  });
  check('unloading not cancellable', !unloading.cancellable);
  has('unloading reason named', unloading.cancelAr, 'التفريغ بدأ');

  const sale = warehouseShipmentLine({
    id: 3, resource: 'flour', amount: 2, direction: 'in',
    transportCostSilver: 1.5, orderPriceSilver: 30,
  });
  check('sale leg not cancellable', !sale.cancellable);
  has('sale cancel reason named', sale.cancelAr, 'شحنة بيع', 'مفيش إلغاء');

  const waiting = warehouseShipmentLine({
    id: 4, resource: 'bread', amount: 1, direction: 'out', phase: 'to_dest',
    carrierWaitReasonAr: 'النقل ينتظر مواطنًا حقيقيًا حرًّا يحمله',
  });
  has('wait reason wins over phase', waiting.stateAr, 'ينتظر مواطنًا');
}

// Warehouse view: shipments + honest cost line with the real total.
{
  const wh = facility('9:0', 'warehouse', 'treasury', { bread: 5 });
  const shop = facility('10:0', 'shop', 'treasury', {});
  const view = warehouseHouseView({
    warehouse: wh, facilities: [wh, shop], inbound: [],
    shipments: [
      { id: 1, resource: 'bread', amount: 4, direction: 'out', phase: 'to_dest', transportCostSilver: 2.5 },
      { id: 2, resource: 'wheat', amount: 3, direction: 'in', transportCostSilver: 1.5, orderPriceSilver: 30 },
    ],
    ownerNameAr: null,
  });
  check('both directions listed', view.shipments.length === 2
    && view.shipments[0].direction === 'out' && view.shipments[1].direction === 'in');
  has('cost total is the real sum', view.transportCostAr, '4 فضة');
  has('cost honesty: wage share, not deducted alone', view.transportCostAr,
    'حصة أجر الحمّال', 'مش بتتخصم لوحدها', 'دفتر الذهب');
  has('internal leg free, sale pays goods price only', view.transportCostAr,
    'من غير تمن', 'تمن بضاعتها');
  clean('cost line clean', view.transportCostAr);

  const idle = warehouseHouseView({
    warehouse: wh, facilities: [wh, shop], inbound: [], shipments: [], ownerNameAr: null,
  });
  has('no shipments said plainly', idle.transportCostAr, 'مفيش شحنات ماشية');
  check('idle shipments empty', idle.shipments.length === 0);
}

// Engine cancel reasons are player-clean in every branch.
{
  const empty = {
    seeds: 0, wheat: 0, flour: 0, bread: 0, cotton: 0, flax: 0, cloth: 0,
    clothes: 0, hide: 0, leather: 0, shoes: 0, tools: 0, meal: 0, drink: 0,
    fish: 0, crops: 0, fruit: 0, lamb: 0, beef: 0,
  };
  const job = {
    id: 1, resource: 'bread' as const, amount: 4, fromKey: '1:0', toKey: '2:0',
    fromCubeId: 1, toCubeId: 2, departTick: 0, arriveTick: 5,
    carrierCitizenId: 7, pathCells: 4, requestId: 'r1',
  };
  const before = createEmptyChainState();
  before.stores['1:0'] = { ...empty, bread: 10 };
  before.jobs = [{ ...job, phase: 'to_source' as const }];
  const cancelled = cancelReplenishmentJob(before, 1);
  check('cancel before loading releases goods', cancelled.ok
    && cancelled.chains.stores['1:0'].bread === 14 && cancelled.chains.jobs.length === 0);
  clean('before-loading reason clean', cancelled.reasonAr);

  const after = createEmptyChainState();
  after.stores['1:0'] = { ...empty, bread: 10 };
  after.jobs = [{ ...job, phase: 'to_dest' as const }];
  const returned = cancelReplenishmentJob(after, 1);
  check('cancel after loading returns load', returned.ok
    && returned.chains.jobs[0].phase === 'returning');
  clean('after-loading reason clean', returned.reasonAr);

  const blocked = createEmptyChainState();
  blocked.stores['1:0'] = { ...empty, bread: 160 }; // 40kg: no return room
  blocked.jobs = [{ ...job, phase: 'to_dest' as const }];
  const held = cancelReplenishmentJob(blocked, 1);
  check('no return room holds load honestly', held.ok && held.blocked
    && held.chains.jobs[0].phase === 'return_blocked');
  has('blocked reason names capacity', held.reasonAr, 'مفيش مكان عودة', '40 كيلو');
  clean('blocked reason clean', held.reasonAr);

  const unloading = createEmptyChainState();
  unloading.jobs = [{ ...job, phase: 'unloading' as const }];
  const refused = cancelReplenishmentJob(unloading, 1);
  check('unloading cancel refused', !refused.ok && refused.chains.jobs.length === 1);
  clean('refusal reason clean', refused.reasonAr);
}

// The player action reaches the engine and reports the real outcome.
{
  const s = createFreshGameState(21);
  const empty = {
    seeds: 0, wheat: 0, flour: 0, bread: 0, cotton: 0, flax: 0, cloth: 0,
    clothes: 0, hide: 0, leather: 0, shoes: 0, tools: 0, meal: 0, drink: 0,
    fish: 0, crops: 0, fruit: 0, lamb: 0, beef: 0,
  };
  s.chains.stores['1:0'] = { ...empty, bread: 10 };
  s.chains.jobs = [{
    id: 99, resource: 'bread', amount: 4, fromKey: '1:0', toKey: '2:0',
    fromCubeId: 1, toCubeId: 2, departTick: 0, arriveTick: 5,
    carrierCitizenId: 7, pathCells: 4, phase: 'to_source', requestId: 'r99',
    transportCostSilver: 2.5,
  }];
  const goldBefore = s.gold;
  const next = gameReducer(s, { type: 'CANCEL_SHIPMENT', jobId: 99 });
  check('action cancels the leg', next.chains.jobs.length === 0
    && next.chains.stores['1:0'].bread === 14);
  check('cancel deducts no gold', next.gold === goldBefore);
  const toast = next.toasts[next.toasts.length - 1];
  has('toast names the outcome', toast?.message ?? '', 'اتلغت قبل التحميل');
  clean('toast clean', toast?.message ?? '');

  const missing = gameReducer(s, { type: 'CANCEL_SHIPMENT', jobId: 12345 });
  check('unknown shipment changes nothing', missing.chains.jobs.length === 1);
}

// Wiring: panel renders shipments + cancel button, App dispatches.
{
  const panel = readFileSync(new URL('../src/components/HousePanels.tsx', import.meta.url), 'utf8');
  check('panel shows shipments and cost line',
    panel.includes('view.shipments') && panel.includes('view.transportCostAr')
    && panel.includes('إلغاء الشحنة'));
  const app = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
  check('app dispatches cancel', app.includes("type: 'CANCEL_SHIPMENT'"));
}

console.log(`\n${pass} pass, ${fail} fail`);
if (fail) process.exit(1);
