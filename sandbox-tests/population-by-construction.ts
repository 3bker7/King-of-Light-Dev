// Does the pulse survive a richer village, or is it the four-building village's?
// UNITS, checked against the engine's clock constants: one tick is 24 game seconds, one game day is 3,600 ticks, the
// offline path simulates at most 90 real hours per call and the game counts one real hour as one game day, so one step
// here is 90 game days and four steps are one game year of 360 days.
// CONSTRUCTION=plain | employer | rich. Same seed, same steps, only the buildings and the tax differ.
// Resumable: SAVE=<file> STEP_FROM=<step> STEP_TO=<step> LOG=<file>.
import { createFreshGameState, gameReducer, hydrateGameState } from '../src/game/gameState';
import { serializeGameState, simulateOfflineProgress } from '../src/game/save';
import { createSeededRng } from '../src/game/rng';
import { readFileSync, writeFileSync, appendFileSync } from 'node:fs';
import { THEMES as THEMES_REF } from '../src/game/constants';
import { computeNeedsAndSatisfaction } from '../src/game/people';
import { computeEmploymentCounts } from '../src/game/workerCounts';

const BASE = 1767225600000;
// STEP_DAYS: how many game days one step covers. The path caps a call at 90 real hours, which the game counts as 90
// game days, so anything up to 90 is uncapped; a smaller step is used when one step no longer fits in a single call.
const STEP_DAYS = Number(process.env.STEP_DAYS ?? 90);
const STEP_MS = STEP_DAYS * 3600 * 1000;
const seed = Number(process.env.SEED ?? 4242);
const CONSTRUCTION = process.env.CONSTRUCTION ?? 'plain';
const SAVE = process.env.SAVE ?? '';
const FROM = Number(process.env.STEP_FROM ?? 0);
const TO = Number(process.env.STEP_TO ?? 4);
const LOG = process.env.LOG ?? '';

let s: any = createFreshGameState(BASE, seed, createSeededRng(seed));
const at = (col: number, row: number) => s.cubes.find((c: any) => c.col === col && c.row === row);
s = gameReducer(s, { type: 'BUY_MATERIALS', items: { wood: 10, stone: 5 } } as any);
const place = (col: number, row: number, themeId: string) => {
  const cube = at(col, row);
  if (cube) s = gameReducer(s, { type: 'PLACE_THEME', cubeId: cube.id, themeId, now: BASE } as any);
};

// plain: the four living buildings on the plots they were placed on in the six-seed reading.
// employer: the same four, plus a privately owned shop and a crown cafe with an adult seated in each.
// rich: two farms, two waters, three houses, the private shop, the crown cafe, and a heavier tax take.
const BUILDINGS: Record<string, Array<[number, number, string]>> = {
  plain: [[9, 9, 'well'], [9, 10, 'sea'], [9, 11, 'farm'], [11, 11, 'house']],
  employer: [[9, 9, 'well'], [9, 10, 'sea'], [9, 11, 'farm'], [11, 11, 'house']],
  rich: [[9, 9, 'well'], [10, 11, 'well'], [9, 10, 'sea'], [11, 9, 'sea'], [9, 11, 'farm'], [8, 11, 'farm'], [11, 10, 'house'], [11, 11, 'house'], [8, 10, 'house']],
};
for (const [c, r, t] of BUILDINGS[CONSTRUCTION] ?? BUILDINGS.plain) place(c, r, t);
const TAX = CONSTRUCTION === 'rich' ? 25 : 15;
// The growth gate, read straight from the engine: processDayRolloverPeople grows the population by two only when
// satisfaction is at least 60 AND housing capacity exceeds the population AND a vacant job seat exists. This dial
// puts a house in the SECOND slot of the crown's own cubes, which the engine counts as house units, so capacity can be
// raised without buying land.
if (CONSTRUCTION === 'villages') {
  // The village-joining path: a neutral village joins the crown when it is adjacent to owned land and the kingdom's
  // reputation is at least 55 for two days. This dial gives the crown one plot beside each of the six villages, so
  // adjacency exists, and raises reputation to the threshold.
  for (const v of s.cubes as any[]) {
    if (!v.isVillage) continue;
    const near = (s.cubes as any[]).find((c: any) => c.owner !== 'player' && !c.isVillage &&
      Math.abs(c.col - v.col) + Math.abs(c.row - v.row) === 1);
    if (near) near.owner = 'player';
  }
  s.reputation = Math.max(60, Number(s.reputation ?? 0));
}
if (CONSTRUCTION === 'light') {
  // The same gate test with a lighter hand: two shops with a house above each, on two of the crown's non-labour
  // buildings, so the village gains a few paid seats and ten of capacity without six shops' worth of chain work.
  const CONVERT = ['mosque', 'mill', 'palace', 'diamond_shop', 'signal_tower', 'wheat_farm'];
  let placed = 0;
  for (const c of s.cubes as any[]) {
    if (placed >= Number(process.env.EXTRA ?? 2)) break;
    if (c.owner !== 'player' || !CONVERT.includes(c.themeId)) continue;
    c.themeId = 'shop'; c.secondThemeId = 'house'; c.builtAt = 1; c.secondBuiltAt = 1; placed += 1;
  }
}
if (CONSTRUCTION === 'growth') {
  // The living four stay exactly where the plain village puts them; only the crown's six non-living buildings become
  // a shop with a house above it, so the village gains paid seats and housing without losing food, water or shelter.
  const CONVERT = new Set(['mosque', 'mill', 'palace', 'diamond_shop', 'signal_tower', 'wheat_farm']);
  for (const c of s.cubes as any[]) {
    if (c.owner !== 'player' || !CONVERT.has(c.themeId)) continue;
    c.themeId = 'shop'; c.secondThemeId = 'house'; c.builtAt = 1; c.secondBuiltAt = 1;
  }
}
if (CONSTRUCTION === 'jobs') {
  const want = Number(process.env.EXTRA ?? 10);
  const free = s.cubes.filter((c: any) => c.owner === 'player' && c.themeId !== 'house' && c.themeId !== 'shop');
  for (const c of free.slice(0, want)) { c.themeId = 'shop'; c.builtAt = 1; }
}
if (CONSTRUCTION === 'housed') {
  const want = Number(process.env.EXTRA_HOUSES ?? 12);
  const free = s.cubes.filter((c: any) => c.owner === 'player' && c.secondThemeId == null && c.themeId !== 'house');
  for (const c of free.slice(0, want)) c.secondThemeId = 'house';
}
s = gameReducer(s, { type: 'SET_TAX_POLICY', mode: 'take', percent: TAX } as any);

