// V3.2108 — owner tutorial defect follow-up (team
// research): folding the header (headerFolded,
// TopBar [&>*:not(.header-fold-btn)]:hidden) hides
// every header door — treasury, satisfaction,
// level badge, stock, settings gear, and the
// menu/advisor pills themselves. The V3.2106 menu
// fallback gives null (pill folded too) and the
// generic hint names the wrong menu («افتح قائمته
// الأول»). Now a folded header door rings the
// «إظهار الشريط» button itself with a folded-bar
// route hint; unfolding moves the ring to the door
// (or to the menu pill for side-menu doors).
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2163', Number(GAME_VERSION.replace('V3.','')) >= 2163, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32108-tutorial-header-fold-fallback-test.ts'"));
const tut: any = await import('../src/game/tutorial');
const words = (s: string) =>
  (s ?? '').split(/\s+/).filter(Boolean).length;
ok('header fallback helper exists',
  typeof tut.tutorialHeaderDoorFallback === 'function');
// Phone 390x844, header folded: only the show-bar
// button stays visible; every header door is 0x0.
const showBtn = { label: 'إظهار الشريط',
  x: 8, y: 4, w: 36, h: 36, vw: 390, vh: 844,
  insideTutorial: false, headerShow: true };
const foldedDoor = (label: string, extra: any = {}) => ({ label,
  x: 0, y: 0, w: 0, h: 0, vw: 390, vh: 844,
  insideTutorial: false, inHeader: true, ...extra });
const HEADER_DOORS: Record<string, string> = {
  'welcome-treasury': 'ذهب الخزينة',
  'advisor-goals': 'المستشار',
  'satisfaction': 'رضا الناس',
  'level-growth': 'للمستوى التالي',
  'settings-restart': 'إعدادات',
  'stock-warehouse': 'المخزون',
  // Side-menu doors are header doors too: folded
  // header hides the menu pill itself, so the first
  // real press is «إظهار الشريط», then «القائمة».
  'market-players': 'السوق العالمي',
  'bourse-trade': 'البورصة',
};
for (const [id, door] of Object.entries(HEADER_DOORS)) {
  const step = tut.tutorialStepById(id);
  const beat = tut.tutorialBeats(step, [], [], 2)[0];
  const target = id === 'welcome-treasury'
    ? step.targetAr : beat?.targetAr;
  const cands = [showBtn, foldedDoor(door,
    id === 'market-players' || id === 'bourse-trade'
      ? { inSideMenu: true } : {})];
  const fb = tut.tutorialHeaderDoorFallback?.(cands, target);
  ok(`${id} folded header rings show-bar`,
    target === door && fb === showBtn,
    JSON.stringify({ target, fb: fb?.label }));
}
// Header open: door visible, ring is the door
// itself, no fallback (show button reads «إخفاء»).
const openDoor = { label: 'رضا الناس 80 من 100',
  x: 200, y: 4, w: 60, h: 36, vw: 390, vh: 844,
  insideTutorial: false, inHeader: true };
ok('open header door needs no fallback',
  tut.tutorialHeaderDoorFallback?.([showBtn, openDoor],
    'رضا الناس') === null);
// Visible twin outside the header: door rings
// itself, folded twin never hijacks.
const twin = { label: 'المخزون', x: 8, y: 700,
  w: 60, h: 44, vw: 390, vh: 844, insideTutorial: false };
ok('visible twin needs no fallback',
  tut.tutorialHeaderDoorFallback?.(
    [showBtn, foldedDoor('المخزون'), twin], 'المخزون') === null);
// Door absent entirely: never invent a route.
ok('absent door no fallback',
  tut.tutorialHeaderDoorFallback?.([showBtn],
    'البورصة') === null);
// Folded door outside the header (build sheet
// card): header fallback must not fire.
ok('non-header folded door no fallback',
  tut.tutorialHeaderDoorFallback?.([showBtn,
    { label: 'بطاقة بناء بئر', x: 0, y: 0, w: 0, h: 0,
      vw: 390, vh: 844, insideTutorial: false }],
    'بطاقة بناء') === null);
// Show button covered by a curtain: not pressable,
// no fake ring.
ok('covered show-bar no fallback',
  tut.tutorialHeaderDoorFallback?.(
    [{ ...showBtn, cover: 1 }, foldedDoor('المخزون')],
    'المخزون') === null);
// Route hint text: names the folded bar and the
// real button, under 12 words.
ok('route hint under 12 words',
  words('الشريط مطوي، اضغط إظهار الشريط الأول.') < 12);
// Source pins: overlay marks header candidates and
// the show button, rings fallback, names route;
// TopBar fold law is the one measured.
const topBar = readFileSync('src/components/TopBar.tsx', 'utf8');
ok('topbar fold hides non-fold children',
  topBar.includes('[&>*:not(.header-fold-btn)]:hidden') &&
  topBar.includes("'إظهار الشريط'"));
const overlay = readFileSync(
  'src/components/TutorialOverlay.tsx', 'utf8');
ok('overlay uses header fallback',
  overlay.includes('const headerFallback =') &&
  overlay.includes('الشريط مطوي، اضغط إظهار الشريط الأول.'));
ok('overlay marks header candidates',
  overlay.includes('inHeader') &&
  overlay.includes('headerShow'));
// 390x844: card zero overlap with the show-bar
// ring and the folded bar, inside screen.
const overlap = (a: any, b: any) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
for (const [name, obstacles, target] of [
  ['show-bar ring', [{ x: 0, y: 0, w: 390, h: 44 }],
    { x: 2, y: 0, w: 48, h: 48 }],
  ['unfolded header', [{ x: 0, y: 0, w: 390, h: 96 }],
    { x: 194, y: 0, w: 72, h: 48 }],
] as const) {
  const spot = tut.tutorialCardPlacement({ vw: 390, vh: 844,
    card: { w: 374, h: 110 }, obstacles: [...obstacles], target });
  ok(`390x844 zero overlap card ${name}`,
    overlap(spot, target) === 0, JSON.stringify(spot));
  ok(`390x844 inside screen ${name}`, spot.x >= 0 && spot.y >= 0 &&
    spot.x + spot.w <= 390 && spot.y + spot.h <= 844);
}
// 60 ticks still sound.
const { createFreshGameState, gameReducer } =
  await import('../src/game/gameState');
let s: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  s = gameReducer(s, { type: 'TICK', now: 1_700_000_000_000 + i * 1000 });
ok('60 ticks sound', !!s && typeof s.gold === 'number');
console.log(`\n${pass}/${pass + fail}`);
if (fail) process.exit(1);
