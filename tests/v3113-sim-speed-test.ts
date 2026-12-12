// V3.113 simulation speed: exact-preserving caches only.
// - route signature covers natural blockers (sea/village)
// - path cache returns the BFS route, layout change misses
// - staffing cache invalidates on layout change
// - pathEffects cache by identity, new state recomputes
import { findChainPathCellList, transportRouteSignature } from '../src/game/chains';
import { createFreshGameState } from '../src/game/gameState';
import { computeStaffing } from '../src/game/production';
import { pathEffects, createKingdomPathState } from '../src/game/pathMemory';

let pass = 0, fail = 0;
const check = (n: string, ok: boolean, d = '') => {
  if (ok) { pass++; console.log(`PASS ${n}`); }
  else { fail++; console.log(`FAIL ${n} ${d}`); }
};

const state: any = createFreshGameState(1767225600000, 11);
const cubes = state.cubes;
const a = cubes.find((c: any) => c.owner === 'player');
const b = cubes[cubes.length - 1];
const sig1 = transportRouteSignature(cubes);
check('signature stable for same layout', transportRouteSignature(cubes) === sig1);
const p1 = findChainPathCellList(cubes, a, b);
const p2 = findChainPathCellList(cubes, a, b);
check('path cache returns same route', JSON.stringify(p1) === JSON.stringify(p2) && !!p1);
// natural sea on a neutral cell changes signature
const neutral = cubes.find((c: any) => c.owner === 'neutral' && !c.themeId);
const before = neutral.naturalFeature;
neutral.naturalFeature = 'sea';
check('natural sea changes route signature', transportRouteSignature(cubes) !== sig1);
neutral.naturalFeature = before;
check('signature restored with layout', transportRouteSignature(cubes) === sig1);

const citizens = state.citizens;
const s1 = computeStaffing(cubes, state.population, citizens);
const s2 = computeStaffing(cubes, state.population, citizens);
check('staffing cache consistent', s1.totalWorkersNeeded === s2.totalWorkersNeeded
  && s1.totalWorkersEmployed === s2.totalWorkersEmployed);
const empty = cubes.find((c: any) => c.owner === 'player' && !c.themeId && !c.secondThemeId);
empty.themeId = 'mill';
const s3 = computeStaffing(cubes, state.population, citizens);
check('staffing recomputes after layout change', s3.totalWorkersNeeded > s1.totalWorkersNeeded,
  `${s1.totalWorkersNeeded} -> ${s3.totalWorkersNeeded}`);
empty.themeId = null;

const kp: any = createKingdomPathState();
const f1 = pathEffects(kp);
check('pathEffects cached by identity', pathEffects(kp) === f1);
check('pathEffects new state recomputes equal values',
  pathEffects(createKingdomPathState()).taxCompliance === f1.taxCompliance);

console.log(`v3113-sim-speed: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
