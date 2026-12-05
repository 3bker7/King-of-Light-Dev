// Difficulty-curve probe — Workstream 1 audit. Same monthly offline drive path as sim-mega.ts.
// Records FIRST occurrence (month) of each pressure event per persona + CARELESS (no actions at all).
import { createFreshGameState, gameReducer, hydrateGameState } from '../../repo/src/game/gameState';
import { serializeGameState, simulateOfflineProgress } from '../../repo/src/game/save';
import { computeProvinces } from '../../repo/src/game/provinces';
import type { GameState, ThemeId } from '../../repo/src/game/types';

const MONTH_MS = 30 * 3600 * 1000;
const MAX_MONTHS = 60;

// Persona policy copied verbatim from sim-mega.ts (same harness family).
type Tax = { mode: 'none' | 'grant' | 'take'; percent: number };
interface Cfg { id: string; seedNow: number; tax: Tax | ((m: number) => Tax) | null; buildPriority: ThemeId[]; landPerMonth: number; buyFoodBelow: number; sellAbove: number; materialSpend: boolean; start: { gold: number; crops: number; water: number; wealthMult: number; reputation: number; distantBlob: boolean } }
const CFGS: Cfg[] = [
  { id: 'GREEDY', seedNow: 1001, tax: { mode: 'take', percent: 50 }, buildPriority: ['farm', 'sea', 'well', 'house'], landPerMonth: 1, buyFoodBelow: 5, sellAbove: 40, materialSpend: false, start: { gold: 200, crops: 20, water: 10, wealthMult: 0.5, reputation: 50, distantBlob: false } },
  { id: 'HONEST', seedNow: 2002, tax: { mode: 'take', percent: 15 }, buildPriority: ['farm', 'well', 'sea', 'house', 'clinic', 'mosque', 'shop', 'school'], landPerMonth: 2, buyFoodBelow: 30, sellAbove: 120, materialSpend: true, start: { gold: 500, crops: 20, water: 10, wealthMult: 1, reputation: 50, distantBlob: false } },
  { id: 'DECEITFUL', seedNow: 3003, tax: (m) => (m % 6 < 3 ? { mode: 'take', percent: 50 } : { mode: 'grant', percent: 30 }), buildPriority: ['farm', 'sea', 'house', 'shop', 'grand_market', 'theater'], landPerMonth: 3, buyFoodBelow: 10, sellAbove: 30, materialSpend: true, start: { gold: 800, crops: 60, water: 30, wealthMult: 1.5, reputation: 60, distantBlob: false } },
  { id: 'KIND', seedNow: 4004, tax: { mode: 'grant', percent: 25 }, buildPriority: ['house', 'clinic', 'farm', 'well', 'mosque', 'sea', 'garden', 'school'], landPerMonth: 2, buyFoodBelow: 50, sellAbove: 9999, materialSpend: true, start: { gold: 300, crops: 40, water: 20, wealthMult: 0.8, reputation: 55, distantBlob: false } },
  { id: 'FIRM', seedNow: 5005, tax: { mode: 'take', percent: 30 }, buildPriority: ['well', 'farm', 'house', 'clinic', 'school', 'mosque', 'sea', 'warehouse_bldg'], landPerMonth: 4, buyFoodBelow: 25, sellAbove: 150, materialSpend: true, start: { gold: 1500, crops: 20, water: 10, wealthMult: 1, reputation: 50, distantBlob: true } },
  { id: 'CARELESS', seedNow: 6006, tax: null, buildPriority: [], landPerMonth: 0, buyFoodBelow: -1, sellAbove: 99999, materialSpend: false, start: { gold: 500, crops: 20, water: 10, wealthMult: 1, reputation: 50, distantBlob: false } },
];
const foodOf = (s: GameState) => { const w = s.warehouse; return w.fish + w.crops + w.wheat + w.fruit + w.meat + w.bread; };
function applyStart(s: GameState, cfg: Cfg): GameState {
  let out: GameState = { ...s, gold: cfg.start.gold, reputation: cfg.start.reputation, warehouse: { ...s.warehouse, crops: cfg.start.crops, water: cfg.start.water }, citizens: s.citizens.map((c) => ({ ...c, wealth: Math.round(c.wealth * cfg.start.wealthMult) })) };
  out = { ...out, citizenWealth: out.citizens.reduce((a, c) => a + c.wealth, 0) };
  if (cfg.start.distantBlob) out = { ...out, cubes: out.cubes.map((c) => (c.row <= 2 && c.col <= 3 ? { ...c, owner: 'player' as const } : c)) };
  return out;
}
function policy(s: GameState, cfg: Cfg, month: number): GameState {
  if (!cfg.tax) return s;
  const tax = typeof cfg.tax === 'function' ? cfg.tax(month) : cfg.tax;
  s = gameReducer(s, { type: 'SET_TAX_POLICY', mode: tax.mode, percent: tax.percent });
  if (cfg.materialSpend && s.gold > 200) s = gameReducer(s, { type: 'BUY_MATERIALS', items: { wood: 4, stone: 2 } });
  if (cfg.landPerMonth > 0 && s.gold > 150) {
    const owned = new Set(s.cubes.filter((c) => c.owner === 'player').map((c) => c.id));
    const cand = s.cubes.filter((c) => c.owner !== 'player' && c.owner !== 'bank' && [...owned].some((id) => { const o = s.cubes[id]; return Math.max(Math.abs(o.row - c.row), Math.abs(o.col - c.col)) <= 1; })).slice(0, cfg.landPerMonth).map((c) => c.id);
    if (cand.length) s = gameReducer(s, { type: 'BUY_CUBES_BULK', cubeIds: cand });
  }
  for (const themeId of cfg.buildPriority) {
    const empty = s.cubes.find((c) => c.owner === 'player' && !c.themeId && !c.secondThemeId && c.id !== s.cubes.find((x) => x.themeId === 'palace')?.id);
    if (!empty) break;
    s = gameReducer(s, { type: 'PLACE_THEME', cubeId: empty.id, themeId });
  }
  const food = foodOf(s);
  if (food > cfg.sellAbove && s.warehouse.crops > 10) s = gameReducer(s, { type: 'TRADE_RESOURCE', resource: 'crops', side: 'sell', quantity: 10 });
  if (food < cfg.buyFoodBelow && s.gold > 60) s = gameReducer(s, { type: 'TRADE_RESOURCE', resource: 'crops', side: 'buy', quantity: 10 });
  return s;
}

