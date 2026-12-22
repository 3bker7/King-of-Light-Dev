// V3.2324 — tutorial card compacts while build sheet open.
// Instinct live 390x844: card [8,80,374x235.3] with the
// build sheet open covers 81.6% of the «أهداف اليوم»
// chip and steals its taps. Roots verified literally:
// tutorialSafeTop = header44 + ticker28 + 8 = 80 hard
// floor (tutorial.ts tutorialSafeTop); placement scores
// absolute overlap area x4 (target x8) with no ratio
// weight (tutorialCardPlacement); the free band between
// the menu/goals row bottom (202) and the build sheet
// top (~402) is ~200px < card 235.3, so zero overlap is
// geometrically impossible at full height. Full hide is
// HOLD: the lesson orders opening the build sheet and
// choosing a card, the glow rings that card. Fix:
// partial compact while the phone build sheet is open
// (App passes isNarrow && openBuildCategory) — hide
// explanation text, progress dots, reaction/idle lines
// and the options row, keep title + beat chips +
// فهمت/تخطي (waiting precedent, TutorialOverlay compact
// p-2). Compact height ~120 (<=176 even with 2-row
// beats/title) fits the 200 band; placement measures
// offsetHeight live every 400ms, so it re-seats into
// the band. Compact triggers on sheet open (dock press),
// never on the فهمت press itself, so فهمت does not jump
// out from under the player's thumb (V3.2291 law).
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
import {
  tutorialCardPlacement, tutorialSafeTop,
} from '../src/game/tutorial';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version is V3.2324', GAME_VERSION === 'V3.2324', GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v32324-tutorial-build-sheet-compact-test.ts'"));
const tut = readFileSync('src/components/TutorialOverlay.tsx', 'utf8');
const app = readFileSync('src/App.tsx', 'utf8');
ok('App passes narrow build-sheet state',
  app.includes('buildSheetOpen={isNarrow && !!openBuildCategory}'));
ok('overlay compact = waiting or build sheet',
  tut.includes('buildSheetOpen = false') &&
  tut.includes('const compact = waiting || buildSheetOpen;') &&
  tut.includes("${compact ? 'tutorial-compact p-2'"));
ok('compact hides text/dots/reaction/idle/options',
  tut.includes('{!compact && (') &&
  tut.includes('{!compact && !jitStepId && !replay && (') &&
  tut.includes('{showMore && !compact && !jitStepId && !replay && (') &&
  !tut.includes('{!waiting && (\n          <p className="mt-1 text-sm font-bold'));
ok('title/beats/buttons survive compact',
  tut.includes('{step.titleAr}') &&
  tut.includes('className="tutorial-beats mt-1.5 flex flex-wrap gap-1"') &&
  tut.includes('onClick={understood}') &&
  tut.includes('onClick={skipChapter}'));
ok('options visibility follows compact',
  tut.includes('const optionsVisible = active && showMore && !compact'));
ok('placement measures live offsetHeight',
  tut.includes('h: cardEl?.offsetHeight || 170'));
// 390x844 identity model (proven classes + Instinct live
// rect + real placement function, not live DOM).
const safeTop = tutorialSafeTop(
  { x: 0, y: 0, w: 390, h: 44 }, { x: 0, y: 44, w: 390, h: 28 });
ok('safeTop is 80', safeTop === 80, String(safeTop));
const obstacles = [
  { x: 0, y: 0, w: 390, h: 44 },      // header
  { x: 0, y: 44, w: 390, h: 28 },     // ticker
  { x: 0, y: 158, w: 390, h: 44 },    // menu/goals row
  { x: 0, y: 402, w: 390, h: 386 },   // build sheet + dock
];
const target = { x: 16, y: 450, w: 170, h: 90 };
const overlap = (r: any, o: any) =>
  Math.max(0, Math.min(r.x + r.w, o.x + o.w) - Math.max(r.x, o.x)) *
  Math.max(0, Math.min(r.y + r.h, o.y + o.h) - Math.max(r.y, o.y));
// Any seat y>=safeTop80 at h235.3 either starts above
// the goals-row bottom 202 (bottom >315, so it covers
// the row) or at/below 202 (bottom >=437, so it covers
// the sheet top 402): zero overlap is impossible.
ok('full card cannot clear row+sheet (band 200 < 235.3)',
  402 - 202 === 200 && 235.3 > 200 &&
  80 + 235.3 > 202 && 202 + 235.3 > 402);
for (const h of [120, 176]) {
  const spot = tutorialCardPlacement({ vw: 390, vh: 844,
    card: { w: 374, h }, obstacles, target, safeTop });
  ok(`compact h${h} seats in band, zero overlap`,
    spot.y >= 202 && spot.y + h <= 402 &&
    obstacles.every((o) => overlap(spot, o) === 0) &&
    overlap(spot, target) === 0,
    JSON.stringify(spot));
}
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let k = 0; k < 60; k++)
  sim = gameReducer(sim, { type: 'TICK', now: t0 + k * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v32324 ok ${pass}/${pass}`);
if (fail) process.exit(1);
