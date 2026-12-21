// V3.1918 — player-market quantity refusals printed bare
// numbers («الكمية يجب أن تكون بين 20 و50 (مخزونك الحالي
// 50 وحد الإيداع اليومي 240)», «انشر 240 النهاردة»,
// «كتبت 300», «20 عرضاً نشطاً») while sibling lines in the
// same form name the counted noun («اليومي 240 وحدة»).
// Name units/offers via the V3.1689 counted-noun family.
// Display only; no market cap or frozen-economy number changed.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
import {
  parseListingQtyInput, validateListingForm,
} from '../src/net/worldMarket';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1918, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31918-market-form-bare-quantity-test.ts'"));

const base = {
  isOnline: true, busy: false, developerMarketBlocked: false,
  activeListings: 0, resource: 'wheat' as const, qty: 30,
  unitPriceSilver: 5, stock: 100,
};

// Qty over stock: both bounds, stock and daily cap named.
const overStock = validateListingForm({ ...base, qty: 90, stock: 50 }).join('\n');
ok('over stock bounds named',
  overStock.includes('الكمية بين 20 وحدة و50 وحدة'), overStock);
ok('over stock stock named',
  overStock.includes('مخزونك الحالي 50 وحدة'), overStock);
ok('over stock daily cap named',
  overStock.includes('حد الإيداع اليومي 240 وحدة'), overStock);
ok('over stock no bare bounds',
  !/بين \d+ و\d+/.test(overStock), overStock);

// Dual stock: oblique after «بين … و», nominative as subject.
const dualStock = validateListingForm({ ...base, qty: 30, stock: 2 }).join('\n');
ok('dual bound oblique', dualStock.includes('و2 وحدتين'), dualStock);
ok('dual stock nominative',
  dualStock.includes('مخزونك الحالي 2 وحدتان'), dualStock);

// Over daily cap: the publish-today amount is named too.
const overDay = validateListingForm({ ...base, qty: 300, stock: 400 }).join('\n');
ok('over day publish amount named',
  overDay.includes('انشر 240 وحدة النهاردة'), overDay);
ok('over day no bare publish amount',
  !/انشر \d+ النهاردة/.test(overDay), overDay);

// Max active listings counted as offers, both faces.
const maxed = validateListingForm({ ...base, activeListings: 20 }).join('\n');
ok('max listings offers counted',
  maxed.includes('الحد الأقصى 20 عرضًا نشطًا'), maxed);

// Typed-over-max: what was typed and what to publish, named.
const typed = parseListingQtyInput('300', 240).messageAr ?? '';
ok('typed amount named', typed.includes('كتبت 300 وحدة'), typed);
ok('typed publish amount named',
  typed.includes('انشر 240 وحدة النهاردة'), typed);
const typedDual = parseListingQtyInput('9', 2).messageAr ?? '';
ok('typed publish dual oblique',
  typedDual.includes('انشر 2 وحدتين النهاردة'), typedDual);

for (const face of [overStock, dualStock, overDay, maxed, typed, typedDual]) {
  for (const line of face.split('\n'))
    ok('line under 12 words', words(line) < 12, `${words(line)} ${line}`);
}

const src = readFileSync('src/net/worldMarket.ts', 'utf8');
for (const needle of [
  'كتبت ${qty}', 'انشر ${maxQty}', 'انشر ${MARKET_DEPOSIT_STOCK_PER_DAY}',
  '${MAX_LISTINGS_PER_KINGDOM} عرضاً', 'بين ${MARKET_DEPOSIT_MIN_GROSS} و${',
  'الحالي ${stock} وحد',
]) {
  ok(`no bare template ${needle}`, !src.includes(needle));
}
ok('offers counted via helper', src.includes('offersCountAr(MAX_LISTINGS_PER_KINGDOM)'));

let game = createFreshGameState(1_700_000_000_000, 1_700_000_000_000,
  undefined, true, undefined, true);
for (let i = 0; i < 60; i++) {
  game = gameReducer(game, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(game.gold) && game.population > 0,
  `gold=${game.gold} pop=${game.population}`);

console.log(fail === 0 ? `v31918 OK ${pass}/${pass}` : `v31918 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
