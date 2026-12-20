// V3.1587 — the player-market listing form label named the
// unit-price bounds as raw silver counts («سعر الوحدة بالفضة
// (1–2200)» for jewelry, base 220 silver ×10) although the max
// passes one gold many times over, hiding the gold part, while
// the form's own bound reason already names gold and silver
// since V3.1581. The input itself stays a silver count, so the
// label keeps «بالفضة» and names both bounds in gold/silver.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { checkGrammar } from '../src/game/grammarGate';
import { formatSilverAr } from '../src/game/silver';
import { GAME_VERSION } from '../src/game/updateGuard';
import { getListingPriceBoundsSilver } from '../src/net/worldMarket';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1587, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31587-market-price-label-silver-name-test.ts'"));

const bounds = getListingPriceBoundsSilver('jewelry' as any);
ok('jewelry max passes gold', bounds.max === 2200, String(bounds.max));

const overlay = readFileSync('src/components/MarketOverlay.tsx', 'utf8');
ok('label names bounds gold and silver',
  overlay.includes(
    'سعر الوحدة بالفضة (من {formatSilverAr(priceBounds.min)} حتى {formatSilverAr(priceBounds.max)})'));
ok('no raw bound counts left in label',
  !overlay.includes('({priceBounds.min}–{priceBounds.max})'));

const label =
  `سعر الوحدة بالفضة (من ${formatSilverAr(bounds.min)} حتى ${formatSilverAr(bounds.max)})`;
ok('label reads gold max', label.includes('حتى 22 ذهب'), label);
ok('label not raw silver count', !label.includes('2200'), label);
ok('under-gold min stays silver', label.includes('من 1 فضة'), label);
ok('grammar gate passes', checkGrammar(label).pass, label);
ok('label under 12 words',
  label.split(/\s+/).filter(Boolean).length < 12, label);

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60-tick simulation sound', !!sim && Number.isFinite(sim.gold));

console.log(`\n==== V31587 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
