// V3.2106 — owner tutorial defect follow-up (team
// research): market/embassy/worldmap/diamond/
// notifications/bourse doors live inside the side
// menu, folded below 2xl until «القائمة» is pressed
// (TopBar side-menu max-2xl:hidden). The door beat
// named the place (V3.2105) but the place was not on
// screen: no ring, only the generic «المكان لسه مش
// ظاهر، افتح قائمته الأول» naming no menu. Now a
// folded side-menu door rings the «القائمة» pill
// itself with a route hint. Bourse door is absent
// before level 2 (TopBar playerLevel>=2), so its
// guide-replay beats at level 1 ordered opening a
// missing door; now one honest locked beat, like
// locked buildings (V3.2072).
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
    "'tests/v32106-tutorial-menu-door-fallback-test.ts'"));
const tut: any = await import('../src/game/tutorial');
const words = (s: string) =>
  (s ?? '').split(/\s+/).filter(Boolean).length;
ok('fallback helper exists',
  typeof tut.tutorialMenuDoorFallback === 'function');
// Phone 390x844: pill visible top area, door folded
// 0x0 inside the side menu.
const pill = { label: 'القائمة — الوقت 10:00، سريع',
  x: 250, y: 158, w: 120, h: 36, vw: 390, vh: 844,
  insideTutorial: false, menuPill: true };
const foldedDoor = (label: string) => ({ label,
  x: 0, y: 0, w: 0, h: 0, vw: 390, vh: 844,
  insideTutorial: false, inSideMenu: true });
const MENU_DOORS: Record<string, string> = {
  'bourse-trade': 'البورصة',
  'market-players': 'السوق العالمي',
  'visit-kingdoms': 'خريطة العالم',
  'embassy-ally': 'السفارات الثنائية',
  'diamond-referral': 'صندوق الماس',
  'alerts-guide': 'إشعارات',
  'world-map': 'خريطة العالم',
};
for (const [id, door] of Object.entries(MENU_DOORS)) {
  const step = tut.tutorialStepById(id);
  const beat = tut.tutorialBeats(step, [], [], 2)[0];
  const cands = [pill, foldedDoor(door)];
  const fb = tut.tutorialMenuDoorFallback?.(cands,
    beat?.targetAr);
  ok(`${id} folded door rings menu pill`,
    beat?.targetAr === door && fb === pill,
    JSON.stringify({ beat, fb: fb?.label }));
}
// Menu open: door visible, ring is the door itself,
// no fallback.
const openDoor = { label: 'السوق العالمي', x: 220, y: 220,
  w: 150, h: 44, vw: 390, vh: 844, insideTutorial: false,
  inSideMenu: true };
ok('open menu door needs no fallback',
  tut.tutorialMenuDoorFallback?.([pill, openDoor],
    'السوق العالمي') === null);
// Visible twin outside menu (settings header gear):
// door rings itself, folded twin never hijacks.
const gear = { label: 'الإعدادات', x: 8, y: 4, w: 36, h: 36,
  vw: 390, vh: 844, insideTutorial: false };
ok('visible twin needs no fallback',
  tut.tutorialMenuDoorFallback?.(
    [pill, foldedDoor('الإعدادات'), gear], 'الإعدادات') === null);
// No pill on screen (2xl desktop, menu in header):
// no fake ring.
ok('no pill no fallback',
  tut.tutorialMenuDoorFallback?.(
    [foldedDoor('السوق العالمي')], 'السوق العالمي') === null);
// Door absent entirely (bourse level 1 / offline
// worldmap): fallback never invents a route.
ok('absent door no fallback',
  tut.tutorialMenuDoorFallback?.([pill], 'البورصة') === null);
// Pill covered by a curtain: not pressable, no ring.
ok('covered pill no fallback',
  tut.tutorialMenuDoorFallback?.(
    [{ ...pill, cover: 1 }, foldedDoor('السوق العالمي')],
    'السوق العالمي') === null);
// Route hint text: names the menu, under 12 words.
ok('route hint under 12 words',
  words('الباب داخل القائمة، افتحها الأول.') < 12);
// Bourse beats: level 1 one locked beat, no target,
// idle hint calm at every degree, never press order.
const bourse = tut.tutorialStepById('bourse-trade');
const locked = tut.tutorialBeats(bourse, [], [], 1);
ok('bourse level1 locked beat',
  locked.length === 1 && locked[0]?.id === 'locked' &&
  locked[0]?.targetAr === '' &&
  locked[0]?.labelAr === 'البورصة تفتح في المستوى 2',
  JSON.stringify(locked));
for (const ms of [8000, 20000, 40000]) {
  const hint = tut.tutorialIdleHint(bourse, locked, ms);
  ok(`bourse level1 idle ${ms} calm`,
    !!hint && !hint.textAr.includes('اضغط دلوقتي') &&
    hint.textAr.includes('المستوى 2') &&
    words(hint.textAr) < 12, JSON.stringify(hint));
}
// Level 2 keeps the real door/use beats.
const open2 = tut.tutorialBeats(bourse, [], [], 2);
ok('bourse level2 real beats',
  open2[0]?.labelAr === 'افتح البورصة' &&
  open2[0]?.targetAr === 'البورصة' &&
  open2[1]?.id === 'use', JSON.stringify(open2));
// Already used stays done, never re-locked.
const usedBeats = tut.tutorialBeats(bourse, [],
  ['bourse-used'], 1);
ok('bourse used never locked',
  usedBeats.every((b: any) => b.done) &&
  usedBeats[0]?.id === 'open', JSON.stringify(usedBeats));
// Source pins: pill marked, overlay rings fallback
// and names the route.
const topBar = readFileSync('src/components/TopBar.tsx', 'utf8');
ok('menu pill marked', topBar.includes('data-ui="menu-pill"'));
const overlay = readFileSync(
  'src/components/TutorialOverlay.tsx', 'utf8');
ok('overlay uses fallback',
  overlay.includes('const fallback =') &&
  overlay.includes('الباب داخل القائمة، افتحها الأول.'));
ok('overlay marks side-menu candidates',
  overlay.includes('inSideMenu') &&
  overlay.includes('menuPill'));
// 390x844: card zero overlap with the pill ring and
// the open side menu, inside screen.
const overlap = (a: any, b: any) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
for (const [name, obstacles, target] of [
  ['menu pill', [{ x: 214, y: 158, w: 168, h: 36 }],
    { x: 244, y: 152, w: 132, h: 48 }],
  ['open side menu', [{ x: 214, y: 158, w: 168, h: 420 }],
    { x: 220, y: 220, w: 150, h: 44 }],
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
