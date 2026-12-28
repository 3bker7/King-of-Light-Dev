// V3.2195 — offered unit-price input programmatic name.
// Team research on V3.2194: the unit-price <input> in the
// new-listing form (MarketOverlay.tsx) had no aria-label
// and no id, and its visible <label> had no htmlFor, so a
// screen reader heard an unnamed number field. The label
// carries dynamic price bounds (min/max in silver) a
// short aria-label would hide. Fix mirroring V3.2194:
// short aria-label naming the visible head, plus
// aria-describedby pointing at the real visible label so
// both bounds reach the reader from their single source.
// No other change.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2195', Number(GAME_VERSION.replace('V3.', '')) >= 2195, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32195-offer-price-name-test.ts'"));
const market = readFileSync(
  'src/components/MarketOverlay.tsx', 'utf8');
const at = market.indexOf('سعر الوحدة بالفضة (من');
ok('price label found', at >= 0);
const label = market.slice(
  market.lastIndexOf('<label', at), at + 200);
ok('label carries description id',
  label.includes('id="market-offer-price-label"'), label);
ok('label dynamic bounds stand',
  label.includes('formatSilverAr(priceBounds.min)') &&
  label.includes('formatSilverAr(priceBounds.max)'));
const inputAt = market.indexOf('value={formPrice}');
const input = market.slice(
  market.lastIndexOf('<input', inputAt), inputAt + 700);
ok('price input named for its form purpose',
  input.includes('aria-label="سعر الوحدة بالفضة"'), input);
ok('price input described by real label',
  input.includes(
    'aria-describedby="market-offer-price-label"'), input);
ok('description id unique in market overlay',
  (market.match(/id="market-offer-price-label"/g) || [])
    .length === 1);
ok('input type bounds and value stand',
  input.includes('type="number"') &&
  input.includes('min={priceBounds.min}') &&
  input.includes('max={priceBounds.max}') &&
  input.includes('value={formPrice}'));
ok('input handler stands',
  input.includes('setFormPrice(') &&
  input.includes('Math.floor(Number(e.target.value)'));
ok('input touch target 44px stands',
  input.includes('min-h-11'));
const app = readFileSync('src/App.tsx', 'utf8');
ok('market overlay mounted once',
  (app.match(/<MarketOverlay\n/g) || []).length === 1);
// Tutorial: glow scans aria-label only; this name matches
// no glow target, and typing latches nothing (market-used
// finishes only on selecting a real offer).
const tutorial = readFileSync('src/game/tutorial.ts', 'utf8');
ok('no glow target in price name',
  !tutorial.includes('سعر الوحدة بالفضة') &&
  !'سعر الوحدة بالفضة'.includes('اضغط عرض') &&
  !'سعر الوحدة بالفضة'.includes('السوق العالمي'));
ok('price input latches no -used flag',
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
