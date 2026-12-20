// V3.1574 — outfit/shoes price lines named raw silver counts
// although the derived price clamp allows 400 silver (4 gold),
// hiding the gold part on the clothing face.
import { readFileSync } from 'node:fs';
import { citizenClothingPurchaseWearView } from '../src/game/clothingView';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { derivedClothingPrice, derivedShoesPrice } from '../src/game/pricing';
import { formatSilverAr } from '../src/game/silver';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1574, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31574-clothing-price-silver-name-test.ts'"));

// Fixture: live prices at the derived clamp pass one gold.
const outfit = derivedClothingPrice({ clothes: 250 } as never);
const shoes = derivedShoesPrice({ shoes: 320 } as never);
ok('outfit price passes gold', outfit > 100, String(outfit));
ok('shoes price passes gold', shoes > 100, String(shoes));

const state: any = createFreshGameState(1_700_000_000_000, 4242);
state.prices = { ...(state.prices ?? {}), clothes: 250, shoes: 320 };
const view = citizenClothingPurchaseWearView(state);
ok('outfit line names gold and silver',
  view.linesAr.includes(`الطقم ${formatSilverAr(outfit)}`),
  view.linesAr.filter((l) => l.startsWith('الطقم')).join('|'));
ok('shoes line names gold and silver',
  view.linesAr.includes(`الحذاء ${formatSilverAr(shoes)}`),
  view.linesAr.filter((l) => l.startsWith('الحذاء')).join('|'));
ok('no raw price silver left',
  !view.linesAr.includes(`الطقم ${outfit} فضة`)
    && !view.linesAr.includes(`الحذاء ${shoes} فضة`));
ok('price lines under 12 words',
  view.linesAr.filter((l) => l.startsWith('الطقم') || l.startsWith('الحذاء'))
    .every((l) => l.split(/\s+/).length < 12));
// Under one gold the naming is unchanged silver.
ok('under-gold naming unchanged', formatSilverAr(20) === '20 فضة', formatSilverAr(20));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60-tick simulation sound', !!sim && Number.isFinite(sim.gold));

console.log(`\n==== V31574 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
