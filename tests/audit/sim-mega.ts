// Five-kingdom mega simulation — Workstream 1 audit harness. NO game source modified.
// Drive path: monthly offline step (serialize -> simulateOfflineProgress(+30 game days) -> hydrate),
// the same entry the family-test.ts offline section uses. Persona policy applied between months
// via REAL reducer actions: SET_TAX_POLICY, PLACE_THEME, BUY_CUBES_BULK, BUY_MATERIALS, TRADE_RESOURCE.
import { createFreshGameState, gameReducer, hydrateGameState } from '../../repo/src/game/gameState';
import { serializeGameState, simulateOfflineProgress } from '../../repo/src/game/save';
import { computeClassDistribution } from '../../repo/src/game/classes';
import { computeProvinces, MAX_PROVINCES } from '../../repo/src/game/provinces';
import { HOUSE_CAPACITY } from '../../repo/src/game/constants';
import { MALE_NAMES, FEMALE_NAMES } from '../../repo/src/game/names';
import { getWardrobe, wardrobeRenderKey } from '../../repo/src/game/wardrobe';
import { explainCitizenDrive } from '../../repo/src/game/decisions';
import type { GameState, ThemeId } from '../../repo/src/game/types';

const MONTH_MS = 30 * 3600 * 1000; // 30 game days, 1 game day = 3600 real s (TICKS_PER_DAY)
const TARGET_MONTHS = Number(process.env.SIM_MONTHS ?? 167);
const ONLY = process.env.SIM_ONLY ?? '';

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
function worldGold(s: GameState): number {
  const cit = s.citizens.reduce((a, c) => a + (c.wealth || 0), 0);
  return s.gold + cit + (s.palaceOfPeople?.gold ?? 0) + (s.peoplesBank?.gold ?? 0);
}
function applyStart(s: GameState, cfg: PersonaCfg): GameState {
  let out: GameState = {
    ...s, gold: cfg.start.gold, reputation: cfg.start.reputation,
    warehouse: { ...s.warehouse, crops: cfg.start.crops, water: cfg.start.water },
    citizens: s.citizens.map((c) => ({ ...c, wealth: Math.round(c.wealth * cfg.start.wealthMult) })),
  };
  out = { ...out, citizenWealth: out.citizens.reduce((a, c) => a + c.wealth, 0) };
  if (cfg.start.distantBlob) {
    // Documented state edit: own a distant 3x4 land blob rows0-2, cols0-3 (province-seed geometry test)
    const cubes = out.cubes.map((c) => (c.row <= 2 && c.col <= 3 ? { ...c, owner: 'player' as const } : c));
    out = { ...out, cubes };
  }
  return out;
}
function policy(s: GameState, cfg: PersonaCfg, month: number): GameState {
  const tax = typeof cfg.tax === 'function' ? cfg.tax(month) : cfg.tax;
  s = gameReducer(s, { type: 'SET_TAX_POLICY', mode: tax.mode, percent: tax.percent });
  if (cfg.materialSpend && s.gold > 200) {
    s = gameReducer(s, { type: 'BUY_MATERIALS', items: { wood: 4, stone: 2 } });
  }
  // land: try bulk-buy wild cubes adjacent (Chebyshev<=1) to owned, cheapest first by id order
  if (cfg.landPerMonth > 0 && s.gold > 150) {
    const owned = new Set(s.cubes.filter((c) => c.owner === 'player').map((c) => c.id));
    const cand = s.cubes.filter((c) => c.owner !== 'player' && c.owner !== 'bank' && [...owned].some((id) => {
      const o = s.cubes[id]; return Math.max(Math.abs(o.row - c.row), Math.abs(o.col - c.col)) <= 1;
    })).slice(0, cfg.landPerMonth).map((c) => c.id);
    if (cand.length) s = gameReducer(s, { type: 'BUY_CUBES_BULK', cubeIds: cand });
  }
  // build on empty owned cubes in priority order (attempt each priority once per month)
  for (const themeId of cfg.buildPriority) {
    const empty = s.cubes.find((c) => c.owner === 'player' && !c.themeId && !c.secondThemeId && c.id !== s.cubes.find((x) => x.themeId === 'palace')?.id);
    if (!empty) break;
    const before = s.cubes.filter((c) => c.themeId === themeId || c.secondThemeId === themeId).length;
    s = gameReducer(s, { type: 'PLACE_THEME', cubeId: empty.id, themeId });
    const after = s.cubes.filter((c) => c.themeId === themeId || c.secondThemeId === themeId).length;
    if (after === before) continue; // placement refused (cost/material/level/slot) — try next priority next cube? keep simple
  }
  // bourse: sell surplus food, buy food when low
  const food = foodOf(s);
  if (food > cfg.sellAbove && s.warehouse.crops > 10) s = gameReducer(s, { type: 'TRADE_RESOURCE', resource: 'crops', side: 'sell', quantity: 10 });
  if (food < cfg.buyFoodBelow && s.gold > 60) s = gameReducer(s, { type: 'TRADE_RESOURCE', resource: 'crops', side: 'buy', quantity: 10 });
  return s;
}