if (CONSTRUCTION !== 'plain') {
  const shopCube: any = at(10, 9) ?? s.cubes.find((c: any) => c.themeId === 'diamond_shop');
  const cafeCube: any = at(9, 10) ?? s.cubes.find((c: any) => c.themeId === 'shop');
  if (shopCube) { shopCube.themeId = 'shop'; shopCube.builtAt = 1; }
  if (cafeCube) { cafeCube.themeId = 'cafe'; cafeCube.builtAt = 1; }
  const adults = s.citizens.filter((c: any) => c.id !== undefined);
  const owner = adults[0];
  if (shopCube && owner) shopCube.privateOwnerId = owner.id;
  const w1 = adults[1], w2 = adults[2] ?? adults[1];
  if (shopCube && w1 && owner) { w1.jobCubeId = shopCube.id; w1.jobSlot = 0; w1.jobThemeId = 'shop'; w1.employerId = owner.id; }
  if (cafeCube && w2) { w2.jobCubeId = cafeCube.id; w2.jobSlot = 0; w2.jobThemeId = 'cafe'; w2.employerId = null; }
}

let savedAt = BASE;
let persisted = serializeGameState(s, savedAt);
if (SAVE && FROM > 0) {
  const raw = JSON.parse(readFileSync(SAVE, 'utf8'));
  persisted = raw.persisted; savedAt = raw.savedAt;
  s = hydrateGameState(simulateOfflineProgress(persisted, savedAt).restored);
}
for (let step = FROM + 1; step <= TO; step++) {
  const { restored, awayReport } = simulateOfflineProgress(persisted, savedAt + STEP_MS);
  s = hydrateGameState(restored);
  savedAt += STEP_MS;
  persisted = serializeGameState(s, savedAt);
  const r: any = awayReport ?? {};
  const c = r.populationCauses ?? {};
  const gameMonth = (step * STEP_DAYS) / 30;
  const houseUnits = s.cubes.reduce((a: number, c: any) => a + (c.owner === 'player' ? (c.themeId === 'house' ? 1 : 0) + (c.secondThemeId === 'house' ? 1 : 0) : 0), 0);
  const jobSeats = s.cubes.reduce((sum: number, c: any) => (c.owner !== 'player' ? sum : sum + [c.themeId, c.secondThemeId].reduce((a: number, t: any) => a + (t ? (THEMES_REF[t]?.workers ?? 0) : 0), 0)), 0);
  const sat = computeNeedsAndSatisfaction(s.cubes, s.warehouse, s.population, Boolean(s.hungerFlag), 0, s.citizens, Number(s.totalMonths ?? 0));
  const employed = computeEmploymentCounts(s.cubes, s.citizens, Number(s.totalMonths ?? 0)).registered;
  const villageCount = (s.cubes as any[]).filter((c: any) => c.owner === 'player' && (c.villageName ?? false) !== false).length;
  const line = `${CONSTRUCTION} seed${seed} step=${step} joined=${villageCount} satisfaction=${sat.satisfaction} employed=${employed} houses=${houseUnits} capacity=${houseUnits * 5} jobSeats=${jobSeats} gameYear=${(gameMonth / 12).toFixed(2)} pop=${s.population} citizens=${s.citizens.length} capped=${String(r.wasCapped)} births=${String(c.births)} arrivals=${String(c.arrivals)} deaths=${String(c.deaths)} emigrated=${String(c.emigrated)} gold=${Number(s.gold).toFixed(0)}`;
  if (LOG) appendFileSync(LOG, line + '\n');
  console.log(line);
  if (SAVE) writeFileSync(SAVE, JSON.stringify({ persisted, savedAt }), 'utf8');
}
