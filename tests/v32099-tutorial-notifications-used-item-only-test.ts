// V3.2099 — owner tutorial defect follow-up:
// «التنبيهات» use beat ordered «اضغط تنبيهًا وروح
// لعلاجه», but the generic micro-use latch completed
// notifications-used on ANY button after
// notifications-opened — close-adjacent HUD buttons,
// system-notice «فحص», dev-news publish typing/press,
// any button even after closing — with no waiting
// item pressed; waiting rows carried no «اضغط تنبيه»
// name for the glow, and the empty state (nothing
// awaiting) was text only with no safe act at all,
// so a player with no items could never do the
// ordered press.
// Choice recorded (Ahmed choices rule): real act
// kept instead of rewording away — empty state gets
// a safe «روح للمستشار» button (the fax/remedy
// place, spends nothing, named «اضغط تنبيه: روح
// للمستشار» so the glow rings it), waiting rows are
// named «اضغط تنبيه: …» and report their real item
// id, no press finishes notifications-used, App
// latches it only from that navigate press carrying
// a really-listed waiting item id (or the
// empty-state act) while the panel is open;
// notifications-opened alone finishes only the door.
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
    "'tests/v32099-tutorial-notifications-used-item-only-test.ts'"));
const tut: any = await import('../src/game/tutorial');
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const step = tut.tutorialStepById('alerts-guide');
ok('step practice flag is notifications-used',
  step?.practiceFlag === 'notifications-used', step?.practiceFlag);
ok('use label orders pressing a notification',
  step?.useLabelAr === 'اضغط تنبيهًا وروح لعلاجه', step?.useLabelAr);
ok('use label under 12 words', words(step.useLabelAr) < 12);
ok('practice hint under 12 words',
  words(step.practiceHintAr) < 12, step?.practiceHintAr);
ok('step text under 12 words', words(step.textAr) < 12, step.textAr);
ok('use beat rings the real waiting row',
  step?.useTargetAr === 'اضغط تنبيه', step?.useTargetAr);
// No press completes notifications-used — the real
// navigate press does.
const counts = (flag: string, name: string, disabled = false) =>
  tut.tutorialUsePressCounts?.(flag, name, disabled);
ok('waiting-row press alone never counts generically',
  counts('notifications-used', 'اضغط تنبيه: برقية جديدة') === false);
ok('فحص/publish/HUD/typing never count',
  counts('notifications-used', 'فحص') === false &&
  counts('notifications-used', 'نشر الخبر') === false &&
  counts('notifications-used', 'افتح البورصة') === false &&
  counts('notifications-used', 'إشعارات') === false &&
  counts('notifications-used', 'ذهب الخزينة') === false);
ok('close/back/cancel/skip never count',
  counts('notifications-used', 'إغلاق') === false &&
  counts('notifications-used', 'ارجع') === false);
// Only a really-listed waiting item (or the empty
// safe act) counts.
const act = (id: any, ids: any) =>
  tut.tutorialNotificationCounts?.(id, ids);
ok('real waiting item counts',
  act('fax:1', ['fax:1', 'claim:market']) === true &&
  act('claim:market', ['fax:1', 'claim:market']) === true);
ok('empty-state safe act counts',
  act(tut.TUTORIAL_NOTIFICATIONS_EMPTY, []) === true &&
  tut.TUTORIAL_NOTIFICATIONS_EMPTY === 'empty-advisor');
ok('stale/unknown/empty/null never count',
  act('fax:gone', ['fax:1']) === false &&
  act('', ['fax:1']) === false &&
  act(null, ['fax:1']) === false &&
  act(undefined, undefined) === false &&
  act('fax:1', null) === false &&
  act('fax:1', []) === false);
// Earlier steps still press-proof; worldmap too (V3.2100).
ok('earlier steps still press-proof',
  counts('advisor-used', 'اضغط خطوة المستشار') === false &&
  counts('objectives-used', 'بدّل فلتر مكتمل') === false);
ok('worldmap press-proof since V3.2100',
  counts('worldmap-used', 'مملكة') === false);
// Panel: rows named + reporting id; empty safe act.
const panel = readFileSync('src/components/DevNewsPanel.tsx', 'utf8');
ok('waiting row named for the glow',
  panel.includes('aria-label={`اضغط تنبيه: ${action.titleAr}`}'));
ok('waiting row reports its real item id',
  panel.includes('onNavigateAction(action.target, action.id)'));
ok('empty state has safe advisor act',
  panel.includes('aria-label="اضغط تنبيه: روح للمستشار"') &&
  panel.includes("onNavigateAction('advisor', 'empty-advisor')"));
ok('empty act only in the empty state',
  panel.indexOf('لا شيء بانتظار ردّك') <
    panel.indexOf('اضغط تنبيه: روح للمستشار') &&
  panel.indexOf('اضغط تنبيه: روح للمستشار') <
    panel.indexOf('actionItems.map'));
ok('empty act is a real 44px button',
  /اضغط تنبيه: روح للمستشار"[\s\S]{0,200}min-h-11/.test(panel) ||
  /min-h-11[\s\S]{0,200}اضغط تنبيه: روح للمستشار/.test(panel));
const app = readFileSync('src/App.tsx', 'utf8');
ok('App latches notifications-used from real item only',
  app.includes('tutorialNotificationCounts(itemId,') &&
  app.includes("'notifications-used'"));
ok('latch only while notifications panel open',
  app.includes('if (notificationsOpen &&') &&
  app.indexOf('if (notificationsOpen &&') <
    app.indexOf('tutorialNotificationCounts(itemId,'));
ok('latch checks the live waiting list',
  app.includes('actionItems.map((a) => a.id)'));
ok('notifications-opened door stays separate',
  app.includes("[notificationsOpen, 'notifications-opened']"));
const overlay = readFileSync(
  'src/components/TutorialOverlay.tsx', 'utf8');
ok('overlay applies press classifier',
  overlay.includes('tutorialUsePressCounts(flag, name'));
// Beats: door alone leaves use current; real act
// finishes every beat, even done directly.
const opened = tut.tutorialBeats(step, [],
  ['notifications-opened'], 2);
ok('notifications-opened alone leaves use beat current',
  tut.currentTutorialBeat(opened)?.id === 'use',
  JSON.stringify(opened));
const used = tut.tutorialBeats(step, [],
  ['notifications-opened', 'notifications-used'], 2);
ok('notifications-used finishes every beat',
  tut.currentTutorialBeat(used) === null, JSON.stringify(used));
const direct = tut.tutorialBeats(step, [],
  ['notifications-used'], 2);
ok('direct real act finishes every beat',
  tut.currentTutorialBeat(direct) === null, JSON.stringify(direct));
// 390x844: notifications panel is a bottom sheet
// w-full=390, max-h 82dvh=692 (y=152..844); header
// ~68 (py-3 + 44px close), waiting section title
// ~20 + empty line ~18, empty-act button 44px at
// approx x=16 y=290 w=150; a waiting row approx
// x=16 y=262 w=358 h=76. While waiting the tutorial
// card is compact ~96px. Card inside screen, zero
// overlap with either target.
const panelBox = { x: 0, y: 152, w: 390, h: 692 };
const emptyButton = { x: 16, y: 290, w: 150, h: 44 };
const waitingRow = { x: 16, y: 262, w: 358, h: 76 };
const overlap = (a: any, b: any) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
for (const [name, target] of [
  ['empty-act button', emptyButton],
  ['waiting row', waitingRow],
] as const) {
  const spot = tut.tutorialCardPlacement({ vw: 390, vh: 844,
    card: { w: 374, h: 96 }, obstacles: [panelBox],
    target });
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
