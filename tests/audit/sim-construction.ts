// Board queue #2 proof simulation — five persona kingdoms x 60 months
// with the new construction paths live. Drivers cloned from
// sim-mega.ts (same seeds, starts, tax, build priorities) with two
// funding-aware changes, both recorded here honestly:
//   1. Personas dispatch ACTIVATE_ISTISNA at month 1 (the king's
//      choice to open the facility) — after that, their EXISTING
//      build/land policy attempts flow through the funding order
//      (treasury -> palace valve -> Istisna') automatically.
//   2. Land attempts are no longer pre-gated on `gold > 150`:
//      the reducer's funding plan decides (that pre-gate was the
//      treasury-only assumption this item removes).
// Success criteria (item gate): owned cubes move OFF 11 in at least
// the building-policy kingdoms; treasuries no longer all end at
// exactly 0 with construction dead; gold drift = 0 in all five; no
// kingdom dies from the istisna' mechanics; buildingMix reported.
import { createFreshGameState, gameReducer, hydrateGameState } from '../../repo/src/game/gameState';
import { serializeGameState, simulateOfflineProgress } from '../../repo/src/game/save';
import { computeProvinces } from '../../repo/src/game/provinces';
import { isPurchasableNeutralCube } from '../../repo/src/game/production';
import type { GameState, ThemeId } from '../../repo/src/game/types';

const MONTH_MS = 30 * 3600 * 1000;
const TARGET_MONTHS = Number(process.env.SIM_MONTHS ?? 60);

type PersonaId = 'GREEDY' | 'HONEST' | 'DECEITFUL' | 'KIND' | 'FIRM';
interface PersonaCfg {
  id: PersonaId; ar: string; seedNow: number;
  tax: { mode: 'none' | 'grant' | 'take'; percent: number } | ((m: number) => { mode: 'none' | 'grant' | 'take'; percent: number });
  buildPriority: ThemeId[]; landPerMonth: number; buyFoodBelow: number; sellAbove: number; materialSpend: boolean;
  start: { gold: number; crops: number; water: number; wealthMult: number; reputation: number; distantBlob: boolean };
}
const PERSONAS: PersonaCfg[] = [
  { id: 'GREEDY', ar: 'جشع', seedNow: 1001, tax: { mode: 'take', percent: 50 }, buildPriority: ['farm', 'sea', 'well', 'house'], landPerMonth: 1, buyFoodBelow: 5, sellAbove: 40, materialSpend: false,
    start: { gold: 200, crops: 20, water: 10, wealthMult: 0.5, reputation: 50, distantBlob: false } },
  { id: 'HONEST', ar: 'صادق', seedNow: 2002, tax: { mode: 'take', percent: 15 }, buildPriority: ['farm', 'well', 'sea', 'house', 'clinic', 'mosque', 'shop', 'school'], landPerMonth: 2, buyFoodBelow: 30, sellAbove: 120, materialSpend: true,
    start: { gold: 500, crops: 20, water: 10, wealthMult: 1, reputation: 50, distantBlob: false } },
  { id: 'DECEITFUL', ar: 'مخادع', seedNow: 3003, tax: (m) => (m % 6 < 3 ? { mode: 'take', percent: 50 } : { mode: 'grant', percent: 30 }), buildPriority: ['farm', 'sea', 'house', 'shop', 'grand_market', 'theater'], landPerMonth: 3, buyFoodBelow: 10, sellAbove: 30, materialSpend: true,
    start: { gold: 800, crops: 60, water: 30, wealthMult: 1.5, reputation: 60, distantBlob: false } },
  { id: 'KIND', ar: 'طيب', seedNow: 4004, tax: { mode: 'grant', percent: 25 }, buildPriority: ['house', 'clinic', 'farm', 'well', 'mosque', 'sea', 'garden', 'school'], landPerMonth: 2, buyFoodBelow: 50, sellAbove: 9999, materialSpend: true,
    start: { gold: 300, crops: 40, water: 20, wealthMult: 0.8, reputation: 55, distantBlob: false } },
  { id: 'FIRM', ar: 'حازم', seedNow: 5005, tax: { mode: 'take', percent: 30 }, buildPriority: ['well', 'farm', 'house', 'clinic', 'school', 'mosque', 'sea', 'warehouse_bldg'], landPerMonth: 4, buyFoodBelow: 25, sellAbove: 150, materialSpend: true,
    start: { gold: 1500, crops: 20, water: 10, wealthMult: 1, reputation: 50, distantBlob: true } },
];

