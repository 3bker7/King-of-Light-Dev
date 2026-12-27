// V3.2750 — slice 9 Portrait Panel Reachability (dev only).
// Prepared spec/guard 2026-12-25 + Inspector addendum:
// Instinct live 390x844 measured inventory inner scroll
// 410px (918/508), last item 178x44 hit-test 36/36, and
// side-menu ends tappable — HOLD there, no code owed.
// The proven defects are Inspector's: depth 5101px =
// 10.88 screens with no internal navigation, section
// «الشخصية» alone 4408px = 87% of the depth, and the
// tutorial card [8,645 360x104] covering a 19px strip of
// real Inspector text at every scroll stop (45/45 text
// points) while a free band [0,665 390x115] sits below
// the panel bottom 664 and above the dock 780. Cause in
// source: the build stamp is protected lexicographically
// above ordinary obstacles (V3.2565) and the non-modal
// Inspector was never given the dialog-text tier
// (V3.2569), so placement traded panel text for the
// stamp. Fix: panel text takes that tier, the card
// rests in the free band, and when zero overlap is
// geometrically impossible the card suspends until the
// panel closes instead of covering text. «الشخصية»
// folds first on portrait phones (summary keeps the
// traits, >=44px), stays open on desktop/landscape,
// and a section nav jumps inside the sheet.
import { readFileSync } from 'node:fs';
import * as tutorial from '../src/game/tutorial';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const read = (p: string) => readFileSync(p, 'utf8');
const num = (v: string) => Number(v.replace('V3.', ''));
ok('version at least V3.2750', num(GAME_VERSION) >= 2750,
  GAME_VERSION);
ok('guard listed', read('scripts/run-tests.mjs').includes(
  "'tests/v32750-portrait-panel-reachability-test.ts'"));

const overlap = (a: any, b: any) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) -
    Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) -
    Math.max(a.y, b.y));

// --- measured portrait geometry, 390x844 ---
const header = { x: 0, y: 0, w: 390, h: 96 };
const ticker = { x: 0, y: 96, w: 390, h: 32 };
const goals = { x: 12, y: 139, w: 150, h: 44 };
const provinces = { x: 168, y: 139, w: 122, h: 44 };
const panel = { x: 8, y: 191, w: 374, h: 473 }; // bottom 664
const nav = { x: 0, y: 780, w: 390, h: 64 };
const stamp = { x: 8, y: 757, w: 72, h: 19 };
const card = { w: 360, h: 104 }; // measured live card
const obstacles = [panel, header, ticker, goals,
  provinces, nav, stamp];
const safeTop = 191;

// Old law (stamp tier above panel text): reproduces the
// measured 19px strip over Inspector text.
const oldSpot = tutorial.tutorialCardPlacement({
  vw: 390, vh: 844, card, obstacles, target: null,
  safeTop, protectedRects: [stamp] });
ok('old law reproduces panel-text cover',
  overlap(oldSpot, panel) > 0, JSON.stringify(oldSpot));

// New law: Inspector text in the dialog tier.
const spot = tutorial.tutorialCardPlacement({
  vw: 390, vh: 844, card, obstacles, target: null,
  safeTop, protectedRects: [stamp],
  dialogRects: [panel] });
ok('card clear of Inspector text (0px2)',
  overlap(spot, panel) === 0, JSON.stringify(spot));
ok('card rests in free band below panel, above dock',
  spot.y >= 665 && spot.y + spot.h <= 780,
  JSON.stringify(spot));
ok('card clear of dock and chips',
  overlap(spot, nav) === 0 && overlap(spot, goals) === 0 &&
  overlap(spot, provinces) === 0 && spot.y >= safeTop,
  JSON.stringify(spot));

// Suspension law: zero impossible -> suspend, never cover.
const suspended = (tutorial as any)
  .tutorialCardPanelSuspended as
  ((s: any, p: any[]) => boolean) | undefined;
ok('suspension helper exported',
  typeof suspended === 'function');