interface Traj { month: number; pop: number; gold: number; worldGold: number; satisfaction: number; provinces: number; houses: number; }
interface CitizenTrack { id: number; name: string; firstMonth: number; wealthHist: Array<[number, number]>; jobs: string[]; classes: string[]; }
interface KResult {
  cfg: PersonaCfg; state: GameState; monthsRun: number; broke: string | null; msPerMonth: number[];
  totals: { births: number; arrivals: number; deaths: number; emigrated: number };
  startPop: number; startWorldGold: number; traj: Traj[]; tracks: Map<number, CitizenTrack>;
  startSnapshot: string;
}

function runKingdom(cfg: PersonaCfg, targetMonths: number): KResult {
  let s = applyStart(createFreshGameState(cfg.seedNow), cfg);
  const startPop = s.population; const startWorldGold = worldGold(s);
  const startSnapshot = JSON.stringify({ gold: s.gold, pop: s.population, citizens: s.citizens.length, owned: s.cubes.filter((c) => c.owner === 'player').length, citizenWealth: s.citizenWealth, warehouse: { crops: s.warehouse.crops, water: s.warehouse.water }, rep: s.reputation });
  let now = 1_700_000_000_000;
  const totals = { births: 0, arrivals: 0, deaths: 0, emigrated: 0 };
  const traj: Traj[] = []; const msPerMonth: number[] = []; const tracks = new Map<number, CitizenTrack>();
  let broke: string | null = null; let monthsRun = 0;
  const recordTracks = (st: GameState, m: number) => {
    for (const c of st.citizens) {
      let t = tracks.get(c.id);
      if (!t) { t = { id: c.id, name: c.name, firstMonth: m, wealthHist: [], jobs: [], classes: [] }; tracks.set(c.id, t); }
      if (m % 6 === 0 || m === 1) t.wealthHist.push([m, c.wealth]);
      const job = c.jobThemeId ?? 'none'; if (t.jobs[t.jobs.length - 1] !== job) t.jobs.push(job);
      const cls = c.wealthClass ?? '?'; if (t.classes[t.classes.length - 1] !== cls) t.classes.push(cls);
    }
  };
  recordTracks(s, 0);
  for (let m = 1; m <= targetMonths; m++) {
    const t0 = performance.now();
    try {
      s = policy(s, cfg, m);
      const persisted = serializeGameState(s, now);
      const { restored, awayReport } = simulateOfflineProgress(persisted, now + MONTH_MS);
      s = hydrateGameState(restored);
      now += MONTH_MS; monthsRun = m;
      if (awayReport?.populationCauses) { const pc = awayReport.populationCauses; totals.births += pc.births; totals.arrivals += pc.arrivals; totals.deaths += pc.deaths; totals.emigrated += pc.emigrated; }
    } catch (e) { broke = `EXCEPTION month ${m}: ${e instanceof Error ? e.message : String(e)}`; break; }
    msPerMonth.push(performance.now() - t0);
    // invariants
    if (!Number.isFinite(s.gold) || !Number.isFinite(s.population) || !Number.isFinite(s.satisfaction)) { broke = `NaN/Inf at month ${m}: gold=${s.gold} pop=${s.population} sat=${s.satisfaction}`; break; }
    if (s.population <= 0 || s.citizens.length <= 0) { broke = `POPULATION COLLAPSE month ${m}: pop=${s.population} citizens=${s.citizens.length}`; break; }
    if (s.citizens.length !== s.population) { broke = `INVARIANT month ${m}: citizens.length=${s.citizens.length} !== population=${s.population}`; break; }
    if (s.population > 5000) { broke = `POPULATION EXPLOSION month ${m}: pop=${s.population}`; break; }
    recordTracks(s, m);
    if (m % 12 === 0 || m === targetMonths) traj.push({ month: m, pop: s.population, gold: Math.round(s.gold), worldGold: Math.round(worldGold(s)), satisfaction: s.satisfaction, provinces: computeProvinces(s).length, houses: s.cubes.filter((c) => c.themeId === 'house' || c.secondThemeId === 'house').length });
  }
  return { cfg, state: s, monthsRun, broke, msPerMonth, totals, startPop, startWorldGold, traj, tracks, startSnapshot };
}

