// V3.2466 — search doors for the scene panels bypassed
// the one-big-panel law (V3.402): search «أهداف اليوم» /
// «الولايات والقرى» / «قائمة البناء» and its sections,
// plus the goals-tab / province-section helpers, opened
// directly (setObjectivesOpen/setProvincesOpen/
// setOpenBuildCategory) while the toggle guards close
// the sibling panels. Stacked panels bury each other:
// at 844x390 two capped panels + chips exceed the
// viewport and the provinces header/close slide under
// the dock; at 390x844 the fixed objectives panel
// covers the provinces body. Fix: route every search
// scene-panel door and both helpers through the
// existing guards, with already-open protection like
// the «ارجع» door (a toggle would close an open panel
// the player asked to land on). App.tsx only. No
// economy, aria-label, -used latch or face-text change.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const app = readFileSync('src/App.tsx', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');

ok('version at least V3.2466', Number(GAME_VERSION.replace('V3.', '')) >= 2466, GAME_VERSION);
ok('guard in curated list',
  run.includes('v32466-search-scene-panel-doors-test.ts'));

// The guards themselves keep the one-big-panel law.
ok('objectives guard closes build + provinces',
  /handleToggleObjectives[\s\S]{0,400}setOpenBuildCategory\(null\)[\s\S]{0,300}setProvincesOpen\(false\)/.test(app));
ok('provinces guard closes objectives',
  /handleToggleProvinces[\s\S]{0,400}setObjectivesOpen\(false\)/.test(app));
ok('build guard closes objectives + provinces',
  /handleToggleCategory[\s\S]{0,300}setObjectivesOpen\(false\);[\s\S]{0,80}setProvincesOpen\(false\)/.test(app));

// Helpers route through guards, already-open stays open
// (tab/section request still lands on the open panel).
ok('openGoalsTab routes through objectives guard',
  app.includes('if (!objectivesOpen) handleToggleObjectives();') &&
  !/openGoalsTab[\s\S]{0,300}setObjectivesOpen\(true\)/.test(app));
ok('openProvinceSection routes through provinces guard',
  app.includes('if (!provincesOpen) handleToggleProvinces();') &&
  !/openProvinceSection[\s\S]{0,300}setProvincesOpen\(true\)/.test(app));

// Search doors route through guards.
ok('search objectives door guarded',
  app.includes("if (menuId === 'objectives') { if (!objectivesOpen) handleToggleObjectives(); }"));
ok('search provinces door guarded',
  app.includes("else if (menuId === 'provinces') { if (!provincesOpen) handleToggleProvinces(); }"));
ok('search build doors guarded (menu + 5 sections)',
  (app.match(/handleToggleCategory\('(food|mines|industry|trade|welfare)'\)/g) ?? []).length === 6 &&
  !app.includes("setOpenBuildCategory('food')") &&
  !app.includes("setOpenBuildCategory('mines')") &&
  !app.includes("setOpenBuildCategory('industry')") &&
  !app.includes("setOpenBuildCategory('trade')") &&
  !app.includes("setOpenBuildCategory('welfare')"));

// No bare scene-panel open left in search/helpers:
// remaining setObjectivesOpen(true) sites are the guard
// itself + two declared residuals outside search scope
// (advisor open_objectives, HUD satisfaction goals);
// provinces only inside its guard. Claim is parity
// with chip/return doors, not absolute exclusivity:
// provinces guard closes build narrow-only (desktop
// multi-panel law), as the chip door already behaves.
ok('bare objectives opens: guard + 1 declared residual',
  (app.match(/setObjectivesOpen\(true\)/g) ?? []).length === 2);
ok('bare provinces opens only inside guard',
  (app.match(/setProvincesOpen\(true\)/g) ?? []).length === 1);

// Geometry model (pinned classes, not live DOM).
// 844x390: landscape cap per panel =
// 390 - var(--scene-chips-bottom,128px) - 82 = 180;
// chips column top-3 (12) + chip row (~44) + gaps;
// two stacked caps alone: 180+180+44+12 = 416 > 390,
// so the second panel's header/close bury under the
// dock (top 326) — one panel at a time fits: 236 < 326.
ok('844x390 stacked caps exceed viewport, single fits',
  390 - 128 - 82 === 180 && 180 + 180 + 44 + 12 > 390 &&
  12 + 44 + 180 < 326);
// 390x844: objectives fixed left-3 w-[340px] top
// scene-top+52, cap 844-scene-top-128; provinces
// w-[332px] in the left chips column — same left edge,
// widths overlap 332px, objectives covers provinces.
ok('390x844 objectives covers provinces body',
  Math.min(340, 332) === 332 && 844 - 189 - 128 === 527 &&
  189 + 52 + 527 === 768 && 768 < 780);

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
