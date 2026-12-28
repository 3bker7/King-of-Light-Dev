// V3.2096 — owner tutorial defect follow-up: «رضا الناس»
// use beat ordered «اضغط سببًا لترى علاجه», but the
// generic micro-use latch completed satisfaction-used on
// ANY button after satisfaction-opened — any HUD button
// even after closing, typing anywhere — with no reason
// ever pressed; reason buttons were real (onFix to the
// cure place) but carried no «اضغط سبب …» name for the
// glow, and onFix is shared with the population panel.
// Choice recorded (Ahmed choices rule): real reason press
// kept instead of rewording away — each reason button is
// named «اضغط سبب …», no press finishes satisfaction-used,
// App latches it only from onFix carrying a real reason
// id while hudDetail==='satisfaction', before the gold
// early branch (arrears reason routes to gold ledger).
// satisfaction-opened alone finishes only the door beat.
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
  runTests.includes("'tests/v32096-tutorial-satisfaction-used-reason-only-test.ts'"));
const tut: any = await import('../src/game/tutorial');
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const step = tut.tutorialStepById('satisfaction');
ok('step practice flag is satisfaction-used',
  step?.practiceFlag === 'satisfaction-used', step?.practiceFlag);
ok('use label orders pressing a reason',
  step?.useLabelAr === 'اضغط سببًا لترى علاجه', step?.useLabelAr);
ok('use label under 12 words', words(step.useLabelAr) < 12);
ok('practice hint under 12 words',
  words(step.practiceHintAr) < 12, step.practiceHintAr);
ok('step text under 12 words', words(step.textAr) < 12, step.textAr);
ok('use beat rings the real reason button',
  step?.useTargetAr === 'اضغط سبب', step?.useTargetAr);
// No press completes satisfaction-used — real reason does.
const counts = (flag: string, name: string, disabled = false) =>
  tut.tutorialUsePressCounts?.(flag, name, disabled);
ok('reason-button press alone never counts',
  counts('satisfaction-used', 'اضغط سبب الأكل') === false);
ok('HUD/any press never count',
  counts('satisfaction-used', 'رضا الناس 50 من 100') === false &&
  counts('satisfaction-used', 'الأهداف أهداف اليوم') === false &&
  counts('satisfaction-used', 'ذهب الخزينة') === false);
ok('close/back/cancel/skip never count',
  counts('satisfaction-used', 'إغلاق') === false &&
  counts('satisfaction-used', 'ارجع') === false);
// Only a real satisfaction reason id counts.
const reason = (id: any) => tut.tutorialSatisfactionReasonCounts?.(id);
ok('real reason ids count',
  reason('food') === true && reason('hunger') === true &&
  reason('water') === true && reason('housing') === true &&
  reason('employment') === true &&
  reason('entertainment') === true &&
  reason('arrears') === true);
ok('unknown/empty/null never count',
  reason('') === false && reason(null) === false &&
  reason(undefined) === false && reason('gold') === false &&
  reason('population') === false);
// Earlier steps still press-proof; next generic stays.
ok('earlier steps still press-proof',
  counts('palace-used', 'افتح مكتب العمل') === false &&
  counts('diamond-used', 'اضغط حزمة حزمة الفراعنة') === false);
ok('other used steps keep generic press',
  counts('notifications-used', 'تنبيه') === false);
// Reason buttons are named and carry their id; App
// latches only from onFix in the satisfaction panel,
// before the gold early branch.
const panel = readFileSync('src/components/HudDetailsPanel.tsx', 'utf8');
ok('reason buttons named for the glow',
  panel.includes('اضغط سبب ${r.labelAr}'));
ok('reason press carries its real id',
  panel.includes('onFix(r.fix, r.id)'));
const app = readFileSync('src/App.tsx', 'utf8');
ok('App latches satisfaction-used from real reason',
  app.includes('tutorialSatisfactionReasonCounts(reasonId)') &&
  app.includes("'satisfaction-used'"));
const latchAt = app.indexOf('tutorialSatisfactionReasonCounts(reasonId)');
const goldAt = app.indexOf("if (target.kind === 'gold')");
ok('latch before gold early branch',
  latchAt >= 0 && goldAt > latchAt);
ok('latch only inside satisfaction panel',
  app.includes("hudDetail === 'satisfaction' &&") &&
  app.indexOf("hudDetail === 'satisfaction' &&") < goldAt);
ok('satisfaction-opened door stays separate',
  app.includes("[hudDetail === 'satisfaction', 'satisfaction-opened']"));
const overlay = readFileSync('src/components/TutorialOverlay.tsx', 'utf8');
ok('overlay applies press classifier',
  overlay.includes('tutorialUsePressCounts(flag, name'));
// Beats: door alone leaves use current; reason press
// finishes every beat, even pressed directly.
const opened = tut.tutorialBeats(step, [], ['satisfaction-opened'], 2);
ok('satisfaction-opened alone leaves use beat current',
  tut.currentTutorialBeat(opened)?.id === 'use',
  JSON.stringify(opened));
const used = tut.tutorialBeats(step, [],
  ['satisfaction-opened', 'satisfaction-used'], 2);
ok('satisfaction-used finishes every beat',
  tut.currentTutorialBeat(used) === null, JSON.stringify(used));
const direct = tut.tutorialBeats(step, [], ['satisfaction-used'], 2);
ok('direct reason press finishes every beat',
  tut.currentTutorialBeat(direct) === null, JSON.stringify(direct));
// 390x844: hud panel approx x=8 w=374 max-h 86dvh=726
// bottom sheet y=110; reason button approx x=20 y=560
// w=350 h=110 (min-h-11, real card taller). While waiting
// the tutorial card is compact ~96px. Card inside screen,
// zero overlap with reason button.
const panelBox = { x: 8, y: 110, w: 374, h: 726 };
const reasonBtn = { x: 20, y: 560, w: 350, h: 110 };
const overlap = (a: any, b: any) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
const spot = tut.tutorialCardPlacement({ vw: 390, vh: 844,
  card: { w: 374, h: 96 }, obstacles: [panelBox],
  target: reasonBtn });
ok('390x844 zero overlap card reason button',
  overlap(spot, reasonBtn) === 0, JSON.stringify(spot));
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
