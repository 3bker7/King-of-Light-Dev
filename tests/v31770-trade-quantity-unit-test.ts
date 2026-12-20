// V3.1770 — trade quantity faces named the resource but not
// its unit («استرداد 5 قمح», «تم شراء 2 خبز», alert buy hint,
// partial-acceptance sale), while the away line for the same
// event already named «وحدات». Every trade quantity now names
// its unit with the counted-noun form for its position.
// Display only.
import { readFileSync } from 'node:fs';
import { alertRoutes, type BuildingAlert } from '../src/game/buildingAlerts';
import { createInitialPrices } from '../src/game/constants';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import {
  executeCrossOwnerStorageSale, type StorageFacility,
} from '../src/game/storageDistribution';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
const linesUnder12 = (s: string) =>
  s.split('\n').every((l) => words(l) < 12);

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1770, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31770-trade-quantity-unit-test.ts'"));

// Alert instant-buy hint, every counted-noun band.
const alert: BuildingAlert = {
  cubeId: 7, slot: 0, themeId: 'wheat_farm', kind: 'shortage',
  titleAr: 'x', detailAr: 'x', remedyAr: 'x',
  missingResource: 'wheat', missingQty: 2,
};
for (const [qty, face] of [
  [1, 'شراء 1 وحدة قمح'], [2, 'شراء 2 وحدتين قمح'],
  [3, 'شراء 3 وحدات قمح'], [11, 'شراء 11 وحدة قمح'],
] as const) {
  const hint = alertRoutes({ ...alert, missingQty: qty }, 2)
    .find((r) => r.id === 'bourse')?.hintAr ?? '';
  ok(`alert buy hint names unit qty ${qty}`,
    hint.includes(face) && linesUnder12(hint), hint);
}

// Market reserve + purchase toasts, behaviourally.
const T = Date.UTC(2026, 11, 16, 12);
const base: any = createFreshGameState(T, 11, createSeededRng(11));
for (const [qty, face] of [
  [1, 'تم عرض 1 وحدة القمح'], [2, 'تم عرض 2 وحدتين القمح'],
  [3, 'تم عرض 3 وحدات القمح'], [11, 'تم عرض 11 وحدة القمح'],
] as const) {
  const stocked: any = {
    ...base, toasts: [],
    warehouse: { ...base.warehouse, wheat: 20 },
  };
  const next: any = gameReducer(stocked, {
    type: 'RESERVE_MARKET_LISTING', resource: 'wheat', qty,
    receiptId: `v31770-reserve-${qty}`,
  } as any);
  const toast = next.toasts.map((t: any) => t.message).join('\n');
  ok(`reserve toast names unit qty ${qty}`,
    toast.includes(face) && linesUnder12(toast), toast);
}
for (const [qty, face] of [
  [1, 'تم شراء 1 وحدة القمح'], [2, 'تم شراء 2 وحدتين القمح'],
  [3, 'تم شراء 3 وحدات القمح'], [11, 'تم شراء 11 وحدة القمح'],
] as const) {
  const rich: any = { ...base, gold: 100, treasurySilver: 0, toasts: [] };
  const next: any = gameReducer(rich, {
    type: 'APPLY_MARKET_PURCHASE', resource: 'wheat', qty,
    buyerPaysSilver: 25, sellerNameAr: 'مملكة مجاورة',
  } as any);
  const toast = next.toasts.map((t: any) => t.message).join('\n');
  ok(`purchase toast names unit qty ${qty}`,
    toast.includes(face) && linesUnder12(toast), toast);
}

// Partial-acceptance sale reason, behaviourally (room for 2 / 4).
const shop = (
  key: string, owner: 'treasury' | number,
  stock: StorageFacility['stock'], col: number,
): StorageFacility => ({
  key, cubeId: Number(key.split(':')[0]), slot: 0, themeId: 'shop',
  kind: 'shop', owner, row: 0, col, stock,
});
for (const [buyerBread, qty, face] of [
  [42, 3, 'بيع 2 وحدتين من 3 وحدات عيش'],
  [40, 10, 'بيع 4 وحدات من 10 وحدات عيش'],
] as const) {
  const sale = executeCrossOwnerStorageSale({
    seller: shop('2:0', 77, { bread: 20 }, 0),
    buyer: shop('3:0', 'treasury', { bread: buyerBread }, 2),
    good: 'bread', qty, prices: createInitialPrices(), pressure: {},
    buyerCashSilver: 100000, tick: 50, seq: 1,
    receiptId: `v31770-partial-${qty}`, prevReceipt: null,
    allowWarehouseDestination: false, buyerNetworkKeys: ['3:0'],
    buyerReserved: {}, executorOwner: 77,
  });
  ok(`partial sale names units qty ${qty}`,
    sale.ok && sale.reasonAr.includes(face)
      && linesUnder12(sale.reasonAr),
    sale.reasonAr);
}

// App.tsx market-return toasts live on the network path; pin
// their faces (object dual after استرداد, subject dual after عادت).
const app = readFileSync('src/App.tsx', 'utf8');
ok('expired-return toast names unit',
  app.includes('استرداد ${unitsObjectCountAr(item.qty)}'));
ok('cancel-return toast names unit',
  app.includes('واسترداد ${unitsObjectCountAr(res.returnedQty)}'));
ok('returned-subject toast names unit',
  app.includes('عادت ${unitsCountAr(item.qty)} ${STRINGS.resources[item.resource]} بعد انتهاء مدة العرض'));
ok('no bare trade quantity face left',
  !/استرداد \$\{(item\.qty|res\.returnedQty)\}/.test(app)
    && !app.includes('عادت ${item.qty}'));

let t: any = createFreshGameState(T, 11, createSeededRng(11));
for (let i = 0; i < 60; i++) {
  t = gameReducer(t, { type: 'TICK' }) as any;
}
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `${t.gold}/${t.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
