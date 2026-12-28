// V3.2300 — V3.2299 counted the whole header, but the
// bourse ticker below it was untagged and uncounted, and
// least-overlap placement could still trade the top stack
// away when a modal filled the rest of the screen. The
// ticker is now a tagged obstacle and the header+ticker
// bottom is a hard safeTop whenever the card fits below it.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2300', Number(GAME_VERSION.replace('V3.', '')) >= 2300, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32300-tutorial-safe-top-ticker-test.ts'"));
const overlay = readFileSync(
  'src/components/TutorialOverlay.tsx', 'utf8');
const ticker = readFileSync('src/components/Ticker.tsx', 'utf8');
ok('ticker tagged for the registry',
  ticker.includes('data-ui="bourse-ticker"'));
ok('registry counts the ticker',
  overlay.includes('[data-ui="bourse-ticker"]'));
ok('overlay passes a hard safeTop to placement',
  overlay.includes('tutorialSafeTop') &&
  overlay.includes('safeTop'));
ok('ticker tag adds no new aria-label',
  !/data-ui="bourse-ticker"[^>]*aria-label/.test(ticker));

const tut: any = await import('../src/game/tutorial');
const header = { x: 0, y: 0, w: 390, h: 44 };
const tickerRect = { x: 0, y: 44, w: 390, h: 44 };
const safeTop = typeof tut.tutorialSafeTop === 'function'
  ? tut.tutorialSafeTop(header, tickerRect) : -1;
ok('390x844 safeTop is ticker bottom + 8', safeTop === 96,
  String(safeTop));
ok('locked ticker safeTop is its bottom + 8',
  typeof tut.tutorialSafeTop === 'function' &&
  tut.tutorialSafeTop(header, { ...tickerRect, h: 28 }) === 80);
ok('dragged header does not inflate safeTop',
  typeof tut.tutorialSafeTop === 'function' &&
  tut.tutorialSafeTop({ ...header, y: 300 }, tickerRect) === 96);

const overlap = (a: any, b: any) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
const card = { w: 374, h: 177.3 };
const pill = { x: 190, y: 158, w: 110, h: 44 };
const advisor = { x: 306, y: 158, w: 76, h: 44 };
const side = { x: 202, y: 210, w: 176, h: 520 };
const homes = { x: 0, y: 780, w: 390, h: 64 };
const target = { x: 330, y: 4, w: 52, h: 36 };
let spot = tut.tutorialCardPlacement({ vw: 390, vh: 844, card,
  obstacles: [header, tickerRect, pill, advisor, side, homes],
  target, safeTop });
ok('390x844 card inside screen below safeTop',
  spot.x >= 8 && spot.y >= 96 && spot.x + spot.w <= 382 &&
  spot.y + spot.h <= 836, JSON.stringify(spot));
ok('390x844 zero overlap with header and ticker',
  overlap(spot, header) === 0 && overlap(spot, tickerRect) === 0,
  JSON.stringify(spot));
ok('390x844 header glow target uncovered',
  overlap(spot, target) === 0, JSON.stringify(spot));

// A panel starting just below the top stack must not push
// the card back over the header/ticker merely because that
// overlap scores less than overlapping the panel.
const modal = { x: 0, y: 180, w: 390, h: 600 };
spot = tut.tutorialCardPlacement({ vw: 390, vh: 844, card,
  obstacles: [header, tickerRect, modal], target, safeTop });
ok('modal-filled screen still respects safeTop',
  spot.y >= 96 && overlap(spot, header) === 0 &&
  overlap(spot, tickerRect) === 0, JSON.stringify(spot));

// Impossible geometry falls back inside the screen instead
// of forcing the card off it.
spot = tut.tutorialCardPlacement({ vw: 390, vh: 260, card,
  obstacles: [header, tickerRect], target, safeTop });
ok('impossible safeTop falls back inside screen',
  spot.y >= 8 && spot.y + spot.h <= 252, JSON.stringify(spot));

let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded',
  sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` :
  `v32300 ok ${pass}/${pass}`);
if (fail) process.exit(1);
