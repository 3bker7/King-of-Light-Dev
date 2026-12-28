// V3.2400 — tutorial card dodges the provinces chip.
// Team audit candidate, verified in source at V3.2399
// (e6bbfc8c): the goals chip carries data-ui="goals-chip"
// and the obstacle registry reads it, but its row sibling
// ProvincePanelChip («الولايات», min-h-11) had no data-ui
// tag and no registry selector — placement was blind to
// it, so in crowded landscape geometry the card rested
// over the chip stealing its taps (team model: 4840px2 =
// the whole 110x44 chip; pinned-class model below:
// 3432px2 blind, 0 registered). Fix is the V3.2377 /
// V3.2381 pattern only: tag data-ui="provinces-chip" +
// one registry selector. No gate: the provinces lesson
// practices through this very chip, gating would hide
// guidance during its own practice. No aria-label, no
// -used latch, no economy/face change.
// Choice recorded (Ahmed rule): tag-only over gating
// (hides the lesson) and over moving the chip row
// (owner layout, bigger blast radius).
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { tutorialCardPlacement } from '../src/game/tutorial';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const chip = readFileSync('src/components/ProvincePanel.tsx', 'utf8');
const goals = readFileSync('src/components/Objectives.tsx', 'utf8');
const overlay = readFileSync(
  'src/components/TutorialOverlay.tsx', 'utf8');
const app = readFileSync('src/App.tsx', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('version at least V3.2400', Number(GAME_VERSION.replace('V3.', '')) >= 2400, GAME_VERSION);
ok('guard in curated list',
  run.includes('v32400-tutorial-provinces-chip-tag-test.ts'));
ok('chip geometry pinned min-h-11 touch >=44',
  chip.includes('min-h-11 flex items-center gap-1.5 px-3 py-1.5'));
ok('chip row pinned left-3 top-3 gap-1.5 in App',
  app.includes("absolute left-3 z-20 flex flex-col items-start") &&
  app.includes('flex items-center gap-1.5 flex-wrap'));
ok('goals sibling tagged (the asymmetry)',
  goals.includes('data-ui="goals-chip"'));
ok('provinces chip tagged for obstacle registry',
  chip.includes('data-ui="provinces-chip"'));
ok('registry selector reads provinces chip',
  overlay.includes('[data-ui="provinces-chip"]'));
ok('registry still reads goals chip',
  overlay.includes('[data-ui="goals-chip"]'));
const overlap = (a: any, b: any) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
// Geometry from pinned classes/content model (not live DOM).
// Landscape 844x390: header 44 + ticker 28 (safeTop 80),
// chips row scene-top 72 + top-3 = y84 h44; goals chip
// x12 w148, gap 6, provinces chip x166 w110 h44.
// Build sheet open (fixed inset-x-0 bottom-[56px], model
// y154 h180) blocks the low band, forcing the top band.
const goalsL = { x: 12, y: 84, w: 148, h: 44 };
const provL = { x: 166, y: 84, w: 110, h: 44 };
const baseL = [{ x: 0, y: 0, w: 844, h: 44 },
  { x: 0, y: 44, w: 844, h: 28 },
  { x: 0, y: 326, w: 844, h: 64 }, goalsL,
  { x: 0, y: 154, w: 844, h: 180 }];
const blindL = tutorialCardPlacement({ vw: 844, vh: 390,
  card: { w: 448, h: 122 }, obstacles: baseL,
  target: null, safeTop: 80 });
ok('landscape blind rest sits on provinces chip (defect)',
  overlap(blindL, provL) === 3432, String(overlap(blindL, provL)));
const seenL = tutorialCardPlacement({ vw: 844, vh: 390,
  card: { w: 448, h: 122 }, obstacles: [...baseL, provL],
  target: null, safeTop: 80 });
ok('landscape registered chip: zero overlap both chips',
  overlap(seenL, provL) === 0 && overlap(seenL, goalsL) === 0 &&
  seenL.y >= 80 && seenL.x + seenL.w <= 836);
// Portrait 390x844: scene-top 158 + top-3 = chips y170;
// plain scene card rests low, zero overlap either way —
// tagging must not disturb the portrait rest.
const goalsP = { x: 12, y: 170, w: 148, h: 44 };
const provP = { x: 166, y: 170, w: 110, h: 44 };
const baseP = [{ x: 0, y: 0, w: 390, h: 88 },
  { x: 0, y: 88, w: 390, h: 28 },
  { x: 0, y: 780, w: 390, h: 64 }, goalsP];
const seenP = tutorialCardPlacement({ vw: 390, vh: 844,
  card: { w: 374, h: 184 }, obstacles: [...baseP, provP],
  target: null, safeTop: 124 });
ok('portrait registered chip: zero overlap, on screen',
  overlap(seenP, provP) === 0 && overlap(seenP, goalsP) === 0 &&
  seenP.y >= 124 && seenP.y + seenP.h <= 844);
// One-minute simulation: 60 one-second ticks, bounded state.
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 &&
  sim.satisfaction <= 100 && Number.isFinite(sim.gold));
console.log(`sim60 tickInDay=${sim.tickInDay} gold=${sim.gold} ` +
  `pop=${sim.population} sat=${sim.satisfaction}`);
console.log(`\n${pass}/${pass + fail} passed`);
if (fail) process.exit(1);
