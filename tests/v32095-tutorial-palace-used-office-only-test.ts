// V3.2095 — owner tutorial defect follow-up: «مكاتب
// المملكة» use beat ordered «افتح مكتبًا من المكاتب», but
// the generic micro-use latch completed palace-used on
// ANY button after palace-opened — the bank chip, any
// palace-card button, or any HUD button even after
// closing — with no office ever entered. The door flag
// palace-opened (palace card open) and real office entry
// (openOfficeTab) were never separated, and the office
// chips carried no «افتح مكتب …» name for the glow.
// Choice recorded (Ahmed choices rule): real office entry
// kept instead of rewording away — each office chip is
// named «افتح مكتب …», no press finishes palace-used,
// App latches it only when openOfficeTab is a real
// office tab, however the player got there (palace grid,
// search, side menu, advisor). palace-opened alone
// finishes only the door beat.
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
  runTests.includes("'tests/v32095-tutorial-palace-used-office-only-test.ts'"));
const tut: any = await import('../src/game/tutorial');
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const step = tut.tutorialStepById('palace-offices');
ok('step practice flag is palace-used',
  step?.practiceFlag === 'palace-used', step?.practiceFlag);
ok('use label orders opening an office',
  step?.useLabelAr === 'افتح مكتبًا من المكاتب', step?.useLabelAr);
ok('use label under 12 words', words(step.useLabelAr) < 12);
ok('practice hint under 12 words',
  words(step.practiceHintAr) < 12, step.practiceHintAr);
ok('step text under 12 words', words(step.textAr) < 12, step.textAr);
ok('use beat rings the real office chip',
  step?.useTargetAr === 'افتح مكتب', step?.useTargetAr);
// No press completes palace-used — real office entry does.
const counts = (flag: string, name: string, disabled = false) =>
  tut.tutorialUsePressCounts?.(flag, name, disabled);
ok('office-chip press alone never counts',
  counts('palace-used', 'افتح مكتب العمل العمل 0') === false);
ok('bank/HUD/any press never count',
  counts('palace-used', 'قصر الشعب وبنك الشعب جاهز') === false &&
  counts('palace-used', 'الأهداف أهداف اليوم') === false &&
  counts('palace-used', 'مكاتب المملكة') === false);
ok('close/back/cancel/skip never count',
  counts('palace-used', 'إغلاق') === false &&
  counts('palace-used', 'ارجع') === false);
// Only a real office tab counts.
const office = (tab: any) => tut.tutorialPalaceOfficeCounts?.(tab);
ok('real office tabs count',
  office('labor') === true && office('housing') === true &&
  office('marriage') === true && office('police') === true &&
  office('travel') === true && office('citizens') === true &&
  office('eternal') === true && office('shares') === true &&
  office('possessions') === true);
ok('unknown/empty/null never count',
  office('') === false && office(null) === false &&
  office(undefined) === false && office('palace') === false &&
  office('bank') === false);
// Earlier steps still press-proof; next generic stays.
ok('earlier steps still press-proof',
  counts('diamond-used', 'اضغط حزمة حزمة الفراعنة') === false &&
  counts('provinces-used', 'اضغط ولاية ولاية القصر') === false);
ok('other used steps keep generic press',
  counts('notifications-used', 'تنبيه') === false);
// Office chips are named; App latches palace-used only
// from real office entry, palace-opened stays separate.
const inspector = readFileSync('src/components/Inspector.tsx', 'utf8');
ok('office chips named for the glow',
  inspector.includes('افتح مكتب العمل') &&
  inspector.includes('افتح مكتب الإسكان') &&
  inspector.includes('افتح مكتب الزواج') &&
  inspector.includes('افتح مكتب الشرطة'));
const app = readFileSync('src/App.tsx', 'utf8');
ok('App latches palace-used from real office tab',
  app.includes('tutorialPalaceOfficeCounts(openOfficeTab)') &&
  app.includes("'palace-used'"));
ok('palace-opened door stays separate',
  app.includes("[palacePanelOpen, 'palace-opened']"));
const overlay = readFileSync('src/components/TutorialOverlay.tsx', 'utf8');
ok('overlay applies press classifier',
  overlay.includes('tutorialUsePressCounts(flag, name'));
// Beats: door alone leaves use current; office entry
// finishes every beat, even entered directly.
const opened = tut.tutorialBeats(step, [], ['palace-opened'], 2);
ok('palace-opened alone leaves use beat current',
  tut.currentTutorialBeat(opened)?.id === 'use',
  JSON.stringify(opened));
const used = tut.tutorialBeats(step, [],
  ['palace-opened', 'palace-used'], 2);
ok('palace-used finishes every beat',
  tut.currentTutorialBeat(used) === null, JSON.stringify(used));
const direct = tut.tutorialBeats(step, [], ['palace-used'], 2);
ok('direct office entry finishes every beat',
  tut.currentTutorialBeat(direct) === null, JSON.stringify(direct));
// 390x844: palace card panel approx x=12 w=366; office
// chip approx x=26 y=420 w=160 h=44 (grid-cols-2,
// min-h-11). While waiting the tutorial card is compact
// ~96px. Card inside screen, zero overlap with chip.
const panelBox = { x: 12, y: 76, w: 366, h: 692 };
const chip = { x: 26, y: 420, w: 160, h: 44 };
const overlap = (a: any, b: any) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
const spot = tut.tutorialCardPlacement({ vw: 390, vh: 844,
  card: { w: 374, h: 96 }, obstacles: [panelBox],
  target: chip });
ok('390x844 zero overlap card office chip',
  overlap(spot, chip) === 0, JSON.stringify(spot));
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