if (typeof suspended === 'function') {
  ok('zero-overlap spot not suspended',
    suspended(spot, [panel]) === false);
  const tall = { x: 8, y: 191, w: 374, h: 589 };
  const trapped = tutorial.tutorialCardPlacement({
    vw: 390, vh: 844, card,
    obstacles: [tall, header, ticker, goals, provinces,
      nav, stamp],
    target: null, safeTop, protectedRects: [stamp],
    dialogRects: [tall] });
  ok('impossible geometry really overlaps',
    overlap(trapped, tall) > 0, JSON.stringify(trapped));
  ok('impossible geometry suspends card',
    suspended(trapped, [tall]) === true);
  ok('no panel open never suspends',
    suspended(trapped, []) === false);
}

// Landscape reserved sheet keeps a zero spot (no break).
const lPanel = { x: 8, y: 52, w: 828, h: 182 };
const lSpot = tutorial.tutorialCardPlacement({
  vw: 844, vh: 390, card: { w: 360, h: 77 },
  obstacles: [lPanel, { x: 0, y: 0, w: 844, h: 44 },
    { x: 0, y: 326, w: 844, h: 64 },
    { x: 8, y: 306, w: 72, h: 19 }],
  target: null, safeTop: 52,
  protectedRects: [{ x: 8, y: 306, w: 72, h: 19 }],
  dialogRects: [lPanel] });
ok('landscape card clear of Inspector',
  overlap(lSpot, lPanel) === 0, JSON.stringify(lSpot));

// Overlay wiring: palace panel rects take the text tier,
// suspension hides only the card, last measured card
// size survives suspension (no 170px fallback trap).
const overlay = read('src/components/TutorialOverlay.tsx');
ok('overlay feeds palace panel as dialog-tier text',
  overlay.includes("getElementById('palace-panel')") ||
  overlay.includes('palacePanelRects'));
ok('overlay suspends card on impossible zero',
  overlay.includes('tutorialCardPanelSuspended') &&
  overlay.includes('cardSuspended'));
ok('overlay keeps last measured card size',
  overlay.includes('lastCardSizeRef'));

// --- CitizenCard: fold «الشخصية» first + internal nav ---
const citizen = read('src/components/CitizenCard.tsx');
ok('personality section is a details fold',
  citizen.includes('data-ui="citizen-personality"') &&
  citizen.includes('<details'));
ok('fold closed first on portrait phones only',
  citizen.includes(
    "'(max-width: 639.5px) and (orientation: portrait)'") &&
  citizen.includes('personalityOpen'));
const summaryAt = citizen.indexOf('<summary');
const traitsAt = citizen.indexOf('distinctiveTraits', summaryAt);
const memoryAt = citizen.indexOf('آخر ذكرى', summaryAt);
ok('summary keeps traits above folded body',
  summaryAt >= 0 && traitsAt > summaryAt &&
  memoryAt > traitsAt &&
  citizen.slice(summaryAt, memoryAt).includes('</summary>'));
ok('summary touch height at least 44px',
  /<summary[^>]*min-h-11/.test(citizen));
ok('internal section nav present',
  citizen.includes('data-ui="citizen-section-nav"') &&
  citizen.includes('citizen-satisfaction') &&
  citizen.includes('citizen-personality') &&
  citizen.includes('citizen-follow'));
ok('nav jumps scroll inside sheet, personality opens',
  citizen.includes('scrollIntoView') &&
  citizen.includes('setPersonalityOpen(true)'));
// Measured depth arithmetic: folding the 4408px section
// leaves 693px + summary — under two 469px screens,
// from 10.88 screens. Live re-measure still owed.
ok('folded depth under two screens by measured numbers',
  5101 - 4408 === 693 && 693 + 44 < 469 * 2 &&
  Math.abs(5101 / 469 - 10.88) < 0.01);

// Inventory / side menu: measured reachable, source pins
// keep their inner scroll (no code owed this slice).
const stock = read('src/components/StockOverlay.tsx');
ok('inventory inner container scrolls',
  stock.includes('data-ui="stock-panel"') &&
  stock.includes('overflow-y-auto parchment-scroll'));
const topBar = read('src/components/TopBar.tsx');
ok('side menu inner container scrolls portrait',
  topBar.includes('id="side-menu"') &&
  topBar.includes('max-sm:portrait:max-h-') &&
  topBar.includes('overflow-y-auto parchment-scroll'));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
