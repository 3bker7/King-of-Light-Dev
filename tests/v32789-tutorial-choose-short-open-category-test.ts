// V3.2789 — tutorial journey: open beat names the category,
// choose beat stays one short instruction (V3.2527 owner law).
// Stale neighbours v32072/v32082 still demanded the category
// appended to choose, and tutorialChooseLabelAr computed the
// category then threw it away — dead code contradicting its
// own comment. One fixed glow, press-to-target unchanged.
import { readFileSync } from 'node:fs';
import {
  tutorialStepById, tutorialBeats, currentTutorialBeat,
  tutorialChooseLabelAr, tutorialCardPlacement,
} from '../src/game/tutorial';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version at least V3.2789',
  Number(GAME_VERSION.replace('V3.', '')) >= 2789, GAME_VERSION);
ok('guard in curated list',
  readFileSync('scripts/run-tests.mjs', 'utf8')
    .includes("'tests/v32789-tutorial-choose-short-open-category-test.ts'"));

const well = tutorialStepById('water-well')!;
const wrong = tutorialBeats(well, [], ['build-opened:trade'], 1);
ok('wrong category keeps open current naming food door',
  currentTutorialBeat(wrong)?.id === 'open' &&
  currentTutorialBeat(wrong)?.labelAr === 'افتح الغذاء والزراعة' &&
  currentTutorialBeat(wrong)?.targetAr === 'الغذاء والزراعة');
const right = tutorialBeats(well, [], ['build-opened:food'], 1);
ok('right category advances to short choose',
  currentTutorialBeat(right)?.id === 'choose' &&
  currentTutorialBeat(right)?.labelAr === 'اختر بطاقة بئر ماء',
  currentTutorialBeat(right)?.labelAr);
ok('choose label short for every walked theme',
  tutorialChooseLabelAr('house', 'بيت') === 'اختر بطاقة بيت' &&
  tutorialChooseLabelAr('cemetery', 'مقبرة') === 'اختر بطاقة مقبرة');
ok('choose still rings its own card only',
  right.find((b) => b.id === 'choose')?.targetAr ===
    'بطاقة بناء بئر ماء');

const tut = readFileSync('src/game/tutorial.ts', 'utf8');
ok('no dead category computation in choose label',
  !tut.includes('const catAr = tutorialCategoryAr(theme);\n  return `اختر بطاقة ${name}`;'));

// 390x844 + 844x390: card dodges the return pill band
// (left-3, bottom 150px, min-h-11) with zero overlap.
for (const [vw, vh] of [[390, 844], [844, 390]] as const) {
  const pill = { x: 12, y: vh - 150 - 44, w: 120, h: 44 };
  const place = tutorialCardPlacement({
    vw, vh, card: { w: 360, h: 77 },
    obstacles: [pill], target: null, safeTop: 210,
  });
  const overlap = place.x < pill.x + pill.w &&
    place.x + place.w > pill.x &&
    place.y < pill.y + pill.h && place.y + place.h > pill.y;
  ok(`card zero overlap return pill ${vw}x${vh}`, !overlap,
    JSON.stringify(place));
  ok(`card inside screen ${vw}x${vh}`,
    place.x >= 0 && place.y >= 0 &&
    place.x + place.w <= vw && place.y + place.h <= vh);
}

const T = Date.UTC(2026, 11, 28, 12);
let sim: any = createFreshGameState(T);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
ok('60 ticks bounded',
  Number.isFinite(sim.gold) && sim.citizens.length > 0 &&
  sim.satisfaction >= 0 && sim.satisfaction <= 100,
  `gold=${sim.gold} pop=${sim.citizens.length} sat=${sim.satisfaction}`);
console.log(`60-tick gold=${sim.gold} pop=${sim.citizens.length} sat=${sim.satisfaction}`);

console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