function foodOf(s: GameState): number {
  const w = s.warehouse; return w.fish + w.crops + w.wheat + w.fruit + w.meat + w.bread;
}
/**
 * World value in SILVER (exact): citizens carry a 0-99 silver wage
 * purse and the treasury a silver purse (board repair V1) — a
 * gold-only sum oscillates by the fractions in flight. Drift is
 * measured on this exact figure and must be 0.
 */
function worldSilver(s: GameState): number {
  const cit = s.citizens.reduce((a, c) => a + (c.wealth || 0) * 100 + (c.wageSilver || 0), 0);
  return (
    s.gold * 100 +
    (s.treasurySilver || 0) +
    cit +
    (s.palaceOfPeople?.gold ?? 0) * 100 +
    (s.peoplesBank?.gold ?? 0) * 100
  );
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
  const tax = typeof cfg.tax === 'function' ? cfg.tax(month) : cfg.tax;
  s = gameReducer(s, { type: 'SET_TAX_POLICY', mode: tax.mode, percent: tax.percent });
  if (month === 1) s = gameReducer(s, { type: 'ACTIVATE_ISTISNA' });
  if (cfg.materialSpend && s.gold > 200) {
    s = gameReducer(s, { type: 'BUY_MATERIALS', items: { wood: 4, stone: 2 } });
  }
  // Land: funding-aware — dispatch and let the funding plan decide.
  // Candidates are the cubes the game itself calls purchasable
  // (orthogonal, neutral, non-village): BUY_CUBES_BULK validates
  // atomically, so a list poisoned with diagonal/village cubes —
  // sim-mega's selection — is refused whole, forever. That harness
  // artifact is part of why the audit measured 11 cubes; a player
  // clicking real frontier cubes is the honest driver.
  if (cfg.landPerMonth > 0) {
    const cand = s.cubes
      .filter((c) => isPurchasableNeutralCube(s.cubes, c))
      .slice(0, cfg.landPerMonth)
      .map((c) => c.id);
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

function buildingMix(s: GameState): Record<string, number> {
  const mix: Record<string, number> = {};
  for (const c of s.cubes) { if (c.themeId) mix[c.themeId] = (mix[c.themeId] ?? 0) + 1; if (c.secondThemeId) mix[c.secondThemeId] = (mix[c.secondThemeId] ?? 0) + 1; }
  return mix;
}
const BUILD_KEYS = ['house', 'farm', 'wheat_farm', 'sea', 'well', 'clinic', 'mosque', 'theater', 'shop', 'school', 'garden', 'cafe', 'restaurant', 'grand_market', 'cemetery'];
function shares(vec: number[]): number[] { const t = vec.reduce((a, b) => a + b, 0); return t === 0 ? vec.map(() => 0) : vec.map((v) => v / t); }
function simFromShares(a: number[], b: number[]): number {
  const n = Math.max(a.length, b.length); let d = 0;
  for (let i = 0; i < n; i++) d += Math.abs((a[i] ?? 0) - (b[i] ?? 0));
  return 1 - d / 2;
}

interface KOut {
  id: PersonaId; broke: string | null; monthsRun: number;
  ownedTraj: Array<[number, number]>; owned: number; treasury: number; palace: number; bank: number;
  citizenGold: number; worldDriftSilver: number; pop: number; satisfaction: number; provinces: number;
  istisna: { status: string; principal: number; margin: number; repayable: number; paidSoFar: number; deferredDue: number; totalCommissioned: number };
  valveReleasedLastMonth: number; mix: Record<string, number>; mixShares: number[];
}

function runKingdom(cfg: PersonaCfg, targetMonths: number): KOut {
  let s = applyStart(createFreshGameState(cfg.seedNow), cfg);
  const startWorldSilver = worldSilver(s);
  let now = 1_700_000_000_000;
  let broke: string | null = null; let monthsRun = 0;
  const ownedTraj: Array<[number, number]> = [[0, s.cubes.filter((c) => c.owner === 'player').length]];
  for (let m = 1; m <= targetMonths; m++) {
    try {
      s = policy(s, cfg, m);
      const persisted = serializeGameState(s, now);
      const { restored } = simulateOfflineProgress(persisted, now + MONTH_MS);
      s = hydrateGameState(restored);
      now += MONTH_MS; monthsRun = m;
    } catch (e) { broke = `EXCEPTION month ${m}: ${e instanceof Error ? e.message : String(e)}`; break; }
    if (!Number.isFinite(s.gold) || !Number.isFinite(s.population)) { broke = `NaN month ${m}`; break; }
    if (s.population <= 0 || s.citizens.length <= 0) { broke = `POPULATION COLLAPSE month ${m}`; break; }
    if (s.citizens.length !== s.population) { broke = `INVARIANT month ${m}: citizens=${s.citizens.length} pop=${s.population}`; break; }
    if (m % 12 === 0 || m === targetMonths) ownedTraj.push([m, s.cubes.filter((c) => c.owner === 'player').length]);
  }
  const mix = buildingMix(s);
  return {
    id: cfg.id, broke, monthsRun, ownedTraj,
    owned: s.cubes.filter((c) => c.owner === 'player').length,
    treasury: Math.round(s.gold), palace: s.palaceOfPeople?.gold ?? 0, bank: s.peoplesBank?.gold ?? 0,
    citizenGold: Math.round(s.citizens.reduce((a, c) => a + c.wealth, 0)),
    worldDriftSilver: worldSilver(s) - startWorldSilver,
    pop: s.population, satisfaction: s.satisfaction, provinces: computeProvinces(s).length,
    istisna: {
      status: s.constructionIstisna.status, principal: s.constructionIstisna.principal,
      margin: s.constructionIstisna.margin, repayable: s.constructionIstisna.repayable,
      paidSoFar: s.constructionIstisna.paidSoFar, deferredDue: s.constructionIstisna.deferredDue,
      totalCommissioned: s.constructionIstisna.totalCommissioned,
    },
    valveReleasedLastMonth: s.valveConstructionMonth === s.totalMonths ? s.valveConstructionReleased : 0,
    mix, mixShares: shares(BUILD_KEYS.map((k) => mix[k] ?? 0)),
  };
}

const results: KOut[] = [];
for (const cfg of PERSONAS) {
  const t0 = performance.now();
  const r = runKingdom(cfg, TARGET_MONTHS);
  results.push(r);
  console.log(`KINGDOM ${r.id} months=${r.monthsRun} broke=${r.broke ?? 'no'} wall=${((performance.now() - t0) / 1000).toFixed(1)}s owned=${r.owned} treasury=${r.treasury} palace=${r.palace} bank=${r.bank} citizenGold=${r.citizenGold} driftSilver=${r.worldDriftSilver} pop=${r.pop} sat=${r.satisfaction} provinces=${r.provinces}`);
  console.log(`  ownedTraj=${JSON.stringify(r.ownedTraj)} istisna=${JSON.stringify(r.istisna)} mix=${JSON.stringify(r.mix)}`);
}
// buildingMix pairwise similarity on this 60-month run
const pairs: number[] = [];
for (let i = 0; i < results.length; i++) for (let j = i + 1; j < results.length; j++) {
  const v = simFromShares(results[i].mixShares, results[j].mixShares);
  pairs.push(v);
  console.log(`buildingMixSim ${results[i].id}-${results[j].id} = ${v.toFixed(3)}`);
}
const meanMix = pairs.reduce((a, b) => a + b, 0) / Math.max(1, pairs.length);
console.log(`buildingMix mean = ${meanMix.toFixed(3)} (167-month final measurement baseline: 0.885 — different horizon, directional only)`);
console.log('VERDICT');
console.log(`  owned>11: ${results.filter((r) => r.owned > 11).length}/5 kingdoms`);
console.log(`  treasuries all exactly 0: ${results.every((r) => r.treasury === 0)}`);
console.log(`  gold drift 0 in all five (silver-exact): ${results.every((r) => r.worldDriftSilver === 0)}`);
console.log(`  no kingdom broke: ${results.every((r) => r.broke === null)}`);
console.log(`  istisna used by: ${results.filter((r) => r.istisna.totalCommissioned > 0).map((r) => r.id).join(', ') || 'none'}`);
