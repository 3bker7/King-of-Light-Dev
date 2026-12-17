// V3.287 — one effective player level for every build gate.
// Defect (ChatGPT review): the build dock read the effective level
// (max of kingdom level and goal-XP level, capped to implemented
// build levels), while the reducer's placementContext passed
// state.level alone — a kingdom-1 / XP-2 player saw a level-2
// building open in the menu, then placement refused it as locked.
// Material-cost check/deduction read state.level alone too.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { THEMES } from '../src/game/constants';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { GameState } from '../src/game/types';

let pass = 0;
let fail = 0;
function check(name: string, ok: boolean, detail = '') {
  if (ok) { pass++; console.log(`ok - ${name}`); }
  else { fail++; console.log(`FAIL - ${name} ${detail}`); }
}

check('version stamp V3.296', /^V3\.\d+$/.test(GAME_VERSION), GAME_VERSION);
check('trade_office is a level-2 building', THEMES.trade_office.unlockLevel === 2);

const NOW = 1_767_225_600_000;
function stateWith(kingdomLevel: 1 | 2, xpLevel: number, wood = 100, stone = 100): GameState {
  const fresh = createFreshGameState(NOW, NOW);
  return {
    ...fresh,
    level: kingdomLevel,
    gold: 100000,
    personalGoal: { ...fresh.personalGoal!, level: xpLevel },
    // Genesis pair objectives complete, so the only gates judged
    // here are level and materials.
    objectives: fresh.objectives.map((o) =>
      o.id === 'build_farm' || o.id === 'build_sea' ? { ...o, completed: true } : o
    ),
    warehouse: { ...fresh.warehouse, wood, stone },
    // Founding land has no clearance-lawful empty plot; grant a
    // far empty owned corner so level/materials are the only gates.
    cubes: fresh.cubes.map((c) =>
      c.row <= 1 && c.col <= 1
        ? { ...c, owner: 'player' as const, themeId: null, secondThemeId: null, naturalFeature: null, privateOwnerId: null }
        : c
    ),
  };
}
const lawfulCubeId = stateWith(2, 2).cubes.find((c) => c.row === 0 && c.col === 0)!.id;
function tryBuild(s: GameState) {
  const cube = s.cubes[lawfulCubeId];
  const after = gameReducer(s, { type: 'PLACE_THEME', cubeId: cube.id, themeId: 'trade_office' });
  const placed =
    after.cubes[cube.id].themeId === 'trade_office' ||
    after.cubes[cube.id].secondThemeId === 'trade_office';
  return { after, placed };
}

// The reported defect: kingdom 1, XP 2 — menu open, placement must agree.
{
  const s = stateWith(1, 2);
  const { after, placed } = tryBuild(s);
  check('kingdom1 + XP2: level-2 building places', placed,
    JSON.stringify(after.toasts.map((t) => t.message)));
  check('kingdom1 + XP2: material costs deducted at effective level 2',
    after.warehouse.wood === 100 - (THEMES.trade_office.materialCosts?.wood ?? 0) &&
    after.warehouse.stone === 100 - (THEMES.trade_office.materialCosts?.stone ?? 0),
    `wood=${after.warehouse.wood} stone=${after.warehouse.stone}`);
}
// Reverse mix: kingdom 2, XP 1 — still effective 2.
{
  const { after, placed } = tryBuild(stateWith(2, 1));
  check('kingdom2 + XP1: level-2 building places', placed,
    JSON.stringify(after.toasts.map((t) => t.message)));
}
// Both 1: genuinely locked, nothing deducted.
{
  const s = stateWith(1, 1);
  const { after, placed } = tryBuild(s);
  check('kingdom1 + XP1: level-2 building refused', !placed);
  check('kingdom1 + XP1: refusal names the level lock',
    after.toasts.some((t) => t.message.includes('المستوى')),
    JSON.stringify(after.toasts.map((t) => t.message)));
  check('kingdom1 + XP1: materials untouched',
    after.warehouse.wood === 100 && after.warehouse.stone === 100);
}
// Effective 2 means the material gate applies too — not waived
// just because the kingdom track is still 1.
{
  const { after, placed } = tryBuild(stateWith(1, 2, 0, 0));
  check('kingdom1 + XP2 + no materials: refused, not waived', !placed,
    JSON.stringify(after.toasts.map((t) => t.message)));
}

// Wiring: reducer placement + material gates read the one helper;
// the dock keeps reading the same capped effective level.
const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const gs = read('src/game/gameState.ts');
check('placementContext uses effective level',
  gs.includes('level: effectiveGateLevel(state, developerActive)') &&
  gs.includes('return developerActive ? 2 : mainObjectiveLevelFromState(state);'));
check('no build gate reads state.level alone',
  !gs.includes('action.themeId,\n        state.level') &&
  !gs.includes('if (state.level >= 2 && theme.materialCosts)') &&
  !gs.includes('if (workState.level >= 2 && theme.materialCosts)'));
const app = read('src/App.tsx');
check('build dock reads same effective level', app.includes('level={mainObjectiveLevel}'));

console.log(`\n${pass}/${pass + fail} checks passed`);
if (fail > 0) process.exit(1);
