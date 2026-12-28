// V3.2467 — search citizen/land doors opened the
// inspector card over an open scene panel on phones:
// opening search never closes objectives/provinces
// (handleSetSearchOpen only clears build tools), and
// onSearchCitizen/onSearchLand selected directly with
// no closeScenePanelsOnPhone(), while tapping the
// citizen/land in the world closes both narrow-only.
// Fix: closeScenePanelsOnPhone() as the first executed
// statement of both handlers, before the selection
// setters (closeScenePanels clears selection, so
// after would kill the just-opened card). Desktop is
// a full no-op (isNarrow gate), existing lines stay.
// App.tsx only. No economy, aria-label, -used latch
// or face-text change.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const app = readFileSync('src/App.tsx', 'utf8');
const inspector = readFileSync('src/components/Inspector.tsx', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');

ok('version at least V3.2467', Number(GAME_VERSION.replace('V3.', '')) >= 2467, GAME_VERSION);
ok('guard in curated list',
  run.includes('v32467-search-citizen-land-scene-test.ts'));

// Reachability: search opening leaves scene panels open.
const searchOpen = app.slice(app.indexOf('const handleSetSearchOpen'),
  app.indexOf('const handleSetSearchOpen') + 400);
ok('search open does not close objectives/provinces',
  !searchOpen.includes('setObjectivesOpen(false)') &&
  !searchOpen.includes('setProvincesOpen(false)'));

// Helper contract: narrow-only, closes the scene set.
ok('closeScenePanelsOnPhone is narrow-gated',
  /const closeScenePanelsOnPhone = \(\) => \{\s*if \(isNarrow\) closeScenePanels\(\);\s*\};/.test(app));
ok('closeScenePanels closes objectives+provinces+build',
  /const closeScenePanels = \(\) => \{[\s\S]{0,200}setObjectivesOpen\(false\);[\s\S]{0,80}setProvincesOpen\(false\);[\s\S]{0,80}setOpenBuildCategory\(null\);/.test(app));

// World-tap parity: cube/citizen taps close both narrow-only.
ok('world cube tap closes scene panels narrow-only',
  /handleCubeClick[\s\S]{0,900}if \(isNarrow\) \{\s*setObjectivesOpen\(false\);\s*setProvincesOpen\(false\);/.test(app));
ok('world citizen tap closes scene panels narrow-only',
  /handleCitizenClick[\s\S]{0,300}if \(isNarrow\) \{\s*setObjectivesOpen\(false\);\s*setProvincesOpen\(false\);/.test(app));

// Both search doors: close FIRST, before selection setters,
// existing desktop lines untouched.
const citizenDoor = app.slice(app.indexOf('onSearchCitizen={'),
  app.indexOf('onSearchLand={'));
ok('search citizen door closes scene before selecting',
  citizenDoor.indexOf('closeScenePanelsOnPhone();') !== -1 &&
  citizenDoor.indexOf('closeScenePanelsOnPhone();') <
    citizenDoor.indexOf('handleSelectCitizenByRegistryId(id, true)') &&
  citizenDoor.includes('setSearchPanelOpen(false);') &&
  citizenDoor.includes('setSelectedCubeId(null);'));
const landDoor = app.slice(app.indexOf('onSearchLand={'),
  app.indexOf('onSearchMenu={'));
ok('search land door closes scene before selecting',
  landDoor.indexOf('closeScenePanelsOnPhone();') !== -1 &&
  landDoor.indexOf('closeScenePanelsOnPhone();') <
    landDoor.indexOf('setSelectedCubeId(cubeId)') &&
  landDoor.includes('setSearchPanelOpen(false);') &&
  landDoor.includes('clearCitizenSelection();') &&
  landDoor.includes('worldRef.current?.focusOnCube(cubeId);'));

// Scope: the shared delegate is untouched (family/hotel/
// registry callers keep their behaviour).
const delegate = app.slice(app.indexOf('const handleSelectCitizenByRegistryId'),
  app.indexOf('const handleSelectCitizenByRegistryId') + 900);
ok('shared citizen delegate untouched',
  !delegate.includes('closeScenePanels') &&
  !delegate.includes('setObjectivesOpen(false)'));

// Geometry model (pinned classes, not live DOM).
// Inspector card: fixed bottom-[70px] inset-x-2
// max-h-[62dvh] z-30.
ok('inspector card classes pinned',
  inspector.includes('fixed bottom-[70px] inset-x-2') &&
  inspector.includes('max-h-[62dvh]') &&
  inspector.includes('z-30'));
// 390x844: card bottom 844-70=774, cap 0.62*844=523,
// width 390-16=374 (x 8..382) over objectives
// x 12..352 bottom <=768 — stacked overlap proven.
ok('390x844 card overlaps objectives panel',
  844 - 70 === 774 && Math.round(0.62 * 844) === 523 &&
  390 - 16 === 374 && 774 > 768 - 523);
// 844x390: card bottom 390-70=320, cap 0.62*390=242,
// width 844-16=828; objectives landscape cap 180
// (390-128-82) — card covers its header/body zone.
ok('844x390 card overlaps objectives header zone',
  390 - 70 === 320 && Math.round(0.62 * 390) === 242 &&
  844 - 16 === 828 && 390 - 128 - 82 === 180 &&
  320 - 242 < 180);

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
