// V3.2393 — tutorial card yields to the quality (FPS) menu.
// Audit family V3.2376/V3.2377/V3.2379/V3.2381: surfaces the
// z-[95] tutorial card can rest on. The quality menu is the
// remaining untagged one a normal player opens: role=listbox
// id=quality-listbox, absolute top-full mt-1.5 z-40,
// w-[min(224px,calc(100vw-1rem))], four max-lg:min-h-11
// options under three text lines — no data-ui/game-panel/
// dialog tag, so the obstacle registry never sees it, and
// the card (z-[95]) paints over the options stealing taps.
// Landscape 844x390 model (pinned classes + Instinct V3.2387
// chip rect right=462.7): menu x239..463 (224 wide, clamped
// left = chipRight-224), y46 (chip y4 + 36 + mt 6), height
// ~268 (p-1 8 + title ~20 + three snug lines ~54 + gaps +
// 4x44 options) => y46..314. Card 448x122 compact, safeTop
// 80, dock top 326: horizontal escape needs card right<=239
// or left>=463 (max left 388), vertical needs bottom<=46 or
// top>=314 (max top 260) — no zero-overlap spot exists.
// Blind placement overlaps the menu by 25606px2; even with
// the menu registered, least overlap is 8850px2, so tagging
// cannot fix it — gate like PRO (V3.2376). The menu is
// transient (pick/blur/Escape closes it), no step teaches
// the FPS chip, and the settings-used qualityMode latch
// lives in App/tutorial.ts behind presented, so practice
// still celebrates on close. Portrait 390x844: the chip is
// max-sm:portrait:hidden, so the menu cannot open there and
// the gate is a no-op. Side menu stays ungated (door beats
// send the player into it); speed/clock menus live inside
// the tagged side menu below 2xl and are mutually exclusive
// with fps (each toggle closes the other). Residual: dev
// menu open together with fps reports layer 'dev' — dev
// identity only, recorded, not gated here.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
import { tutorialCardPlacement } from '../src/game/tutorial';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}`); };
const app = readFileSync('src/App.tsx', 'utf8');
const top = readFileSync('src/components/TopBar.tsx', 'utf8');
const perf = readFileSync('src/components/perf.tsx', 'utf8');
const esc = readFileSync('src/components/topBarEscape.ts', 'utf8');
const overlay = readFileSync('src/components/TutorialOverlay.tsx', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');

ok('version at least V3.2393', Number(GAME_VERSION.replace('V3.', '')) >= 2393);
ok('guard in curated list', run.includes('v32393-tutorial-quality-menu-gate-test.ts'));
ok('quality menu geometry pinned z-40 w224 options 44',
  perf.includes('absolute top-full mt-1.5 z-40 w-[min(224px,calc(100vw-1rem))]') &&
  perf.includes('id="quality-listbox"') &&
  perf.includes('max-lg:min-h-11'));
ok('chip hidden portrait, menu cannot open there',
  perf.includes('relative shrink-0 max-sm:portrait:hidden'));
ok('registry cannot see quality menu (untagged)',
  !perf.includes('data-ui="quality-menu"') &&
  !overlay.includes('quality-listbox') &&
  !overlay.includes('[data-ui="quality-menu"]'));
ok('escape layer reports fps for the open menu',
  esc.includes("if (state.fpsMenuOpen) return 'fps';"));
ok('fps and speed menus mutually exclusive',
  top.includes('setSpeedMenuOpen(false);') &&
  top.includes('setFpsMenuOpen(false);'));
const activeStart = app.indexOf('active={entered && !absenceGateShown');
const active = app.slice(activeStart, app.indexOf('presented={', activeStart));
ok('tutorial strip dodges quality/PRO dialog obstacles',
  readFileSync('src/components/TutorialOverlay.tsx', 'utf8')
    .includes('[role="dialog"]'));
ok('side menu guidance stays ungated',
  !active.includes('topBarLayer === null'));
const presented = app.slice(app.indexOf('presented={', activeStart),
  app.indexOf('jitStepId=', activeStart));
ok('presented baseline stays armed behind gate',
  presented.includes('tutorialOpen || !!jitStepId || !!replayStepId') &&
  !presented.includes('topBarLayer'));
ok('no fps practice latch to break',
  !app.includes('fps-used') && !app.includes('fps-opened'));

// Geometry models (pinned classes + live chip rect, not live DOM).
const overlap = (a: any, b: any) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
const headerL = { x: 0, y: 0, w: 844, h: 44 };
const tickerL = { x: 0, y: 44, w: 844, h: 28 };
const dockL = { x: 0, y: 326, w: 844, h: 64 };
const menuL = { x: 239, y: 46, w: 224, h: 268 };
const blindL = tutorialCardPlacement({ vw: 844, vh: 390,
  card: { w: 448, h: 122 }, obstacles: [headerL, tickerL, dockL],
  target: null, safeTop: 80 });
ok('landscape 844x390 blind card sits on quality options (defect)',
  overlap(blindL, menuL) === 25606);
const seenL = tutorialCardPlacement({ vw: 844, vh: 390,
  card: { w: 448, h: 122 },
  obstacles: [headerL, tickerL, dockL, menuL],
  target: null, safeTop: 80 });
ok('landscape tagging cannot fix it: least overlap 8850, gate needed',
  overlap(seenL, menuL) === 8850 && overlap(seenL, dockL) === 0);
const blindP = tutorialCardPlacement({ vw: 390, vh: 844,
  card: { w: 374, h: 184 },
  obstacles: [{ x: 0, y: 0, w: 390, h: 88 }, { x: 0, y: 780, w: 390, h: 64 }],
  target: null, safeTop: 96 });
ok('portrait 390x844 card on screen, gate no-op (chip hidden)',
  blindP.x >= 8 && blindP.x + blindP.w <= 382 &&
  blindP.y >= 96 && blindP.y + blindP.h <= 780);

// One-minute simulation: 60 one-second ticks, bounded state.
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100 &&
  Number.isFinite(sim.gold));
console.log(`sim60 gold=${sim.gold} pop=${sim.population} sat=${sim.satisfaction}`);

console.log(`\n${pass}/${pass + fail} passed`);
if (fail) process.exit(1);
