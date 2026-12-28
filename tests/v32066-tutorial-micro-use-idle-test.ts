// V3.2066 — owner defect: tutorial finished by opening a door,
// and stood mute when the player idled. Flag steps now need a
// real micro-use inside the place (open beat -> use beat), and
// idle time escalates the hint in three honest levels.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2066',
  Number(GAME_VERSION.replace('V3.', '')) >= 2066, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v32066-tutorial-micro-use-idle-test.ts'"));
const tut: any = await import('../src/game/tutorial');
// No step finishes by merely opening its door any more
// (welcome treasury press is the V3.2747 real-event law).
const doorOnly = tut.TUTORIAL_STEPS.filter((s: any) =>
  /-opened$/.test(s.practiceFlag ?? '') &&
  !['building-info-opened', 'treasury-opened'].includes(s.practiceFlag));
ok('no door-open practice remains', doorOnly.length === 0,
  JSON.stringify(doorOnly.map((s: any) => s.id)));
const advisor = tut.tutorialStepById('advisor-goals');
ok('advisor needs micro-use flag',
  advisor.practiceFlag === 'advisor-used', advisor.practiceFlag);
ok('opening advisor alone does not finish',
  !tut.practiceDone(advisor, [], ['advisor-opened']));
ok('using advisor finishes',
  tut.practiceDone(advisor, [], ['advisor-opened', 'advisor-used']));
const b0 = tut.tutorialBeats(advisor, [], []);
ok('flag step beats open then use',
  b0.map((b: any) => b.id).join(',') === 'open,use',
  JSON.stringify(b0));
const b1 = tut.tutorialBeats(advisor, [], ['advisor-opened']);
ok('after open, use beat current with its label',
  b1[0]?.done && !b1[1]?.done && (b1[1]?.labelAr.length ?? 0) > 3 &&
  tut.currentTutorialBeat(b1)?.id === 'use', JSON.stringify(b1));
const b2 = tut.tutorialBeats(advisor, [],
  ['advisor-opened', 'advisor-used']);
ok('micro-use completes both beats', b2.every((b: any) => b.done));
for (const s of tut.TUTORIAL_STEPS)
  for (const b of tut.tutorialBeats(s, [], []))
    ok(`beat under 12 words ${s.id}:${b.id}`,
      b.labelAr.split(/\s+/).length < 12, b.labelAr);
// Escalating idle hint: quiet, gentle, specific, explicit.
ok('idle hint helper exists',
  typeof tut.tutorialIdleHint === 'function');
const h = (ms: number) => tut.tutorialIdleHint?.(advisor, b1, ms);
ok('no hint before 8s idle', !h(7000));
ok('level1 gentle at 8s', h(8000)?.level === 1);
ok('level2 specific at 20s names the use',
  h(20000)?.level === 2 && h(20000)?.textAr.includes(b1[1]?.labelAr ?? '§'),
  JSON.stringify(h(20000)));
ok('level3 explicit at 40s', h(40000)?.level === 3 &&
  h(40000)?.textAr.startsWith('اضغط'), JSON.stringify(h(40000)));
for (const ms of [8000, 20000, 40000])
  ok(`idle line under 12 words ${ms}`,
    (h(ms)?.textAr ?? 'x '.repeat(13)).split(/\s+/).length < 12,
    h(ms)?.textAr);
// 390x844: taller card (beats + idle line) zero overlap.
const overlap = (a: any, b: any) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
const sheet = { x: 0, y: 470, w: 390, h: 374 };
const target = { x: 16, y: 520, w: 358, h: 84 };
const spot = tut.tutorialCardPlacement({ vw: 390, vh: 844,
  card: { w: 374, h: 238 }, obstacles: [sheet], target });
ok('390x844 zero overlap sheet', overlap(spot, sheet) === 0,
  JSON.stringify(spot));
ok('390x844 zero overlap target', overlap(spot, target) === 0,
  JSON.stringify(spot));
ok('390x844 inside screen', spot.x >= 0 && spot.y >= 0 &&
  spot.x + spot.w <= 390 && spot.y + spot.h <= 844);
const overlay = readFileSync('src/components/TutorialOverlay.tsx', 'utf8');
ok('overlay tracks idle and escalates',
  overlay.includes('tutorialIdleHint') &&
  overlay.includes('tutorial-idle-hint'));
ok('overlay latches micro-use', overlay.includes('onUse'));
const app = readFileSync('src/App.tsx', 'utf8');
ok('app receives micro-use flag', app.includes('onUse='));
const { createFreshGameState, gameReducer } =
  await import('../src/game/gameState');
let s: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  s = gameReducer(s, { type: 'TICK', now: 1_700_000_000_000 + i * 1000 });
ok('60 ticks sound', !!s && typeof s.gold === 'number');
console.log(`\n${pass}/${pass + fail}`);
if (fail) process.exit(1);
