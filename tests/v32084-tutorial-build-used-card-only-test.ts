// V3.2084 — owner tutorial defect follow-up: «ابنِ من هنا»
// use beat orders «اختر أي بطاقة مبنى» and the glow rings a
// building card (V3.2081), but the micro-use latch completed
// build-used on ANY control press after the menu opened —
// the «؟» info button, another category door, a bridge card
// or any HUD button finished the step (and its 2-gold gift)
// with no building chosen. Team research proved it
// literally; choice recorded: latch build-used from the
// real selection state (activeBuildTheme in App, beside
// theme-chosen) over an aria-label press gate, so a
// short-materials inspection at level 2+ never counts
// either. No press finishes build-used; other -used steps
// keep their generic in-place micro-use.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2802',
  Number(GAME_VERSION.replace('V3.', '')) >= 2802, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v32084-tutorial-build-used-card-only-test.ts'"));
const tut: any = await import('../src/game/tutorial');
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
// Premise literally: the step orders choosing a building card.
const menu = tut.tutorialStepById('build-menu');
ok('step practice flag is build-placed',
  menu?.practiceFlag === 'build-placed', menu?.practiceFlag);
ok('use label orders the well card',
  menu?.useLabelAr === 'اختر بطاقة بئر ماء', menu?.useLabelAr);
ok('use label under 12 words', words(menu.useLabelAr) < 12);
// The press classifier exists and is the overlay's law.
ok('press classifier exported',
  typeof tut.tutorialUsePressCounts === 'function');
const counts = (flag: string, name: string, disabled = false) =>
  tut.tutorialUsePressCounts?.(flag, name, disabled);
// No press completes build-used — real selection state does.
ok('building card press alone never counts',
  counts('build-used', 'بطاقة بناء بئر ماء بئر ماء') === false);
ok('info ? press never counts',
  counts('build-used', 'معلومات عن بئر ماء ؟') === false);
ok('category door press never counts',
  counts('build-used', 'الغذاء والزراعة الغذاء والزراعة') === false);
ok('bridge card press never counts',
  counts('build-used', ' كوبري خشبي 10 ذهب') === false);
ok('details press never counts',
  counts('build-used', ' تفاصيل القائمة') === false);
ok('any other button never counts',
  counts('build-used', 'الأهداف أهداف اليوم') === false);
ok('locked disabled card never counts',
  counts('build-used', 'بطاقة بناء عيادة عيادة', true) === false);
ok('close/back/cancel/skip never count',
  counts('build-used', 'إغلاق') === false &&
  counts('build-used', 'ارجع') === false &&
  counts('build-used', 'إلغاء بئر ماء') === false &&
  counts('build-used', 'تخطي') === false);
// Other -used steps keep generic in-place micro-use.
ok('other used steps keep generic press',
  counts('bourse-used', 'قمح قمح') === false &&
  counts('notifications-used', 'تنبيه') === false);
ok('other used steps still refuse close',
  counts('bourse-used', 'إغلاق') === false);
// Overlay really applies the classifier (not a dead helper).
const overlay = readFileSync('src/components/TutorialOverlay.tsx', 'utf8');
ok('overlay applies press classifier',
  overlay.includes('tutorialUsePressCounts(flag, name'));
const dock = readFileSync('src/components/BuildDock.tsx', 'utf8');
ok('dock card aria-label premise',
  dock.includes('aria-label={`بطاقة بناء ${STRINGS.themes[id].name}`}'));
// App latches build-used from real selection state only.
const app = readFileSync('src/App.tsx', 'utf8');
ok('App latches build-used on activeBuildTheme',
  app.includes("[!!activeBuildTheme, 'build-used']"));
ok('short-materials inspection never selects',
  dock.includes('onInspectShortTheme(inspectedShortTheme === id ? null : id);'));
// Beats unchanged: open then choose, done only on build-used.
const opened = tut.tutorialBeats(menu, [], ['build-opened:food'], 1);
ok('opened alone leaves choose beat current',
  tut.currentTutorialBeat(opened)?.id === 'choose',
  JSON.stringify(opened));
const used = tut.tutorialBeats(menu, [],
  ['build-opened:food', 'build-used', 'build-placed'], 1);
ok('build-placed finishes every beat',
  tut.currentTutorialBeat(used) === null, JSON.stringify(used));
// 390x844: card inside sheet, tutorial card zero overlap.
const sheet = { x: 0, y: 470, w: 390, h: 374 };
const card = { label: 'بطاقة بناء بئر ماء', x: 16, y: 500,
  w: 358, h: 84, vw: 390, vh: 844, clip: sheet,
  insideTutorial: false, disabled: false, card: true };
ok('390x844 glow rings the building card',
  tut.pickGlowTarget([card], 'بطاقة بناء')?.label === card.label);
const overlap = (a: any, b: any) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
const spot = tut.tutorialCardPlacement({ vw: 390, vh: 844,
  card: { w: 374, h: 238 }, obstacles: [sheet], target: card });
ok('390x844 zero overlap sheet', overlap(spot, sheet) === 0,
  JSON.stringify(spot));
ok('390x844 zero overlap glowing card',
  overlap(spot, card) === 0, JSON.stringify(spot));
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
