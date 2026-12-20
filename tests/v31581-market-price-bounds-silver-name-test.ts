// V3.1581 — player-market listing price bounds named the max
// as a raw silver count («بين 1 و2200 فضة» for jewelry, base
// 220 silver ×10) although it passes one gold many times over,
// hiding the gold part, while offer prices already name gold
// and silver since V3.1573.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { formatSilverAr } from '../src/game/silver';
import { GAME_VERSION } from '../src/game/updateGuard';
import { getListingPriceBoundsSilver, validateListingForm } from '../src/net/worldMarket';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1581, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31581-market-price-bounds-silver-name-test.ts'"));

const bounds = getListingPriceBoundsSilver('jewelry' as any);
ok('jewelry max passes gold', bounds.max === 2200, String(bounds.max));
const reasons = validateListingForm({
  resource: 'jewelry', qty: 20, stock: 100, unitPriceSilver: 99999,
} as any);
const line = reasons.find((r) => r.includes('سعر الوحدة')) ?? '';
ok('form bound named gold and silver', line.includes('22 ذهب'), line);
ok('form bound not raw silver count', !line.includes('2200 فضة'), line);

const wm = readFileSync('src/net/worldMarket.ts', 'utf8');
ok('publish refusal bound named gold and silver',
  wm.includes('`السعر يجب أن يكون بين ${formatSilverAr(bounds.min)} و${formatSilverAr(bounds.max)}`'));
ok('no raw bound silver count left',
  !wm.includes('${bounds.max} فضة'));
ok('gold naming exact', formatSilverAr(2200) === '22 ذهب', formatSilverAr(2200));
ok('under-gold naming unchanged', formatSilverAr(1) === '1 فضة', formatSilverAr(1));
ok('line under 12 words', line.split(/\s+/).length < 12, line);

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60-tick simulation sound', !!sim && Number.isFinite(sim.gold));

console.log(`\n==== V31581 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
