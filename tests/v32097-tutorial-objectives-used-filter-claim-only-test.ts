// V3.2097 — owner tutorial defect follow-up: «جوائز
// الأهداف» use beat ordered «بدّل فلترًا أو استلم
// جائزة», but the generic micro-use latch completed
// objectives-used on ANY button after objectives-opened
// — period tabs, objective select, personal-goal
// choose/defer, any HUD button even after closing,
// typing anywhere — with no filter switched and no
// reward claimed; filter buttons were real but carried
// no «بدّل فلتر …» name for the glow.
// Choice recorded (Ahmed choices rule): real acts kept
// instead of rewording away — each filter button named
// «بدّل فلتر …», no press finishes objectives-used,
// App latches it only from a real filter change (never
// re-pressing the active filter) or a real claim press
// inside the objectives panel while it is open.
// objectives-opened alone finishes only the door beat.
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
    "'tests/v32097-tutorial-objectives-used-filter-claim-only-test.ts'"));
const tut: any = await import('../src/game/tutorial');
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const step = tut.tutorialStepById('goals-claim');
ok('step practice flag is objectives-used',
  step?.practiceFlag === 'objectives-used', step?.practiceFlag);
ok('use label orders filter switch or claim',
  step?.useLabelAr === 'بدّل فلترًا أو استلم جائزة', step?.useLabelAr);
ok('use label under 12 words', words(step.useLabelAr) < 12);
ok('practice hint under 12 words',
  words(step.practiceHintAr) < 12, step.practiceHintAr);
ok('step text under 12 words', words(step.textAr) < 12, step.textAr);
ok('use beat rings the real filter button',
  step?.useTargetAr === 'بدّل فلتر', step?.useTargetAr);
// No press completes objectives-used — real acts do.
const counts = (flag: string, name: string, disabled = false) =>
  tut.tutorialUsePressCounts?.(flag, name, disabled);
ok('filter/claim press alone never counts',
  counts('objectives-used', 'بدّل فلتر مكتمل') === false &&
  counts('objectives-used', 'استلم الجائزة') === false);
ok('tabs/select/defer/HUD never count',
  counts('objectives-used', 'يومية مستلم 0') === false &&
  counts('objectives-used', 'أجّل الهدف والعب بحرية') === false &&
  counts('objectives-used', 'أهداف اليوم') === false &&
  counts('objectives-used', 'ذهب الخزينة') === false);
ok('close/back/cancel/skip never count',
  counts('objectives-used', 'إغلاق') === false &&
  counts('objectives-used', 'ارجع') === false);
// Only a real filter change or a real claim counts.
const act = (a: any, from?: any) =>
  tut.tutorialObjectivesUseCounts?.(a, from);
ok('real filter switch counts',
  act('done', 'all') === true && act('pending', 'done') === true &&
  act('ready', 'all') === true && act('all', 'ready') === true);
ok('re-pressing active filter never counts',
  act('all', 'all') === false && act('done', 'done') === false);
ok('real claim press counts', act('claim') === true);
ok('unknown/empty/null never count',
  act('') === false && act(null) === false &&
  act(undefined) === false && act('daily', 'all') === false &&
  act('done', 'bogus') === false && act('done') === false);
// Earlier steps still press-proof; next generic stays.
ok('earlier steps still press-proof',
  counts('satisfaction-used', 'اضغط سبب الأكل') === false &&
  counts('palace-used', 'افتح مكتب العمل') === false);
ok('other used steps keep generic press',
  counts('notifications-used', 'تنبيه') === false);
// Filter buttons named; real acts carry to App, which
// latches only while the objectives panel is open.
const panel = readFileSync('src/components/Objectives.tsx', 'utf8');
ok('filter buttons named for the glow',
  panel.includes('aria-label={`بدّل فلتر ${f.labelAr}`}'));
ok('filter switch reports real change only',
  panel.includes('onTutorialObjectivesUse?.(f.id, goalFilter)'));
ok('claim presses report the real act',
  (panel.match(/onTutorialObjectivesUse\?\.\('claim'\)/g) ?? [])
    .length >= 4);
const app = readFileSync('src/App.tsx', 'utf8');
ok('App latches objectives-used from real act',
  app.includes('tutorialObjectivesUseCounts(act, fromFilter)') &&
  app.includes("'objectives-used'"));
ok('latch only while objectives panel open',
  app.includes('if (objectivesOpen &&') &&
  app.indexOf('if (objectivesOpen &&') <
    app.indexOf('tutorialObjectivesUseCounts(act, fromFilter)'));
ok('objectives-opened door stays separate',
  app.includes("[objectivesOpen, 'objectives-opened']"));
const overlay = readFileSync(
  'src/components/TutorialOverlay.tsx', 'utf8');
ok('overlay applies press classifier',
  overlay.includes('tutorialUsePressCounts(flag, name'));
// Beats: door alone leaves use current; real act
// finishes every beat, even done directly.
const opened = tut.tutorialBeats(step, [], ['objectives-opened'], 2);
ok('objectives-opened alone leaves use beat current',
  tut.currentTutorialBeat(opened)?.id === 'use',
  JSON.stringify(opened));
const used = tut.tutorialBeats(step, [],
  ['objectives-opened', 'objectives-used'], 2);
ok('objectives-used finishes every beat',
  tut.currentTutorialBeat(used) === null, JSON.stringify(used));
const direct = tut.tutorialBeats(step, [], ['objectives-used'], 2);
ok('direct real act finishes every beat',
  tut.currentTutorialBeat(direct) === null, JSON.stringify(direct));
// 390x844: goals panel fixed top 210 left 12 w 340,
// max-h calc(100dvh-222px)=622; header ~64 + tabs ~52,
// filter row approx x=24 y=350 w=316 h=44. While
// waiting the tutorial card is compact ~96px. Card
// inside screen, zero overlap with filter row.
const panelBox = { x: 12, y: 210, w: 340, h: 622 };
const filterRow = { x: 24, y: 350, w: 316, h: 44 };
const overlap = (a: any, b: any) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
const spot = tut.tutorialCardPlacement({ vw: 390, vh: 844,
  card: { w: 374, h: 96 }, obstacles: [panelBox],
  target: filterRow });
ok('390x844 zero overlap card filter row',
  overlap(spot, filterRow) === 0, JSON.stringify(spot));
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
