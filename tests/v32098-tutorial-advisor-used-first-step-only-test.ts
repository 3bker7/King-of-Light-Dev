// V3.2098 — owner tutorial defect follow-up: «أنا
// معاك دايمًا» use beat ordered «اضغط خطوة يقترحها
// المستشار», but the generic micro-use latch completed
// advisor-used on ANY button after advisor-opened —
// tab switches, help toggle, other onExecuteAction
// remedies (briefing/fax), any HUD button even after
// closing, typing anywhere — with no first step
// pressed; the first-step button carried no
// «اضغط خطوة المستشار» name for the glow and lives
// only in the briefing tab.
// Choice recorded (Ahmed choices rule): real act kept
// instead of rewording away — first-step button named
// «اضغط خطوة المستشار …» (useTargetAr rings it), hint
// names the briefing tab, no press finishes
// advisor-used, App latches it only from that button's
// own report while the advisor is open; every other
// onExecuteAction never does. advisor-opened alone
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
  runTests.includes(
    "'tests/v32098-tutorial-advisor-used-first-step-only-test.ts'"));
const tut: any = await import('../src/game/tutorial');
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const step = tut.tutorialStepById('advisor-goals');
ok('step practice flag is advisor-used',
  step?.practiceFlag === 'advisor-used', step?.practiceFlag);
ok('use label orders pressing advisor step',
  step?.useLabelAr === 'اضغط خطوة يقترحها المستشار', step?.useLabelAr);
ok('use label under 12 words', words(step.useLabelAr) < 12);
ok('practice hint names briefing tab under 12 words',
  step?.practiceHintAr === 'افتح موجز المملكة واضغط خطوته.' &&
  words(step.practiceHintAr) < 12, step?.practiceHintAr);
ok('step text under 12 words', words(step.textAr) < 12, step.textAr);
ok('use beat rings the real first-step button',
  step?.useTargetAr === 'اضغط خطوة المستشار', step?.useTargetAr);
// No press completes advisor-used — the real act does.
const counts = (flag: string, name: string, disabled = false) =>
  tut.tutorialUsePressCounts?.(flag, name, disabled);
ok('first-step press alone never counts generically',
  counts('advisor-used', 'اضغط خطوة المستشار: ابنِ بئرًا') === false);
ok('tabs/help/other remedies/HUD never count',
  counts('advisor-used', 'موجز المملكة') === false &&
  counts('advisor-used', 'شغّل المساعدة') === false &&
  counts('advisor-used', 'افتح البورصة') === false &&
  counts('advisor-used', 'المستشار') === false &&
  counts('advisor-used', 'ذهب الخزينة') === false);
ok('close/back/cancel/skip never count',
  counts('advisor-used', 'إغلاق') === false &&
  counts('advisor-used', 'ارجع') === false);
// Only the first-step button's own report counts.
const act = (a: any) => tut.tutorialAdvisorFirstStepCounts?.(a);
ok('real first-step report counts', act('first-step') === true);
ok('other advisor acts never count',
  act('briefing-remedy') === false && act('fax-remedy') === false &&
  act('tab') === false && act('help-toggle') === false);
ok('unknown/empty/null never count',
  act('') === false && act(null) === false &&
  act(undefined) === false && act('first') === false);
// Earlier steps still press-proof; next generic stays.
ok('earlier steps still press-proof',
  counts('objectives-used', 'بدّل فلتر مكتمل') === false &&
  counts('satisfaction-used', 'اضغط سبب الأكل') === false);
ok('other used steps keep generic press',
  counts('notifications-used', 'تنبيه') === false &&
  counts('worldmap-used', 'مملكة') === false);
// First-step button named and reporting; no other
// onExecuteAction site reports the tutorial act.
const panel = readFileSync('src/components/AdvisorOverlay.tsx', 'utf8');
ok('first-step button named for the glow',
  panel.includes('aria-label={`اضغط خطوة المستشار: ${step.buttonAr}`}'));
ok('first-step button reports the real act once',
  (panel.match(/onTutorialAdvisorUse\?\.\('first-step'\)/g) ?? [])
    .length === 1);
ok('report sits on the first-step button only',
  panel.indexOf("onTutorialAdvisorUse?.('first-step')") <
    panel.indexOf('onExecuteAction(step.action') &&
  panel.indexOf("onTutorialAdvisorUse?.('first-step')") >
    panel.indexOf('deriveFirstStep(state'));
const app = readFileSync('src/App.tsx', 'utf8');
ok('App latches advisor-used from first step only',
  app.includes('tutorialAdvisorFirstStepCounts(source)') &&
  app.includes("'advisor-used'"));
ok('latch only while advisor panel open',
  app.includes('if (advisorOverlayOpen &&') &&
  app.indexOf('if (advisorOverlayOpen &&') <
    app.indexOf('tutorialAdvisorFirstStepCounts(source)'));
ok('advisor-opened door stays separate',
  app.includes("[advisorOverlayOpen, 'advisor-opened']"));
const overlay = readFileSync(
  'src/components/TutorialOverlay.tsx', 'utf8');
ok('overlay applies press classifier',
  overlay.includes('tutorialUsePressCounts(flag, name'));
// Beats: door alone leaves use current; real act
// finishes every beat, even done directly.
const opened = tut.tutorialBeats(step, [], ['advisor-opened'], 2);
ok('advisor-opened alone leaves use beat current',
  tut.currentTutorialBeat(opened)?.id === 'use',
  JSON.stringify(opened));
const used = tut.tutorialBeats(step, [],
  ['advisor-opened', 'advisor-used'], 2);
ok('advisor-used finishes every beat',
  tut.currentTutorialBeat(used) === null, JSON.stringify(used));
const direct = tut.tutorialBeats(step, [], ['advisor-used'], 2);
ok('direct real act finishes every beat',
  tut.currentTutorialBeat(direct) === null, JSON.stringify(direct));
// 390x844: advisor panel fixed inset p-3, w 366,
// max-h 86dvh=726 centered (x=12, y~59); hero ~68 +
// tabs ~56 + body pad, first-step card title/reason/
// cost above its 44px button approx x=24 y=330 w=342.
// While waiting the tutorial card is compact ~96px.
// Card inside screen, zero overlap with the button.
const panelBox = { x: 12, y: 59, w: 366, h: 726 };
const stepButton = { x: 24, y: 330, w: 342, h: 44 };
const overlap = (a: any, b: any) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
const spot = tut.tutorialCardPlacement({ vw: 390, vh: 844,
  card: { w: 374, h: 96 }, obstacles: [panelBox],
  target: stepButton });
ok('390x844 zero overlap card first-step button',
  overlap(spot, stepButton) === 0, JSON.stringify(spot));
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
