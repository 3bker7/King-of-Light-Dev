// Tier 2-B diagnostic: WHY does persona-play population stall at 34-39?
// Reuses sim-mega's persona driver verbatim; adds housing/headroom sampling.
// Question: is the binding constraint (a) house units built (driver), or
// (b) game assignment leaving built capacity unused (game rule)?
import { createFreshGameState, gameReducer, hydrateGameState } from '../../repo/src/game/gameState';
import { serializeGameState, simulateOfflineProgress } from '../../repo/src/game/save';
import { getOwnedHouseUnits } from '../../repo/src/game/citizens';
import { getHouseCapacity } from '../../repo/src/game/people';
import { getHousingQueue } from '../../repo/src/game/housingOffice';
import { getHousedHouseholdHeadIds, countHousedHouseholds } from '../../repo/src/game/aging';
import type { GameState, ThemeId } from '../../repo/src/game/types';

const MONTH_MS = 30 * 3600 * 1000;
const TARGET_MONTHS = Number(process.env.SIM_MONTHS ?? 167);

type PersonaId = 'KIND' | 'FIRM' | 'GREEDY';
interface PersonaCfg {
  id: PersonaId; seedNow: number;
  tax: { mode: 'none' | 'grant' | 'take'; percent: number };
  buildPriority: ThemeId[]; landPerMonth: number; buyFoodBelow: number; sellAbove: number; materialSpend: boolean;
  start: { gold: number; crops: number; water: number; wealthMult: number; reputation: number; distantBlob: boolean };
}
const PERSONAS: PersonaCfg[] = [
  { id: 'GREEDY', seedNow: 1001, tax: { mode: 'take', percent: 50 }, buildPriority: ['farm', 'sea', 'well', 'house'], landPerMonth: 1, buyFoodBelow: 5, sellAbove: 40, materialSpend: false,
    start: { gold: 200, crops: 20, water: 10, wealthMult: 0.5, reputation: 50, distantBlob: false } },
  { id: 'KIND', seedNow: 4004, tax: { mode: 'grant', percent: 25 }, buildPriority: ['house', 'clinic', 'farm', 'well', 'mosque', 'sea', 'garden', 'school'], landPerMonth: 2, buyFoodBelow: 50, sellAbove: 9999, materialSpend: true,
    start: { gold: 300, crops: 40, water: 20, wealthMult: 0.8, reputation: 55, distantBlob: false } },
  { id: 'FIRM', seedNow: 5005, tax: { mode: 'take', percent: 30 }, buildPriority: ['well', 'farm', 'house', 'clinic', 'school', 'mosque', 'sea', 'warehouse_bldg'], landPerMonth: 4, buyFoodBelow: 25, sellAbove: 150, materialSpend: true,
    start: { gold: 1500, crops: 20, water: 10, wealthMult: 1, reputation: 50, distantBlob: true } },
];

