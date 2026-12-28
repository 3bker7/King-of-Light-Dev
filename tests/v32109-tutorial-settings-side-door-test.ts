// V3.2109 — owner tutorial defect follow-up (team
// research): the side-menu settings row (the phone
// route to Settings since V3.1028, 2xl:hidden) had
// title only, no aria-label — the tutorial glow
// scans [aria-label], so «افتح الإعدادات» never
// ringed the row itself, and with the menu folded
// the row never entered the candidate scan, so the
// V3.2106 menu-pill fallback could not fire for it
// either (the header gear twin is clipped off the
// phone row and is not a side-menu candidate). Now
// the row carries the same aria-label as the gear
// (STRINGS.settingsButton), so the visible row
// rings itself and the folded row rings the pill.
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
    "'tests/v32109-tutorial-settings-side-door-test.ts'"));
const tut: any = await import('../src/game/tutorial');
const words = (s: string) =>
  (s ?? '').split(/\s+/).filter(Boolean).length;
// Door beat names settings and targets its label.
const step = tut.tutorialStepById('settings-restart');
const beat = tut.tutorialBeats(step, [], [], 1)[0];
ok('settings door beat names place',
  beat?.labelAr === 'افتح الإعدادات' &&
  beat?.targetAr === 'إعدادات' &&
  words(beat?.labelAr ?? '') < 12,
  JSON.stringify(beat));
// Source pin: the side-menu settings row itself (the
// 2xl:hidden button closing the menu into Settings)
// carries an aria-label — title alone never rings.
const topBar = readFileSync('src/components/TopBar.tsx', 'utf8');
const rowAt = topBar.indexOf('panel:settings-restart');
const rowChunk = rowAt >= 0
  ? topBar.slice(Math.max(0, rowAt - 400), rowAt + 500) : '';
ok('side settings row has aria-label',
  rowChunk.includes('aria-label={STRINGS.settingsButton}'),
  rowChunk.slice(-400));
ok('side settings row is phone route',
  rowChunk.includes('2xl:hidden') &&
  rowChunk.includes('onOpenSettings()'));
// Header gear twin keeps the same label (parity).
const gearAt = topBar.indexOf('data-ui="header-settings"');
const gearChunk = gearAt >= 0
  ? topBar.slice(gearAt, gearAt + 400) : '';
ok('header gear keeps same aria-label',
  gearChunk.includes('aria-label={STRINGS.settingsButton}'));
// Behaviour, phone 390x844 menu open: row visible,
// gear clipped to a sliver — ring lands on the row.
const rowOpen = { label: 'الإعدادات',
  x: 202, y: 520, w: 168, h: 44, vw: 390, vh: 844,
  insideTutorial: false, inSideMenu: true, inHeader: true };
const gearSliver = { label: 'الإعدادات',
  x: 390, y: 4, w: 60, h: 36, vw: 390, vh: 844,
  insideTutorial: false, inHeader: true };
ok('menu open ring lands on settings row',
  tut.pickGlowTarget([gearSliver, rowOpen],
    'إعدادات') === rowOpen);
// Behaviour, menu folded: row 0x0 inside side menu,
// pill visible — fallback rings the pill, never a
// fake ring on the clipped gear.
const rowFolded = { ...rowOpen, x: 0, y: 0, w: 0, h: 0 };
const pill = { label: 'القائمة',
  x: 250, y: 100, w: 110, h: 44, vw: 390, vh: 844,
  insideTutorial: false, menuPill: true };
ok('menu folded rings menu pill',
  tut.tutorialMenuDoorFallback(
    [gearSliver, rowFolded, pill], 'إعدادات') === pill);
// Wide 1600x900: row hidden (2xl), gear visible —
// gear rings itself, no fallback hijack.
const gearWide = { label: 'الإعدادات',
  x: 1500, y: 8, w: 80, h: 36, vw: 1600, vh: 900,
  insideTutorial: false, inHeader: true };
const rowWide = { ...rowFolded, vw: 1600, vh: 900 };
ok('wide ring lands on header gear',
  tut.pickGlowTarget([rowWide, gearWide],
    'إعدادات') === gearWide);
ok('wide no menu fallback hijack',
  tut.tutorialMenuDoorFallback([rowWide, gearWide],
    'إعدادات') === null);
// Card placement 390x844: zero overlap with the row
// ring and the open side menu, inside screen.
const overlap = (a: any, b: any) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
for (const [name, obstacles, target] of [
  ['settings row', [{ x: 194, y: 470, w: 184, h: 160 }],
    { x: 196, y: 514, w: 180, h: 56 }],
  ['menu pill', [{ x: 242, y: 96, w: 126, h: 52 }],
    { x: 244, y: 94, w: 122, h: 56 }],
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
