// V3.2078 — owner tutorial defect follow-up: the 8s idle hint
// always said «بص على المكان المضيء», but the place beat
// (حطه على علامة زرقاء) and the micro-use beat glow nothing
// (targetAr '' — blue marks live on the canvas, the use is
// inside the open place), so a stuck player was told to look
// at a glow that does not exist, and at 40s ordered «اضغط»
// for a placement that is not a press. No-glow beats now name
// the real action at level 1, and placement is never a press
// order; glowing beats keep the gentle line unchanged.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version is V3.2078', GAME_VERSION === 'V3.2078', GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v32078-tutorial-idle-no-glow-test.ts'"));
const tut: any = await import('../src/game/tutorial');
const step = (id: string) => tut.tutorialStepById(id);
// Place beat: build menu opened + card chosen, not yet placed.
const well = step('water-well');
const placeBeats = tut.tutorialBeats(well, [],
  ['build-opened', 'theme-chosen:well'], 1);
ok('place beat current, glows nothing',
  tut.currentTutorialBeat(placeBeats)?.id === 'place' &&
  tut.currentTutorialBeat(placeBeats)?.targetAr === '',
  JSON.stringify(placeBeats));
const hp = (ms: number) => tut.tutorialIdleHint(well, placeBeats, ms);
ok('place 8s names the placement, no fake glow',
  hp(8000)?.level === 1 && hp(8000)?.textAr.includes('علامة زرقاء') &&
  !hp(8000)?.textAr.includes('المضيء'), hp(8000)?.textAr);
ok('place 40s is not a press order',
  hp(40000)?.level === 3 && !hp(40000)?.textAr.startsWith('اضغط') &&
  hp(40000)?.textAr.includes('علامة زرقاء'), hp(40000)?.textAr);
// Micro-use beat: door opened, use not yet done, glows nothing.
const advisor = step('advisor-goals');
const useBeats = tut.tutorialBeats(advisor, [], ['advisor-opened'], 1);
ok('use beat current, glows nothing',
  tut.currentTutorialBeat(useBeats)?.id === 'use' &&
  tut.currentTutorialBeat(useBeats)?.targetAr === '',
  JSON.stringify(useBeats));
const hu = (ms: number) => tut.tutorialIdleHint(advisor, useBeats, ms);
ok('use 8s names the use, no fake glow',
  hu(8000)?.level === 1 &&
  hu(8000)?.textAr.includes(useBeats[1].labelAr) &&
  !hu(8000)?.textAr.includes('المضيء'), hu(8000)?.textAr);
ok('use 40s keeps the press order',
  hu(40000)?.level === 3 && hu(40000)?.textAr.startsWith('اضغط'),
  hu(40000)?.textAr);
// Glowing beat keeps the gentle line: open beat rings the door.
const openBeats = tut.tutorialBeats(well, [], [], 1);
const ho = (ms: number) => tut.tutorialIdleHint(well, openBeats, ms);
ok('glowing beat 8s still points at the glow',
  ho(8000)?.textAr.includes('المضيء'), ho(8000)?.textAr);
ok('no hint before 8s idle', !hp(7000) && !hu(7000));
for (const h of [hp, hu, ho])
  for (const ms of [8000, 20000, 40000])
    ok(`idle line under 12 words ${ms}`,
      (h(ms)?.textAr ?? 'x '.repeat(13)).split(/\s+/).length < 12,
      h(ms)?.textAr);
// 390x844: card with beats + idle line dodges sheet + target.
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
// 60 ticks still sound.
const { createFreshGameState, gameReducer } =
  await import('../src/game/gameState');
let s: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  s = gameReducer(s, { type: 'TICK', now: 1_700_000_000_000 + i * 1000 });
ok('60 ticks sound', !!s && typeof s.gold === 'number');
console.log(`\n${pass}/${pass + fail}`);
if (fail) process.exit(1);
