// V3.1873 — the new-listing form printed bare quantities
// («المتاح لديك: 3 / المطلوب للعرض: 2», resource option «(3)»,
// «الكمية (من 20 حتى 3)», «مخزونك 3», daily cap «240») while the
// sibling reservation line in the same form names units via
// unitsCountAr. Now every form quantity names units, with the
// oblique dual after «من» («من 2 وحدتين»). Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { unitsCountAr, unitsObjectCountAr } from '../src/game/countNounAr';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1873, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31873-market-listing-form-units-count-test.ts'"));

ok('dual named', unitsCountAr(2) === '2 وحدتان', unitsCountAr(2));
ok('few named', unitsCountAr(3) === '3 وحدات', unitsCountAr(3));
ok('many named', unitsCountAr(11) === '11 وحدة', unitsCountAr(11));
ok('oblique dual after min', unitsObjectCountAr(2) === '2 وحدتين',
  unitsObjectCountAr(2));
ok('cap named', unitsCountAr(240) === '240 وحدة', unitsCountAr(240));
ok('header line under 12 words',
  words(`المتاح لديك: ${unitsCountAr(3)} / المطلوب للعرض: ${unitsCountAr(2)}`) < 12);
ok('qty line under 12 words',
  words(`الكمية (من ${unitsObjectCountAr(20)} حتى ${unitsObjectCountAr(3)})`) < 12);

const src = readFileSync('src/components/MarketOverlay.tsx', 'utf8');
ok('no bare header stock', !src.includes('المتاح لديك: {stockForForm}'));
ok('no bare header qty', !src.includes('المطلوب للعرض: {formQty}'));
ok('no bare option count', !src.includes('({state.warehouse[r] ?? 0})'));
ok('no bare qty range', !src.includes('الكمية (من {MARKET_DEPOSIT_MIN_GROSS}'));
ok('no bare stock label', !src.includes('مخزونك {stockForForm}'));
ok('no bare daily cap', !src.includes('اليومي {MARKET_DEPOSIT_STOCK_PER_DAY}'));
ok('counted header stock', src.includes('المتاح لديك: {unitsCountAr(stockForForm)}'));
ok('counted header qty', src.includes('المطلوب للعرض: {unitsCountAr(formQty)}'));
ok('counted option', src.includes('({unitsCountAr(state.warehouse[r] ?? 0)})'));
ok('counted qty range',
  src.includes('الكمية (من {unitsObjectCountAr(MARKET_DEPOSIT_MIN_GROSS)}'));
ok('counted stock label', src.includes('مخزونك {unitsCountAr(stockForForm)}'));
ok('counted daily cap',
  src.includes('اليومي {unitsCountAr(MARKET_DEPOSIT_STOCK_PER_DAY)}'));

let state = createFreshGameState(Date.UTC(2026, 11, 20, 12), 7,
  createSeededRng(7));
for (let i = 0; i < 60; i++) {
  state = gameReducer(state, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(state.gold) && state.population > 0,
  `gold=${state.gold} pop=${state.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
