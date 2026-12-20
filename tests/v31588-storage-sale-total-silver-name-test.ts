// V3.1588 — the cross-owner storage-sale refusal named the
// price+transport total as a raw silver count («المشتري لا يملك
// 2xx فضة» for one jewelry unit at its 220-silver base plus
// transport) although the total passes one gold, hiding the gold
// part, while market/bourse prices already name gold and silver.
// The refusal now names the total in gold/silver through
// formatSilverAr; under-gold stays silver.
import { readFileSync } from 'node:fs';
import { createInitialPrices } from '../src/game/constants';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { checkGrammar } from '../src/game/grammarGate';
import { formatSilverAr } from '../src/game/silver';
import {
  executeCrossOwnerStorageSale,
  type StorageFacility,
} from '../src/game/storageDistribution';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1588, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31588-storage-sale-total-silver-name-test.ts'"));

const shop = (key: string, owner: 'treasury' | number,
  stock: StorageFacility['stock'] = {}, row = 0, col = 0): StorageFacility => ({
  key, cubeId: Number(key.split(':')[0]), slot: 0, themeId: 'shop',
  kind: 'shop', owner, row, col, stock,
});
const prices = createInitialPrices();
ok('jewelry base passes gold', prices.jewelry === 220, String(prices.jewelry));

const broke = executeCrossOwnerStorageSale({
  seller: shop('2:0', 77, { jewelry: 2 }, 0, 0),
  buyer: shop('3:0', 'treasury', {}, 0, 2),
  good: 'jewelry', qty: 1, prices, pressure: {}, buyerCashSilver: 0,
  tick: 50, seq: 1, receiptId: 'x', prevReceipt: null,
  allowWarehouseDestination: false, buyerNetworkKeys: ['3:0'],
  buyerReserved: {}, executorOwner: 77,
});
ok('broke buyer refused, stock untouched',
  !broke.ok && broke.sellerStock.jewelry === 2, broke.reasonAr);
ok('refusal names gold part', /لا يملك \d+ ذهب/.test(broke.reasonAr),
  broke.reasonAr);
ok('refusal not raw silver count', !/لا يملك \d{3}/.test(broke.reasonAr),
  broke.reasonAr);
ok('refusal keeps price+transport note',
  broke.reasonAr.includes('(ثمن + نقل)'), broke.reasonAr);

const brokeBread = executeCrossOwnerStorageSale({
  seller: shop('2:0', 77, { bread: 10 }, 0, 0),
  buyer: shop('3:0', 'treasury', {}, 0, 2),
  good: 'bread', qty: 1, prices, pressure: {}, buyerCashSilver: 0,
  tick: 50, seq: 1, receiptId: 'x', prevReceipt: null,
  allowWarehouseDestination: false, buyerNetworkKeys: ['3:0'],
  buyerReserved: {}, executorOwner: 77,
});
ok('under-gold total stays silver',
  /لا يملك [\d.]+ فضة/.test(brokeBread.reasonAr)
    && !brokeBread.reasonAr.includes('ذهب'), brokeBread.reasonAr);

ok('half silver named by its half',
  formatSilverAr(250.5) === '2 ذهب و50.5 فضة', formatSilverAr(250.5));
for (const line of broke.reasonAr.split('\n')) {
  ok('grammar gate passes', checkGrammar(line).pass, line);
  ok('line under 12 words',
    line.split(/\s+/).filter(Boolean).length < 12, line);
}

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60-tick simulation sound', !!sim && Number.isFinite(sim.gold));

console.log(`\n==== V31588 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