// ---------- analysis helpers ----------
function houseHist(s: GameState): Record<string, number> {
  const hist: Record<string, number> = {};
  for (const cube of s.cubes) {
    if (cube.themeId !== 'house' && cube.secondThemeId !== 'house') continue;
    const n = s.citizens.filter((c) => c.homeCubeId === cube.id).length;
    hist[String(n)] = (hist[String(n)] ?? 0) + 1;
  }
  return hist;
}
function buildingMix(s: GameState): Record<string, number> {
  const mix: Record<string, number> = {};
  for (const c of s.cubes) { if (c.themeId) mix[c.themeId] = (mix[c.themeId] ?? 0) + 1; if (c.secondThemeId) mix[c.secondThemeId] = (mix[c.secondThemeId] ?? 0) + 1; }
  return mix;
}
function shares(vec: number[]): number[] { const t = vec.reduce((a, b) => a + b, 0); return t === 0 ? vec.map(() => 0) : vec.map((v) => v / t); }
function simFromShares(a: number[], b: number[]): number { // 1 - L1/2 (total variation complement)
  const n = Math.max(a.length, b.length); let d = 0;
  for (let i = 0; i < n; i++) d += Math.abs((a[i] ?? 0) - (b[i] ?? 0));
  return 1 - d / 2;
}
const CLASS_IDS = ['unemployed', 'working', 'middle', 'rich', 'investor'] as const;
const BUILD_KEYS = ['house', 'farm', 'wheat_farm', 'sea', 'well', 'clinic', 'mosque', 'theater', 'shop', 'school', 'garden', 'cafe', 'restaurant', 'grand_market', 'cemetery'];
function featureVec(r: KResult) {
  const s = r.state;
  const cd = computeClassDistribution(s.citizens, s.cubes, s.totalMonths, s.privateAds);
  const classShares = shares(CLASS_IDS.map((k) => cd[k]));
  const mix = buildingMix(s); const buildShares = shares(BUILD_KEYS.map((k) => mix[k] ?? 0));
  const hist = houseHist(s); const occShares = shares([0, 1, 2, 3, 4, 5, 6].map((k) => hist[String(k)] ?? 0));
  const wealths = s.citizens.map((c) => c.wealth).sort((a, b) => a - b);
  const quint: number[] = []; const tot = wealths.reduce((a, b) => a + b, 0) || 1;
  for (let q = 0; q < 5; q++) { const part = wealths.slice(Math.floor((q * wealths.length) / 5), Math.floor(((q + 1) * wealths.length) / 5)); quint.push(part.reduce((a, b) => a + b, 0) / tot); }
  const perCap = (k: string) => (mix[k] ?? 0) / Math.max(1, s.population);
  const culture = [perCap('mosque') * 100, perCap('clinic') * 100, perCap('theater') * 100];
  const traitMean = (axis: string) => { const vals = s.citizens.map((c) => { const v = (c.traits as unknown as Record<string, string>)[axis]; return v === 'devout' || v === 'generous' || v === 'sociable' || v === 'ambitious' || v === 'honest' ? 2 : v === 'balanced' ? 1 : 0; }); return vals.reduce((a, b) => a + b, 0) / Math.max(1, vals.length) / 2; };
  const traits = ['generosity', 'sociability', 'ambition', 'honesty', 'piety'].map(traitMean);
  const satTraj = r.traj.map((t) => t.satisfaction / 100);
  return { classShares, buildShares, occShares, quint, culture, traits, satTraj };
}
function trajSim(a: number[], b: number[]): number {
  const n = Math.min(a.length, b.length); if (!n) return 0;
  let d = 0; for (let i = 0; i < n; i++) d += Math.abs(a[i] - b[i]);
  return 1 - d / n;
}
function cultureSim(a: number[], b: number[]): number { let d = 0; for (let i = 0; i < a.length; i++) d += Math.min(1, Math.abs(a[i] - b[i])); return 1 - d / a.length; }