function foodOf(s: GameState): number {
  const w = s.warehouse; return w.fish + w.crops + w.wheat + w.fruit + w.meat + w.bread;
}
function applyStart(s: GameState, cfg: PersonaCfg): GameState {
  let out: GameState = {
    ...s, gold: cfg.start.gold, reputation: cfg.start.reputation,
    warehouse: { ...s.warehouse, crops: cfg.start.crops, water: cfg.start.water },
    citizens: s.citizens.map((c) => ({ ...c, wealth: Math.round(c.wealth * cfg.start.wealthMult) })),
  };
  out = { ...out, citizenWealth: out.citizens.reduce((a, c) => a + c.wealth, 0) };
  if (cfg.start.distantBlob) {
    const cubes = out.cubes.map((c) => (c.row <= 2 && c.col <= 3 ? { ...c, owner: 'player' as const } : c));
    out = { ...out, cubes };
  }
  return out;
}
function policy(s: GameState, cfg: PersonaCfg, month: number): GameState {
  s = gameReducer(s, { type: 'SET_TAX_POLICY', mode: cfg.tax.mode, percent: cfg.tax.percent });
  if (cfg.materialSpend && s.gold > 200) {
    s = gameReducer(s, { type: 'BUY_MATERIALS', items: { wood: 4, stone: 2 } });
  }
  if (cfg.landPerMonth > 0 && s.gold > 150) {
    const owned = new Set(s.cubes.filter((c) => c.owner === 'player').map((c) => c.id));
    const cand = s.cubes.filter((c) => c.owner !== 'player' && c.owner !== 'bank' && [...owned].some((id) => {
      const o = s.cubes[id]; return Math.max(Math.abs(o.row - c.row), Math.abs(o.col - c.col)) <= 1;
    })).slice(0, cfg.landPerMonth).map((c) => c.id);
    if (cand.length) s = gameReducer(s, { type: 'BUY_CUBES_BULK', cubeIds: cand });
  }
  for (const themeId of cfg.buildPriority) {
    const empty = s.cubes.find((c) => c.owner === 'player' && !c.themeId && !c.secondThemeId && c.id !== s.cubes.find((x) => x.themeId === 'palace')?.id);
    if (!empty) break;
    const before = s.cubes.filter((c) => c.themeId === themeId || c.secondThemeId === themeId).length;
    s = gameReducer(s, { type: 'PLACE_THEME', cubeId: empty.id, themeId });
    const after = s.cubes.filter((c) => c.themeId === themeId || c.secondThemeId === themeId).length;
    if (after === before) continue;
  }
  const food = foodOf(s);
  if (food > cfg.sellAbove && s.warehouse.crops > 10) s = gameReducer(s, { type: 'TRADE_RESOURCE', resource: 'crops', side: 'sell', quantity: 10 });
  if (food < cfg.buyFoodBelow && s.gold > 60) s = gameReducer(s, { type: 'TRADE_RESOURCE', resource: 'crops', side: 'buy', quantity: 10 });
  return s;
}

function diagnose(s: GameState, label: string) {
  const units = getOwnedHouseUnits(s.cubes).length;
  const capacity = getHouseCapacity(s.cubes);
  const housedHouseholds = countHousedHouseholds(s.citizens, s.totalMonths);
  const headIds = getHousedHouseholdHeadIds(s.citizens, s.totalMonths);
  const housedCitizens = s.citizens.filter((c) => c.homeCubeId !== null).length;
  const unhoused = s.citizens.filter((c) => c.homeCubeId === null);
  const unhousedAdults = unhoused.filter((c) => s.totalMonths - c.birthMonth >= 14 * 12 / 12).length;
  const queue = getHousingQueue(s.citizens, s.totalMonths);
  const marriedUnhoused = s.citizens.filter((c) => c.spouseId !== null && c.homeCubeId === null).length;
  const ownedCubes = s.cubes.filter((c) => c.owner === 'player').length;
  const emptyOwned = s.cubes.filter((c) => c.owner === 'player' && !c.themeId && !c.secondThemeId).length;
  const membersByHousehold = new Map<number, number>();
  for (const c of s.citizens) membersByHousehold.set(c.householdId, (membersByHousehold.get(c.householdId) ?? 0) + 1);
  const hhSizes = [...membersByHousehold.values()].sort((a, b) => a - b);
  console.log(`[${label}] pop=${s.population} sat=${s.satisfaction} gold=${Math.round(s.gold)} ownedCubes=${ownedCubes} emptyOwned=${emptyOwned} houseUnits=${units} capacity(unitsx5)=${capacity} housedHouseholds=${housedHouseholds} freeUnits=${units - housedHouseholds} housedHeads=${headIds.size} housedCitizens=${housedCitizens} unhoused=${unhoused.length} unhousedAdults=${unhousedAdults} housingQueue=${queue.length} marriedUnhoused=${marriedUnhoused} hhSizes=${JSON.stringify(hhSizes)}`);
}

for (const cfg of PERSONAS) {
  let s = applyStart(createFreshGameState(cfg.seedNow), cfg);
  let now = 1_700_000_000_000;
  diagnose(s, `${cfg.id} m0`);
  for (let m = 1; m <= TARGET_MONTHS; m++) {
    s = policy(s, cfg, m);
    const persisted = serializeGameState(s, now);
    const { restored } = simulateOfflineProgress(persisted, now + MONTH_MS);
    s = hydrateGameState(restored);
    now += MONTH_MS;
    if (m % 24 === 0 || m === TARGET_MONTHS) diagnose(s, `${cfg.id} m${m}`);
  }
}
console.log('PROBE_DONE');
