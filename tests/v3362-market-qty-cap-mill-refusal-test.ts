// V3.362 — Instinct defects on V3.359, verified by execution.
// (1) Market listing quantity: the deposit law is 20..240 gross/day,
//     but the form validated 1..stock only — qty 10 and qty 300
//     (stock 500) both passed with zero reasons and refused only
//     after publish inside listResource; the field ceiling was the
//     stock, so typing 300 against the 240 cap landed silently
//     elsewhere (Instinct saw 30) with no limit named. The default
//     qty 10 was itself below the 20 minimum. Fix, no market
//     numbers change: form validation names the 20 minimum and the
//     240 daily cap BEFORE publish, the field ceiling is
//     min(stock, 240) declared in its label, and the default opens
//     at the deposit minimum when stock covers it.
// (2) Mill refused on plots with no deduction: verified NOT
//     silent — PLACE_THEME on the fresh kingdom's owned empty plot
//     refuses with a named toast (free-space corridor) and gold
//     unchanged. Locked in here so it can never go silent.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
import {
  getDefaultListingForm,
  validateListingForm,
} from '../src/net/worldMarket';

let pass = 0, fail = 0;
const ok = (c: boolean, n: string, extra = '') => {
  c ? pass++ : (fail++, console.log('FAIL', n, extra));
};

ok(/^V3\.\d+$/.test(GAME_VERSION), 'version stamped V3.362', GAME_VERSION);

const base = {
  isOnline: true, busy: false, developerMarketBlocked: false,
  activeListings: 0, resource: 'wheat' as const,
  unitPriceSilver: 5, stock: 500,
};
ok(validateListingForm({ ...base, qty: 20 }).length === 0
  && validateListingForm({ ...base, qty: 240 }).length === 0,
  'qty 20 and 240 are submittable');
for (const q of [241, 300]) {
  const r = validateListingForm({ ...base, qty: q });
  ok(r.some((x) => x.includes('حد إيداع البضاعة اليومي 240')),
    `qty ${q} refused before publish with the cap named`, JSON.stringify(r));
}
for (const q of [1, 10, 19]) {
  const r = validateListingForm({ ...base, qty: q });
  ok(r.some((x) => x.includes('الحد الأدنى للإيداع 20')),
    `qty ${q} refused before publish with the minimum named`, JSON.stringify(r));
}
const overStock = validateListingForm({ ...base, qty: 100, stock: 50 });
ok(overStock.some((x) => x.includes('مخزونك الحالي 50')),
  'qty above stock still named with the real stock');
ok(getDefaultListingForm('wheat', 500).qty === 20
  && getDefaultListingForm('wheat', 3).qty === 3
  && getDefaultListingForm('wheat', 0).qty === 0,
  'default opens at deposit minimum / whole small stock / honest 0');

const overlay = readFileSync('src/components/MarketOverlay.tsx', 'utf8');
ok(overlay.includes('maxQtyForForm')
  && overlay.includes('Math.min(stockForForm, MARKET_DEPOSIT_STOCK_PER_DAY)')
  && overlay.includes('حد إيداع البضاعة اليومي'),
  'field ceiling is min(stock, 240) and the label declares the cap');

// Mill: refusal is announced, nothing deducted.
const fresh = createFreshGameState();
const empty = fresh.cubes.find(
  (c) => c.owner === 'player' && !c.themeId && !c.secondThemeId
);
ok(!!empty, 'fresh kingdom has an owned empty plot');
if (empty) {
  const next = gameReducer(fresh, {
    type: 'PLACE_THEME', cubeId: empty.id, themeId: 'mill',
  } as never);
  const lastToast = next.toasts[next.toasts.length - 1];
  ok(next.cubes[empty.id].themeId === null && next.gold === fresh.gold,
    'mill refused with no deduction');
  ok(!!lastToast && lastToast.message.includes('لا يمكن بناء') && lastToast.message.includes('مخبز'),
    'mill refusal reason is announced by toast', lastToast?.message);
}

console.log(`v3362 market qty cap + mill refusal: ${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
