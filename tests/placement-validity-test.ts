// Noor Al-Shaab — placement-validity unity probe (P0, 2026-12-09
// five-minute sim: vegetable farm failed 3x on empty-looking plots,
// no valid plots highlighted). Preview judged occupancy+corridor
// only; execution also refused on clearance / pair-trap / pledged /
// embassy plots. Now ONE verdict (placementValidity.ts) serves the
// hover ghost, valid-plot highlight, land+build offer and reducer.
// This test proves preview == execution on every plot of a fresh
// kingdom, with the identical Arabic refusal reason.
// Run: bun tests/placement-validity-test.ts
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import {
  evaluatePlacement,
  validPlacementPlots,
  type PlacementContext,
} from '../src/game/placementValidity';
import { isPurchasableNeutralCube } from '../src/game/production';
import type { GameState, ThemeId } from '../src/game/types';

let pass = 0, fail = 0;
function check(name: string, cond: boolean, detail = '') {
  if (cond) { pass++; console.log(`PASS  ${name}`); }
  else { fail++; console.log(`FAIL  ${name} ${detail}`); }
}

function ctxOf(state: GameState): PlacementContext {
  return {
    cubes: state.cubes,
    level: state.level,
    embassyPlotCubeIds: state.embassyPlots.map((p) => p.cubeId),
    farmObjectiveDone: state.objectives.some(
      (o) => o.id === 'build_farm' && o.completed
    ),
    seaObjectiveDone: state.objectives.some(
      (o) => o.id === 'build_sea' && o.completed
    ),
  };
}

const fresh = createFreshGameState(20261209);
const ctx = ctxOf(fresh);

// 1) The highlight set is non-empty for the vegetable farm and every
//    highlighted plot really builds through the reducer.
const validFarm = validPlacementPlots(ctx, 'house');
check('house has highlighted valid plots', validFarm.length > 0,
  `count=${validFarm.length}`);
let builtCount = 0;
for (const { cube } of validFarm) {
  const after = gameReducer(fresh, {
    type: 'PLACE_THEME', cubeId: cube.id, themeId: 'house',
  });
  if (after.cubes[cube.id].themeId === 'house' || after.cubes[cube.id].secondThemeId === 'house') builtCount += 1;
}
check('every highlighted house plot builds', builtCount === validFarm.length,
  `${builtCount}/${validFarm.length}`);

// 2) Every owned plot: verdict valid <=> reducer builds; verdict
//    invalid => reducer refuses with the IDENTICAL Arabic reason.
for (const themeId of ['farm', 'sea', 'house', 'well'] as ThemeId[]) {
  let mismatches = 0;
  let reasonMismatches = 0;
  for (const cube of fresh.cubes) {
    if (cube.owner !== 'player') continue;
    const verdict = evaluatePlacement(ctx, cube, themeId);
    const after = gameReducer(fresh, {
      type: 'PLACE_THEME', cubeId: cube.id, themeId,
    });
    const built =
      (after.cubes[cube.id].themeId === themeId &&
        cube.themeId !== themeId) ||
      (after.cubes[cube.id].secondThemeId === themeId &&
        cube.secondThemeId !== themeId);
    if (verdict.valid !== built) mismatches += 1;
    if (!verdict.valid) {
      const toast = after.toasts[after.toasts.length - 1]?.message ?? '';
      if (!toast.startsWith(verdict.messageAr ?? '')) reasonMismatches += 1;
    }
  }
  check(`${themeId}: preview verdict == execution on all owned plots`,
    mismatches === 0, `mismatches=${mismatches}`);
  check(`${themeId}: refusal reason identical in preview and toast`,
    reasonMismatches === 0, `mismatches=${reasonMismatches}`);
}

// 3) Buyable neutral plots: assumeOwned verdict == PLACE_THEME_WITH_LAND.
let landMismatches = 0;
let landChecked = 0;
for (const cube of fresh.cubes) {
  if (!isPurchasableNeutralCube(fresh.cubes, cube)) continue;
  landChecked += 1;
  const verdict = evaluatePlacement(ctx, cube, 'farm', { assumeOwned: true });
  const after = gameReducer(fresh, {
    type: 'PLACE_THEME_WITH_LAND', cubeId: cube.id, themeId: 'farm',
  });
  const built = after.cubes[cube.id].themeId === 'farm';
  if (verdict.valid !== built) landMismatches += 1;
}
check('buyable plots judged', landChecked > 0, `checked=${landChecked}`);
check('land+build verdict == execution', landMismatches === 0,
  `mismatches=${landMismatches}`);

// 4) The exact P0 shape: an empty-looking owned plot that execution
//    refuses must already be invalid in preview WITH a reason, and
//    must not be in the highlight set.
const highlighted = new Set(validPlacementPlots(ctx, 'farm').map(({ cube }) => cube.id));
const emptyRefused = fresh.cubes.filter(
  (c) =>
    c.owner === 'player' &&
    c.themeId === null &&
    c.secondThemeId === null &&
    !evaluatePlacement(ctx, c, 'farm').valid
);
check('empty-looking refused plots exist in genesis (the P0 shape)',
  emptyRefused.length > 0, `count=${emptyRefused.length}`);
check('none of them is highlighted; each carries a reason',
  emptyRefused.every(
    (c) =>
      !highlighted.has(c.id) &&
      (evaluatePlacement(ctx, c, 'farm').messageAr ?? '').length > 0
  ));

console.log(`\nplacement-validity: ${pass}/${pass + fail} PASS`);
if (fail > 0) process.exit(1);
