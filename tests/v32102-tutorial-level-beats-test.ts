// V3.2102 — owner tutorial defect follow-up (team
// research): «مستوى المملكة» was the only rewarded
// practice step with no beats — no progress chips, and
// the idle hint fell back to the step text, ordering
// «اضغط دلوقتي: مستواك يكبر بالأهداف…» at 40s, a press
// that does not exist. Pressing the badge alone also
// finished it without ever seeing the level details
// the hint promised («وشوفها»).
// Choice recorded (Ahmed choices rule): two real beats
// instead of one shape-only chip — press the level
// badge (door, level-opened, glow on the badge), then
// open «تفاصيل المستوى» inside the challenge goals
// (level-used, glow on its summary). No generic press
// finishes level-used; App latches it only from the
// summary's own report while the panel is open.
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
    "'tests/v32102-tutorial-level-beats-test.ts'"));
const tut: any = await import('../src/game/tutorial');
const words = (s: string) =>
  (s ?? '').split(/\s+/).filter(Boolean).length;
const step = tut.tutorialStepById('level-growth');
ok('step practice flag is level-used',
  step?.practiceFlag === 'level-used', step?.practiceFlag);
ok('reward unchanged at 3 gold', step?.rewardGold === 3);
ok('use label orders pressing level details',
  step?.useLabelAr === 'اضغط تفاصيل المستوى', step?.useLabelAr);
ok('use beat rings the details summary',
  step?.useTargetAr === 'اضغط تفاصيل المستوى', step?.useTargetAr);
ok('labels under 12 words',
  words(step.useLabelAr) < 12 &&
  words(step.practiceHintAr) < 12, step?.practiceHintAr);
// Helper: only the summary's own report counts.
const counts = tut.tutorialLevelDetailsCounts;
ok('details report counts',
  typeof counts === 'function' &&
  counts('level-details') === true);
ok('unknown/empty report never counts',
  typeof counts === 'function' &&
  counts('claim') === false && counts(null) === false &&
  counts('') === false && counts(undefined) === false);
// No press completes level-used generically.
ok('badge press never counts generically',
  tut.tutorialUsePressCounts('level-used',
    'مملكة 1 للمستوى التالي') === false);
ok('details press never counts generically',
  tut.tutorialUsePressCounts('level-used',
    'اضغط تفاصيل المستوى') === false);
// Beats: badge first (glow on badge), details second.
const fresh = tut.tutorialBeats(step, [], [], 1);
ok('two beats exist', fresh.length === 2, JSON.stringify(fresh));
ok('first beat presses the badge and rings it',
  fresh[0]?.labelAr === 'اضغط شارة المستوى فوق' &&
  fresh[0]?.targetAr === 'للمستوى التالي' &&
  fresh[0]?.done === false, JSON.stringify(fresh[0]));
ok('second beat presses details and rings summary',
  fresh[1]?.labelAr === 'اضغط تفاصيل المستوى' &&
  fresh[1]?.targetAr === 'اضغط تفاصيل المستوى' &&
  fresh[1]?.done === false, JSON.stringify(fresh[1]));
const door = tut.tutorialBeats(step, [], ['level-opened'], 1);
ok('badge alone does not finish the step',
  door[0]?.done === true && door[1]?.done === false &&
  tut.currentTutorialBeat(door)?.id === 'use' &&
  tut.practiceDone(step, [], ['level-opened']) === false,
  JSON.stringify(door));
const used = tut.tutorialBeats(step, [],
  ['level-opened', 'level-used'], 1);
ok('level-used finishes every beat',
  tut.currentTutorialBeat(used) === null &&
  tut.practiceDone(step, [], ['level-used']) === true,
  JSON.stringify(used));
// Idle hint names the real current press, never the
// step explanation text.
const idleFresh = tut.tutorialIdleHint(step, fresh, 40000);
ok('40s hint orders the badge press',
  idleFresh?.textAr === 'اضغط دلوقتي: اضغط شارة المستوى فوق',
  idleFresh?.textAr);
const idleDoor = tut.tutorialIdleHint(step, door, 40000);
ok('40s hint then orders pressing details',
  idleDoor?.textAr === 'اضغط دلوقتي: اضغط تفاصيل المستوى',
  idleDoor?.textAr);
// Wiring: badge is a real labelled button latching the
// door; summary is labelled for the glow and reports;
// App latches level-used only while the panel is open.
const topBar = readFileSync('src/components/TopBar.tsx', 'utf8');
ok('badge aria carries the glow target',
  topBar.includes('للمستوى التالي') &&
  topBar.includes('onOpenLevel'));
const objectives = readFileSync(
  'src/components/Objectives.tsx', 'utf8');
ok('details summary named for the glow',
  objectives.includes('aria-label="اضغط تفاصيل المستوى"'));
ok('summary reports its own press',
  objectives.includes("onTutorialLevelUse?.('level-details')"));
const app = readFileSync('src/App.tsx', 'utf8');
ok('badge latches door and opens challenge goals',
  app.includes("'level-opened'") &&
  app.includes("openGoalsTab('challenge')"));
ok('app latches level-used only while panel open',
  app.includes('tutorialLevelDetailsCounts') &&
  app.includes("'level-used'"));
// 390x844: badge approx x=250 y=8 w=104 h=44 in the top
// bar; goals panel approx x=12 y=64 w=366 h=560 with the
// details summary approx x=24 y=300 w=342 h=44 inside.
// Compact card ~96px: inside screen, zero overlap.
const overlap = (a: any, b: any) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
for (const [name, obstacles, target] of [
  ['level badge', [{ x: 0, y: 0, w: 390, h: 56 }],
    { x: 250, y: 8, w: 104, h: 44 }],
  ['details summary', [{ x: 12, y: 64, w: 366, h: 560 }],
    { x: 24, y: 300, w: 342, h: 44 }],
] as const) {
  const spot = tut.tutorialCardPlacement({ vw: 390, vh: 844,
    card: { w: 374, h: 96 }, obstacles: [...obstacles], target });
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
