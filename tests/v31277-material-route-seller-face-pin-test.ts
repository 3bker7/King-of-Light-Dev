// V3.1277 — v3913 failed 1: 'instant buy declared with no named
// seller'. Root: stale test pin, not a misleading face. The
// material-route card today says, by execution: the bourse
// delivers to your warehouse instantly, the silver goes to the
// People's Palace, there is no known seller or counterparty
// stock, and the price is live and keeps moving. The old pin
// demanded the pre-shortening wording with the technical word
// 'مسمى مثبت', which the under-12-words face law removed. Fix:
// re-pin v3913 to the current honest lines with a stronger
// declaration, no face/logic/economy change.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { materialRequirementsView } from '../src/game/materialRequirements';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1277, GAME_VERSION);

const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('this guard is in the curated run-tests list',
  runTests.includes("'tests/v31277-material-route-seller-face-pin-test.ts'"));

const v3913 = readFileSync(
  'tests/v3913-build-category-names-material-routes-pin-test.ts', 'utf8');
ok('v3913 pins the current seller line, not the technical old one',
  v3913.includes('مفيش بائع أو مخزون مقابل معروف') &&
  !v3913.includes('مسمى مثبت'));

// Face by execution: instant-buy limits declared before any press.
const base = createFreshGameState(Date.UTC(2026, 11, 18, 12), 11,
  createSeededRng(11));
const view = materialRequirementsView({
  themeId: 'clinic', level: 2,
  warehouse: { ...base.warehouse, wood: 0, stone: 0 },
  gold: 1000, prices: base.prices, cubes: base.cubes,
  materialRequests: [], alliedCount: 1,
});
const text = view.linesAr.join(' ');
ok('face declares instant delivery to warehouse',
  text.includes('البورصة تسلّم بمخزنك فورًا'), text);
ok('face declares no known seller or counterparty stock',
  text.includes('مفيش بائع أو مخزون مقابل معروف.'));
ok('face declares silver goes to the palace, price keeps moving',
  text.includes('الفضة بتروح لقصر الشعب.') &&
  text.includes('السعر لحظي وبيتحرك باستمرار.'));
ok('face carries no technical proven word', !text.includes('مثبت'));
ok('every material-route line under 12 words',
  view.linesAr.every((l) => l.split(/\s+/).filter(Boolean).length < 12),
  view.linesAr.join(' | '));

// 60 game ticks: no crash, clock advances.
function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 game ticks run without crash', sim.clock.totalGameSeconds > 0,
  `total=${sim.clock.totalGameSeconds}`);

console.log(`\n==== V31277 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
