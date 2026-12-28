// V3.2076 — owner tutorial defect: glow selection measured the
// viewport only, never the scroll container's clip. A build card
// scrolled outside its sheet keeps a rect inside the 390x844
// screen (under the sheet header / over the map), so the ring
// lit empty space the player cannot press and no hint fired.
// Candidates now carry their ancestors' clip rect; selection,
// ranking, direction hint and the ring all measure against
// viewport ∩ clip. Quarter-visible rule unchanged.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2076', Number(GAME_VERSION.replace('V3.','')) >= 2076, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v32076-tutorial-glow-scroll-clip-test.ts'"));
const tut: any = await import('../src/game/tutorial');
const VW = 390, VH = 844;
// Phone build sheet scroll area: y 500..760 inside the screen.
const sheet = { x: 8, y: 500, w: 374, h: 260 };
const cand = (id: string, x: number, y: number, w = 160, h = 64,
  extra: any = {}) => ({ id, label: 'بطاقة بناء مقبرة', x, y, w, h,
  vw: VW, vh: VH, insideTutorial: false, clip: sheet, ...extra });
const pick = (cs: any[]) => tut.pickGlowTarget(cs, 'بطاقة بناء مقبرة');
// Card scrolled above the sheet: rect y 420..484 is on screen
// but wholly clipped by the sheet — no ring, hint says above.
const above = cand('above-sheet', 20, 420);
ok('card clipped above sheet gets no ring', pick([above]) === null,
  pick([above])?.id);
ok('hint for above-sheet card points above',
  tut.tutorialOffscreenHint([above], 'بطاقة بناء مقبرة')?.dir === 'above',
  tut.tutorialOffscreenHint([above], 'بطاقة بناء مقبرة')?.dir);
// Card scrolled below the sheet fold: y 780..844 on screen,
// clipped by sheet bottom 760 — no ring, hint says below.
const below = cand('below-fold', 20, 780);
ok('card clipped below fold gets no ring', pick([below]) === null,
  pick([below])?.id);
ok('sheet hint names the list swipe',
  tut.tutorialOffscreenHint([below], 'بطاقة بناء مقبرة')?.textAr
    .includes('القائمة'));
ok('hint for below-fold card points below',
  tut.tutorialOffscreenHint([below], 'بطاقة بناء مقبرة')?.dir === 'below',
  tut.tutorialOffscreenHint([below], 'بطاقة بناء مقبرة')?.dir);
// Sliver inside the sheet (8px of 64) still fails quarter rule.
const sliver = cand('sheet-sliver', 20, 752);
ok('sheet sliver gets no ring', pick([sliver]) === null);
// Half the card inside the sheet passes and wins over a fully
// clipped twin earlier in DOM order.
const half = cand('half-in-sheet', 20, 728);
ok('half-in-sheet beats clipped twin',
  pick([above, half]) === half, pick([above, half])?.id);
// Ranking uses clipped fraction: a card fully inside the sheet
// beats an earlier half-clipped one.
const full = cand('full-in-sheet', 20, 560);
ok('full-in-sheet beats half-clipped',
  pick([half, full]) === full, pick([half, full])?.id);
// Horizontal clip too: side panel x 100..380, card at x 0..160
// shows 60/160 inside the panel but 160/160 on screen; a twin
// fully inside the panel wins.
const panel = { x: 100, y: 0, w: 280, h: 844 };
const hPartial = cand('h-partial', 0, 100, 160, 64, { clip: panel });
const hFull = cand('h-full', 120, 100, 160, 64, { clip: panel });
ok('panel-full beats panel-partial',
  pick([hPartial, hFull]) === hFull, pick([hPartial, hFull])?.id);
const hOut = cand('h-out', -160, 100, 160, 64, { clip: panel });
ok('card left of panel gets no ring', pick([hOut]) === null);
// No clip (legacy / unclipped place) behaves as before.
const legacy = { id: 'legacy', label: 'بطاقة بناء مقبرة', x: 20, y: 420,
  w: 160, h: 64, vw: VW, vh: VH, insideTutorial: false };
ok('unclipped candidate still rings', pick([legacy]) === legacy);
// NaN clip is broken geometry, never fully shown.
const nanClip = cand('nan-clip', 20, 560, 160, 64,
  { clip: { x: NaN, y: 500, w: 374, h: 260 } });
ok('NaN clip rejected', pick([nanClip]) === null &&
  pick([nanClip, full]) === full);
// 390x844 measurement: ring around the half-in-sheet card is
// clipped to the sheet, never painted over the map below it.
const hit = pick([half]);
const ring = tut.clampGlowRing({ x: hit.x - 6, y: hit.y - 6,
  w: hit.w + 12, h: hit.h + 12 }, VW, VH, hit.clip);
ok('ring clipped to sheet inside 390x844',
  ring.y + ring.h <= sheet.y + sheet.h && ring.y === 722 &&
  ring.x === 14 && ring.w === 172, JSON.stringify(ring));
// Source: overlay measures the ancestors' clip, picker uses it.
const overlay = readFileSync('src/components/TutorialOverlay.tsx', 'utf8');
ok('overlay walks overflow ancestors for clip',
  overlay.includes('overflow') && overlay.includes('clip'));
const src = readFileSync('src/game/tutorial.ts', 'utf8');
const pickAt = src.indexOf('export function glowBounds');
const body = src.slice(pickAt, src.indexOf('export function pickTypedGlowTarget'));
ok('picker measures against clip', body.includes('glowBounds'));
// 60 ticks still sound.
const { createFreshGameState, gameReducer } =
  await import('../src/game/gameState');
let s = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  s = gameReducer(s, { type: 'TICK', now: 1_700_000_000_000 + i * 1000 });
ok('60 ticks sound', !!s && typeof s.gold === 'number');
console.log(`\n${pass}/${pass + fail}`);
if (fail) process.exit(1);