for (const cfg of CFGS) {
  let s = applyStart(createFreshGameState(cfg.seedNow), cfg);
  let now = 1_700_000_000_000;
  const F: Record<string, unknown> = {};
  const mark = (k: string, v: unknown) => { if (!(k in F)) F[k] = v; };
  mark('start', { sat: s.satisfaction, gold: s.gold, food: foodOf(s), water: s.warehouse.water, pop: s.population, level: s.level });
  for (let m = 1; m <= MAX_MONTHS; m++) {
    s = policy(s, cfg, m);
    const persisted = serializeGameState(s, now);
    const { restored, awayReport } = simulateOfflineProgress(persisted, now + MONTH_MS);
    s = hydrateGameState(restored); now += MONTH_MS;
    const st = s.lastMonthStats; const pc = awayReport?.populationCauses;
    const stage = { level: s.level, provinces: computeProvinces(s).length, owned: s.cubes.filter((c) => c.owner === 'player').length, pop: s.population };
    if (foodOf(s) === 0) mark('foodZero', { month: m, ...stage });
    if (s.warehouse.water === 0) mark('waterZero', { month: m, ...stage });
    if (s.warehouse.crops === 0) mark('cropsZero', { month: m, ...stage });
    if (s.hungerFlag) mark('hungerFlag', { month: m, ...stage });
    if ((st?.unmetFood ?? 0) > 0) mark('unmetFood', { month: m, unmet: st.unmetFood, ...stage });
    if (s.gold === 0) mark('goldZero', { month: m, ...stage });
    if (s.arrears > 0) mark('arrears', { month: m, arrears: s.arrears, ...stage });
    if ((pc?.deaths ?? 0) > 0) mark('firstDeathMonth', { month: m, deaths: pc!.deaths, eternalFirst: s.eternalRecord[0] ? { name: s.eternalRecord[0].name, cause: s.eternalRecord[0].cause, deathMonth: s.eternalRecord[0].deathMonth, age: s.eternalRecord[0].ageAtDeath } : null, ...stage });
    if ((st?.newIllnessCases ?? 0) > 0) mark('firstIllness', { month: m, newCases: st.newIllnessCases, sick: st.sickCitizens, ...stage });
    if ((st?.newIllnessCases ?? 0) >= 3) mark('illnessCluster3', { month: m, newCases: st.newIllnessCases, sick: st.sickCitizens, ...stage });
    if ((pc?.emigrated ?? 0) > 0) mark('firstEmigration', { month: m, emigrated: pc!.emigrated, ...stage });
    if ((awayReport?.provinceEvents?.length ?? 0) > 0) mark('firstProvinceEvent', { month: m, events: awayReport!.provinceEvents.map((e) => e.kind), ...stage });
    const income = (st?.foodRevenue ?? 0) + (st?.leisureRevenue ?? 0) + (st?.businessTax ?? 0) + (st?.taxWithheld ?? 0);
    if ((st?.upkeepDue ?? 0) > income) mark('upkeepExceedsIncome', { month: m, upkeepDue: st.upkeepDue, income, ...stage });
    if ((st?.upkeepDue ?? 0) > 0 && (st?.upkeepPaid ?? 0) < (st?.upkeepDue ?? 0)) mark('upkeepUnpaid', { month: m, upkeepDue: st.upkeepDue, upkeepPaid: st.upkeepPaid, ...stage });
    if (s.satisfaction < 70) mark('satBelow70', { month: m, sat: s.satisfaction, ...stage });
    if (s.satisfaction <= 50) mark('satAtOrBelow50', { month: m, sat: s.satisfaction, ...stage });
    if (s.satisfaction < 50) mark('satBelow50', { month: m, sat: s.satisfaction, ...stage });
    F[`m${m}`] = { sat: s.satisfaction, gold: Math.round(s.gold), food: Math.round(foodOf(s)), pop: s.population };
  }
  console.log('DIFF', cfg.id, JSON.stringify(F));
}

// Day-level probe: CARELESS fresh kingdom via real TICKs, 30 game days.
{
  let s = createFreshGameState(6006);
  const daily: unknown[] = [];
  let prevDay = s.day;
  daily.push({ day: s.day, sat: s.satisfaction, gold: s.gold, food: Math.round(foodOf(s)), pop: s.population });
  let ticks = 0;
  while (s.day < 31 && ticks < 200000) {
    s = gameReducer(s, { type: 'TICK' }); ticks++;
    if (s.day !== prevDay) { prevDay = s.day; daily.push({ day: s.day, sat: s.satisfaction, gold: s.gold, food: Math.round(foodOf(s)), pop: s.population, hunger: s.hungerFlag }); }
  }
  console.log('TICKDAYS_CARELESS', JSON.stringify({ ticksUsed: ticks, finalDay: s.day, daily }));
}
