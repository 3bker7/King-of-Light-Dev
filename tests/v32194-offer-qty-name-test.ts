// V3.2194 — offered-quantity input programmatic name.
// Team research on V3.2193: the quantity <input> in the
// new-listing form (MarketOverlay.tsx) had no aria-label
// and no id, and its visible <label> had no htmlFor, so a
// screen reader heard an unnamed text field. The label
// carries dynamic bounds (min/max, stock, daily deposit
// cap) a short aria-label would hide, and linking it as
// the name would merge 18 words past the under-12 law.
// Fix per team research: short aria-label mirroring the
// resource select, plus aria-describedby pointing at the
// real visible label so every bound reaches the reader
// from its single source. No other change.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2194', Number(GAME_VERSION.replace('V3.', '')) >= 2194, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32194-offer-qty-name-test.ts'"));
const market = readFileSync(
  'src/components/MarketOverlay.tsx', 'utf8');
const at = market.indexOf('الكمية (من');
ok('quantity label found', at >= 0);
const label = market.slice(
  market.lastIndexOf('<label', at), at + 400);
ok('label carries description id',
  label.includes('id="market-offer-qty-label"'), label);
ok('label dynamic bounds stand',
  label.includes('MARKET_DEPOSIT_MIN_GROSS') &&
  label.includes('maxQtyForForm'));
ok('label stock and deposit lines stand',
  label.includes('مخزونك') &&
  label.includes('وحد إيداع البضاعة اليومي') &&
  label.includes('MARKET_DEPOSIT_STOCK_PER_DAY'));
const inputAt = market.indexOf('value={formQtyText');
const input = market.slice(
  market.lastIndexOf('<input', inputAt), inputAt + 600);
ok('quantity input named for its form purpose',
  input.includes('aria-label="الكمية المعروضة للبيع"'), input);
ok('quantity input described by real label',
  input.includes(
    'aria-describedby="market-offer-qty-label"'), input);
ok('description id unique in market overlay',
  (market.match(/id="market-offer-qty-label"/g) || [])
    .length === 1);
ok('input type and value stand',
  input.includes('type="text"') &&
  input.includes('inputMode="numeric"') &&
  input.includes('formQtyText ?? String(formQty)'));
ok('input handler stands',
  input.includes('parseListingQtyInput(') &&
  input.includes('setFormQty(parsed.qty)'));
ok('input touch target 44px stands',
  input.includes('min-h-11'));
const app = readFileSync('src/App.tsx', 'utf8');
ok('market overlay mounted once',
  (app.match(/<MarketOverlay\n/g) || []).length === 1);
// Tutorial: glow scans aria-label only; this input gains
// none, and typing latches nothing (market-used finishes
// only on selecting a real offer).
const tutorial = readFileSync('src/game/tutorial.ts', 'utf8');
ok('no glow target in quantity name',
  !tutorial.includes('الكمية المعروضة للبيع') &&
  !'الكمية المعروضة للبيع'.includes('اضغط عرض'));
ok('quantity input latches no -used flag',
  !input.includes('-used'));
// Geometry 390x844 from proven classes: market panel
// w-full capped 600, max-h 85dvh.
ok('390x844 panel width inside screen',
  market.includes('max-w-[600px]') && 390 < 600);
ok('390x844 panel height inside screen',
  market.includes('max-h-[85dvh]') &&
  Math.floor(844 * 0.85) < 844);
const { createFreshGameState, gameReducer } =
  await import('../src/game/gameState');
let s: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  s = gameReducer(s, { type: 'TICK', now: 1_700_000_000_000 + i * 1000 });
ok('60 ticks sound', !!s && typeof s.gold === 'number' &&
  s.satisfaction >= 0 && s.satisfaction <= 100 &&
  s.population === s.citizens.length);
console.log(`\n${pass}/${pass + fail}`);
if (fail) process.exit(1);
