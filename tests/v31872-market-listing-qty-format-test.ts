// V3.1872 — market listing quantities printed a bare multiplier
// («القمح ×3») in both the offers list and my-listings, while the
// sibling buy buttons in the same overlay name units via
// unitsCountAr («الكل (3 وحدات)»). Now both faces name units
// («2 وحدتان», «3 وحدات», «11 وحدة»). Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { unitsCountAr } from '../src/game/countNounAr';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1872, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31872-market-listing-qty-format-test.ts'"));

ok('dual named', unitsCountAr(2) === '2 وحدتان', unitsCountAr(2));
ok('few named', unitsCountAr(3) === '3 وحدات', unitsCountAr(3));
ok('many named', unitsCountAr(11) === '11 وحدة', unitsCountAr(11));
ok('line under 12 words', words(`القمح ${unitsCountAr(3)}`) < 12);

const src = readFileSync('src/components/MarketOverlay.tsx', 'utf8');
ok('no bare multiplier offers', !src.includes('×{listing.qty}'));
ok('no bare multiplier mine', !src.includes('×{l.qty}'));
ok('counted units offers', src.includes('{unitsCountAr(listing.qty)}'));
ok('counted units mine', src.includes('{unitsCountAr(l.qty)}'));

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