// ---------- main ----------
const results: KResult[] = [];
for (const cfg of PERSONAS) {
  if (ONLY && cfg.id !== ONLY) continue;
  const t0 = performance.now();
  const r = runKingdom(cfg, TARGET_MONTHS);
  results.push(r);
  console.log(`KINGDOM ${cfg.id} months=${r.monthsRun} days=${r.monthsRun * 30} broke=${r.broke ?? 'no'} wallTotal=${((performance.now() - t0) / 1000).toFixed(1)}s avgMsPerMonth=${(r.msPerMonth.reduce((a, b) => a + b, 0) / Math.max(1, r.msPerMonth.length)).toFixed(1)} lastMsPerMonth=${r.msPerMonth[r.msPerMonth.length - 1]?.toFixed(1)} pop=${r.state.population} gold=${Math.round(r.state.gold)} sat=${r.state.satisfaction}`);
}
const out: Record<string, unknown> = { results: [] };
for (const r of results) {
  const s = r.state;
  const cd = computeClassDistribution(s.citizens, s.cubes, s.totalMonths, s.privateAds);
  const residual = r.startPop + r.totals.births + r.totals.arrivals - r.totals.deaths - r.totals.emigrated - s.population;
  (out.results as unknown[]).push({
    id: r.cfg.id, ar: r.cfg.ar, startSnapshot: JSON.parse(r.startSnapshot), monthsRun: r.monthsRun, days: r.monthsRun * 30, broke: r.broke,
    msPerMonthFirst: r.msPerMonth[0], msPerMonthLast: r.msPerMonth[r.msPerMonth.length - 1], msPerMonthAvg: r.msPerMonth.reduce((a, b) => a + b, 0) / Math.max(1, r.msPerMonth.length),
    end: { pop: s.population, gold: Math.round(s.gold), citizenGold: Math.round(s.citizens.reduce((a, c) => a + c.wealth, 0)), palaceGold: s.palaceOfPeople?.gold, bankGold: s.peoplesBank?.gold, worldGold: Math.round(worldGold(s)), startWorldGold: Math.round(r.startWorldGold), worldGoldDrift: Math.round(worldGold(s) - r.startWorldGold), satisfaction: s.satisfaction, reputation: s.reputation, level: s.level, ownedCubes: s.cubes.filter((c) => c.owner === 'player').length, provinces: computeProvinces(s).length, classDist: cd, houseHist: houseHist(s), buildingMix: buildingMix(s) },
    totals: r.totals, popIdentityResidual: residual, traj: r.traj,
    eternalCount: s.eternalRecord.length, gravesCount: s.cemetery?.graves.length ?? -1, estatesCount: s.estates?.length ?? -1,
  });
  // dossiers: among citizens tracked from month<=1, by wealth change
  const tracked = [...r.tracks.values()].filter((t) => t.firstMonth <= 1 && t.wealthHist.length >= 2);
  const delta = (t: CitizenTrack) => t.wealthHist[t.wealthHist.length - 1][1] - t.wealthHist[0][1];
  const sorted = [...tracked].sort((a, b) => delta(b) - delta(a));
  const picks = [sorted[0], sorted[sorted.length - 1], sorted[Math.floor(sorted.length / 2)]].filter(Boolean);
  const dossiers = picks.map((t) => {
    const alive = s.citizens.find((c) => c.id === t.id);
    const dead = s.eternalRecord.find((e) => e.citizenId === t.id);
    const grave = s.cemetery?.graves.find((g) => g.citizenId === t.id);
    const estate = s.estates?.find((e) => e.citizenId === t.id);
    return { track: t, aliveNow: alive ? { name: alive.name, traits: alive.traits, wealth: alive.wealth, wealthClass: alive.wealthClass, jobThemeId: alive.jobThemeId, spouseId: alive.spouseId, parentIds: alive.parentIds, wardrobe: getWardrobe(alive), illness: alive.illness ?? null, mood: alive.mood, whyLine: explainCitizenDrive(alive, s).lineAr, memories: alive.memories.slice(-4) } : null, eternal: dead ?? null, grave: grave ?? null, estate: estate ?? null };
  });
  (out.results as Array<Record<string, unknown>>)[(out.results as unknown[]).length - 1].dossiers = dossiers;
}
// similarity
if (results.length > 1) {
  const feats = results.map(featureVec);
  const matrix: Record<string, Record<string, { composite: number; dims: Record<string, number> }>> = {};
  for (let i = 0; i < results.length; i++) { matrix[results[i].cfg.id] = {}; for (let j = 0; j < results.length; j++) {
    const dims = { classMix: simFromShares(feats[i].classShares, feats[j].classShares), buildingMix: simFromShares(feats[i].buildShares, feats[j].buildShares), housingOcc: simFromShares(feats[i].occShares, feats[j].occShares), economyQuintiles: simFromShares(feats[i].quint, feats[j].quint), satisfactionTraj: trajSim(feats[i].satTraj, feats[j].satTraj), culture: cultureSim(feats[i].culture, feats[j].culture), traitMeans: cultureSim(feats[i].traits, feats[j].traits) };
    const composite = Object.values(dims).reduce((a, b) => a + b, 0) / Object.values(dims).length;
    matrix[results[i].cfg.id][results[j].cfg.id] = { composite: Number(composite.toFixed(4)), dims: Object.fromEntries(Object.entries(dims).map(([k, v]) => [k, Number(v.toFixed(4))])) };
  } }
  out.similarity = matrix; out.features = feats;
}
// pooled diversity
{
  const all = results.flatMap((r) => r.state.citizens);
  const nameCount = new Map<string, number>(); for (const c of all) nameCount.set(c.name, (nameCount.get(c.name) ?? 0) + 1);
  const dupNames = [...nameCount.entries()].filter(([, n]) => n > 1);
  const traitKey = (c: (typeof all)[0]) => ['generosity', 'sociability', 'ambition', 'honesty', 'piety'].map((a) => (c.traits as unknown as Record<string, string>)[a]).join('|');
  const tvCount = new Map<string, number>(); for (const c of all) tvCount.set(traitKey(c), (tvCount.get(traitKey(c)) ?? 0) + 1);
  const citizensWithDupTraitVector = all.filter((c) => (tvCount.get(traitKey(c)) ?? 0) > 1).length;
  const appKey = (c: (typeof all)[0]) => `${c.gender}|${wardrobeRenderKey(c)}`;
  const appCount = new Map<string, number>(); for (const c of all) appCount.set(appKey(c), (appCount.get(appKey(c)) ?? 0) + 1);
  out.diversity = { pooledCitizens: all.length, namePool: { male: MALE_NAMES.length, female: FEMALE_NAMES.length, totalFirstNames: MALE_NAMES.length + FEMALE_NAMES.length, note: 'names.ts has FIRST names only (pickCitizenName); no surname pool' }, distinctNamesUsed: nameCount.size, citizensSharingAName: all.filter((c) => (nameCount.get(c.name) ?? 0) > 1).length, maxNameCount: Math.max(...nameCount.values()), topDupNames: dupNames.sort((a, b) => b[1] - a[1]).slice(0, 8), distinctTraitVectors: tvCount.size, traitVectorSpace: '3^5=243', citizensWithDupTraitVector, distinctAppearanceKeys: appCount.size, sampleAttrs: all[0]?.attrs };
}
console.log('JSON_BEGIN'); console.log(JSON.stringify(out)); console.log('JSON_END');
// expose states for crisis probes via a side file of serialized mature state (HONEST or first result)
import { writeFileSync } from 'node:fs';
if (results.length) writeFileSync('/tmp/sim-mature.json', JSON.stringify(serializeGameState(results.find((r) => r.cfg.id === 'HONEST')?.state ?? results[0].state, 1_700_000_000_000 + TARGET_MONTHS * MONTH_MS)));
console.log('HOUSE_CAPACITY', HOUSE_CAPACITY, 'MAX_PROVINCES', MAX_PROVINCES);
