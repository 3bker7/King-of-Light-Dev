// V3.282 — a degraded well must not raise the water-supply estimate.
//
// Defect (ChatGPT review): computeWaterDaysOfSupply counted a
// degraded well's expected production, while hasRealWaterSource
// (the same file) refuses a degraded well as a real source. A
// stopped well could therefore stretch the "days of water" figure
// and hide the shortage warning the estimate exists to raise.
//
// Fix pinned here: expected production excludes degraded
// buildings — the same standing/non-degraded definition as the
// real-source check. Production, consumption and every frozen
// economy number are untouched; only the planning estimate stops
// crediting a building that is out of production.
import { computeWaterDaysOfSupply, hasRealWaterSource } from '../src/game/people';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Cube, Warehouse } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (c: boolean, n: string, d = '') => {
  if (c) { pass++; console.log(`ok - ${n}`); }
  else { fail++; console.log(`FAIL - ${n} ${d}`); }
};
ok(/^V3\.\d+$/.test(GAME_VERSION), `version stamped V3.292 (${GAME_VERSION})`);

const cube = (over: Partial<Cube>): Cube => ({
  id: 1, row: 0, col: 0, owner: 'player', themeId: null,
  secondThemeId: null, builtAt: 0, secondBuiltAt: null,
  progress: 1, secondProgress: 1, shortage: null, secondShortage: null,
  isRocky: false, isVillage: false, villageName: null, villageLoyaltyDays: 0,
  ...over,
} as Cube);

// 1000 people drink 500/day; 500 stored = exactly 1 day with no well.
const warehouse = { water: 500 } as Warehouse;
const POP = 1000;

const noWell = computeWaterDaysOfSupply(warehouse, [], POP);
ok(noWell === 1, 'no well: stored water lasts exactly 1 day', String(noWell));

const degradedWell = cube({ themeId: 'well', degraded: true });
ok(!hasRealWaterSource([degradedWell]),
  'degraded well is not a real water source');
const degradedDays = computeWaterDaysOfSupply(warehouse, [degradedWell], POP);
ok(degradedDays === noWell,
  'degraded well alone does not raise days of supply',
  `degraded=${degradedDays} noWell=${noWell}`);

const degradedSecond = cube({ themeId: 'house', secondThemeId: 'well', degraded: true });
ok(computeWaterDaysOfSupply(warehouse, [degradedSecond], POP) === noWell,
  'degraded second-slot well does not raise days of supply');

const healthyWell = cube({ themeId: 'well' });
ok(hasRealWaterSource([healthyWell]), 'healthy well is a real water source');
const healthyDays = computeWaterDaysOfSupply(warehouse, [healthyWell], POP);
ok(healthyDays > noWell,
  'healthy well raises days of supply', String(healthyDays));

// One healthy + one degraded: only the healthy one is credited.
const mixed = computeWaterDaysOfSupply(
  warehouse, [healthyWell, cube({ id: 2, themeId: 'well', degraded: true })], POP);
ok(mixed === healthyDays,
  'mixed wells credit only the healthy one', `mixed=${mixed} healthy=${healthyDays}`);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
