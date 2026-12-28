// V3.2083 — owner tutorial defect follow-up: «ابنِ من هنا»
// at level 1, opening the mines category (every card
// level-locked) completed «open», then the glow skipped every
// disabled card and the only guidance was the generic
// «المكان لسه مش ظاهر» — false, the cards are shown, just
// locked. The hint now names the lock and sends the player
// to another category; no fake ring on a locked card.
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
  runTests.includes("'tests/v32083-tutorial-mines-locked-hint-test.ts'"));
const tut: any = await import('../src/game/tutorial');
const { THEMES, CATEGORY_THEMES } = await import('../src/game/constants');
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
// Premise literally: every mines card locked at level 1,
// and mines is the only all-locked category there.
ok('mines cards exist', CATEGORY_THEMES.mines.length > 0,
  String(CATEGORY_THEMES.mines.length));
ok('every mines card locked at level 1',
  CATEGORY_THEMES.mines.every((id: string) =>
    THEMES[id as keyof typeof THEMES].unlockLevel > 1));
for (const cat of Object.keys(CATEGORY_THEMES)) {
  if (cat === 'mines') continue;
  ok(`category ${cat} has an open card at level 1`,
    CATEGORY_THEMES[cat as keyof typeof CATEGORY_THEMES].some(
      (id: string) =>
        THEMES[id as keyof typeof THEMES].unlockLevel <= 1));
}
// Build-menu walk: opening mines advances to the use beat
// whose glow target is any building card.
const menu = tut.tutorialStepById('build-menu');
const beats = tut.tutorialBeats(menu, [],
  ['build-opened', 'build-opened:mines'], 1);
const use = tut.currentTutorialBeat(beats);
ok('build-menu current beat is food door', use?.id === 'open',
  JSON.stringify(beats));
ok('open beat rings food door',
  use?.targetAr === 'الغذاء والزراعة', use?.targetAr);
// 390x844 sheet geometry: mines cards shown, all disabled.
const sheet = { x: 0, y: 470, w: 390, h: 374 };
const cardAt = (i: number, disabled: boolean) => ({
  label: `بطاقة بناء منجم ${i}`, x: 16, y: 500 + i * 96,
  w: 358, h: 84, vw: 390, vh: 844, clip: sheet,
  insideTutorial: false, disabled, card: true,
});
const locked = [0, 1, 2].map((i) => cardAt(i, true));
ok('glow never rings a locked card',
  tut.pickGlowTarget(locked, 'بطاقة بناء') === null);
const hint = tut.tutorialOffscreenHint(locked, 'بطاقة بناء');
ok('hint names the lock, not generic hidden',
  hint?.textAr === 'الظاهر هنا مقفول بمستواك، افتح فئة أخرى.',
  hint?.textAr);
ok('hint under 12 words', !!hint && words(hint.textAr) < 12,
  hint?.textAr);
// Mixed sheet: an enabled card off-screen still wins the
// direction hint — the lock line never hides a real card.
const mixed = [...locked,
  { ...cardAt(9, false), y: 900 }];
const mixedHint = tut.tutorialOffscreenHint(mixed, 'بطاقة بناء');
ok('enabled off-screen card keeps direction hint',
  mixedHint?.dir === 'below' &&
  mixedHint.textAr.includes('اسحب'), mixedHint?.textAr);
// Enabled visible card: glow rings it, no hint at all.
const open = [cardAt(0, false)];
ok('enabled card rings, no hint',
  !!tut.pickGlowTarget(open, 'بطاقة بناء') &&
  tut.tutorialOffscreenHint(open, 'بطاقة بناء') === null);
// No cards at all (menu closed): generic hidden stays honest.
const none = tut.tutorialOffscreenHint([], 'بطاقة بناء');
ok('closed menu keeps generic hidden hint',
  none?.textAr === 'المكان لسه مش ظاهر، افتح قائمته الأول.',
  none?.textAr);
// Folded 0x0 locked twins are not shown: generic stays.
const folded = locked.map((c) => ({ ...c, w: 0, h: 0 }));
ok('folded locked twins keep generic hidden',
  tut.tutorialOffscreenHint(folded, 'بطاقة بناء')?.textAr ===
    'المكان لسه مش ظاهر، افتح قائمته الأول.');
// 390x844: tutorial card dodges the sheet, zero overlap.
const overlap = (a: any, b: any) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
const spot = tut.tutorialCardPlacement({ vw: 390, vh: 844,
  card: { w: 374, h: 238 }, obstacles: [sheet], target: null });
ok('390x844 zero overlap sheet', overlap(spot, sheet) === 0,
  JSON.stringify(spot));
ok('390x844 inside screen', spot.x >= 0 && spot.y >= 0 &&
  spot.x + spot.w <= 390 && spot.y + spot.h <= 844);
// 60 ticks still sound.
const { createFreshGameState, gameReducer } =
  await import('../src/game/gameState');
let s: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  s = gameReducer(s, { type: 'TICK', now: 1_700_000_000_000 + i * 1000 });
ok('60 ticks sound', !!s && typeof s.gold === 'number');
console.log(`\n${pass}/${pass + fail}`);
if (fail) process.exit(1);
