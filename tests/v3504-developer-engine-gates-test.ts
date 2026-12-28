// V3.504 — developer-mode lock consistency.
// BuildDock showed level-2 buildings open for احمد's developer
// account, but the engine placementContext read mainObjectiveLevel
// alone and BUY_MATERIALS refused level 1 — open card, dead build.
// Law: App stamps developerActive (identity+mode) on every action;
// engine effective level = max(main, 2) only then. Economy identical:
// material costs still deducted. Player mode unchanged.
import { readFileSync } from 'fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'ok' : 'FAIL'} - ${n}${c ? '' : ' ' + d}`);
};
check('version >=V3.504', Number(GAME_VERSION.replace('V3.', '')) >= 504, GAME_VERSION);

const fresh: any = createFreshGameState(1_700_000_000_000, 11, undefined, undefined, undefined, true);
const base: any = {
  ...fresh,
  warehouse: { ...fresh.warehouse, wood: 10 },
  // Isolate plot 143 so free-space law does not mask the level gate.
  cubes: fresh.cubes.map((c: any) => c.id === 143 ? c : { ...c, themeId: null, secondThemeId: null }),
};
check('fresh kingdom level 1', base.level === 1, String(base.level));

// Player: level-2 building refused, materials refused.
const playerBuild: any = gameReducer(base, { type: 'PLACE_THEME', cubeId: 143, themeId: 'orchard' } as never);
check('player level-2 build refused',
  playerBuild.cubes[143].themeId === null &&
  playerBuild.toasts.at(-1)?.message.includes('المستوى 2'),
  playerBuild.toasts.at(-1)?.message);
const playerBuy: any = gameReducer(base, { type: 'BUY_MATERIALS', items: { wood: 1 } } as never);
check('player materials refused, nothing deducted',
  playerBuy.warehouse.wood === 10 && playerBuy.gold === base.gold);

// Developer: same actions execute; material cost deducted (wood 10->9
// build, then buy adds back through the bourse price).
const devBuild: any = gameReducer(base, {
  type: 'PLACE_THEME', cubeId: 143, themeId: 'orchard', developerActive: true,
} as never);
check('developer level-2 build placed',
  devBuild.cubes[143].themeId === 'orchard',
  devBuild.toasts.at(-1)?.message);
check('developer pays material cost like level 2',
  devBuild.warehouse.wood === 9, String(devBuild.warehouse.wood));
const devBuy: any = gameReducer(base, {
  type: 'BUY_MATERIALS', items: { wood: 1 }, developerActive: true,
} as never);
check('developer materials buy executes',
  devBuy.warehouse.wood === 11 && devBuy.gold < base.gold,
  `${devBuy.warehouse.wood} ${devBuy.gold}`);

// App stamps the flag from identity+mode, never from storage alone.
const app = readFileSync('src/App.tsx', 'utf8');
check('App stamps developerActive on dispatch',
  app.includes('developerActive: devActiveRef.current'));
check('devActiveRef follows identity+mode',
  app.includes('devActiveRef.current = isDeveloperModeActive'));

console.log(`\n${pass}/${pass + fail} passed`);
if (fail) process.exit(1);
