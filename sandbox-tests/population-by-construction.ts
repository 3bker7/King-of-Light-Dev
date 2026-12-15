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

const BASE = 1767225600000;
const STEP_MS = 90 * 3600 * 1000;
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
  const gameMonth = step * 3;
  const line = `${CONSTRUCTION} seed${seed} step=${step} gameYear=${(gameMonth / 12).toFixed(2)} pop=${s.population} citizens=${s.citizens.length} capped=${String(r.wasCapped)} births=${String(c.births)} arrivals=${String(c.arrivals)} deaths=${String(c.deaths)} emigrated=${String(c.emigrated)} gold=${Number(s.gold).toFixed(0)}`;
  if (LOG) appendFileSync(LOG, line + '\n');
  console.log(line);
  if (SAVE) writeFileSync(SAVE, JSON.stringify({ persisted, savedAt }), 'utf8');
}
