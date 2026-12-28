// V3.2065 — owner defect: tutorial steps were one lecture, not
// guided beats. Build steps now walk open -> choose the building
// card itself (glow on the card) -> place on a blue mark, each
// beat verified by a real flag/theme, never by press alone.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2805',
  Number(GAME_VERSION.replace('V3.', '')) >= 2805, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v32065-tutorial-sub-beats-test.ts'"));
const tut: any = await import('../src/game/tutorial');
const well = tut.tutorialStepById('water-well');
ok('beats exist', typeof tut.tutorialBeats === 'function');
const b0 = tut.tutorialBeats?.(well, [], []) ?? [];
ok('three beats open/choose/place',
  b0.map((b: any) => b.id).join(',') === 'open,choose,place',
  JSON.stringify(b0));
ok('first beat open, glow build menu',
  b0[0]?.done === false && b0[0]?.targetAr === 'الغذاء والزراعة');
const b1 = tut.tutorialBeats?.(well, [], ['build-opened:food']) ?? [];
ok('after open, choose beat glows the well card itself',
  b1[0]?.done === true && b1[1]?.done === false &&
  b1[1]?.targetAr === 'بطاقة بناء بئر ماء', JSON.stringify(b1));
const b2 = tut.tutorialBeats?.(well, [],
  ['build-opened:food', 'theme-chosen:well']) ?? [];
ok('after choose, place beat current with no fake glow',
  b2[1]?.done === true && b2[2]?.done === false &&
  b2[2]?.targetAr === '', JSON.stringify(b2));
const b3 = tut.tutorialBeats?.(well, ['well'], []) ?? [];
ok('standing building completes every beat',
  b3.every((b: any) => b.done), JSON.stringify(b3));
ok('current beat helper',
  tut.currentTutorialBeat?.(b1)?.id === 'choose');
const plain = tut.tutorialStepById('welcome-treasury');
// V3.2747: welcome walks one real treasury press now.
ok('welcome has one open beat',
  (tut.tutorialBeats?.(plain, [], []) ?? []).length === 1 &&
  tut.tutorialBeats?.(plain, [], [])[0]?.id === 'open');
for (const b of b0)
  ok(`beat line under 12 words: ${b.id}`,
    b.labelAr.split(/\s+/).length < 12, b.labelAr);
// 390x844: card (with beat chips, taller) never overlaps the
// build sheet or the glowing card when a safe corner exists.
const overlap = (a: any, b: any) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
const sheet = { x: 0, y: 470, w: 390, h: 374 };
const cardTarget = { x: 16, y: 520, w: 358, h: 84 };
const spot = tut.tutorialCardPlacement({ vw: 390, vh: 844,
  card: { w: 374, h: 210 }, obstacles: [sheet], target: cardTarget });
ok('390x844 zero overlap sheet', overlap(spot, sheet) === 0,
  JSON.stringify(spot));
ok('390x844 zero overlap glowing card',
  overlap(spot, cardTarget) === 0, JSON.stringify(spot));
ok('390x844 card inside screen',
  spot.x >= 0 && spot.y >= 0 && spot.x + spot.w <= 390 &&
  spot.y + spot.h <= 844, JSON.stringify(spot));
const overlay = readFileSync('src/components/TutorialOverlay.tsx', 'utf8');
ok('overlay rings current beat target',
  overlay.includes('currentTutorialBeat') &&
  overlay.includes('beatTargetAr'));
ok('overlay shows beat chips', overlay.includes('tutorial-beats'));
const dock = readFileSync('src/components/BuildDock.tsx', 'utf8');
ok('building card carries its own label',
  dock.includes('بطاقة بناء ${STRINGS.themes[id].name}'));
const app = readFileSync('src/App.tsx', 'utf8');
ok('app latches chosen theme flag',
  app.includes('theme-chosen:'));
const { createFreshGameState, gameReducer } =
  await import('../src/game/gameState');
let s: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  s = gameReducer(s, { type: 'TICK', now: 1_700_000_000_000 + i * 1000 });
ok('60 ticks sound', !!s && typeof s.gold === 'number');
console.log(`\n${pass}/${pass + fail}`);
if (fail) process.exit(1);
