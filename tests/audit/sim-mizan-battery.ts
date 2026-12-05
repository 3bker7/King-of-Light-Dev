// Mizan م8 calibration battery — Chain Step 3, elements 10–11 (B27 gate).
// NO game source modified by this script; the two candidate constants
// under calibration are varied ONLY through the documented م8 hooks
// (globalThis.__MIZAN_CAP_PCT__ / __MIZAN_REVERSION__), set here from
// env BEFORE the game modules are imported.
//
// Runs (env-selected):
//   BATTERY_SET=personas   the five sim-mega personas × 60 months
//   BATTERY_SET=stress     «مُغرق منح» + «مجمّد إنفاق» × 60 months
//   BATTERY_SET=trace      HONEST month 1 in DAILY steps (price trace)
// Env: MIZAN_CAP_PCT (default 15), MIZAN_REVERSION (default 0.10),
//      BATTERY_MONTHS (default 60), BATTERY_OUT (JSON path).
//
// Pre-declared pass bands (Mizan plan §3 + §8, declared BEFORE the run):
//   worker surplus (median employed, wealth-delta/wage) ∈ [15%, 45%],
//     no 3 consecutive months outside for reasonable personas;
//   treasury cover ∈ [1.5, 6] months from month 6 (upward exit with
//     full shelves + no shortage = observation, not failure);
//   basket index ∈ [85, 125] on 12-month windows; no basic good pinned
//     at a band edge > 60 days (≈2 monthly snapshots); monthly index
//     volatility ≤ 8 points;
//   arrears exactly 0 silver for reasonable personas;
//   gold AND silver value drift exactly 0 in every snapshot;
//   GREEDY citizen surplus < KIND citizen surplus (measured gap);
//   GRANT_FLOOD must SHOW measured inflation (index > 125) without a
//     crash or value printing; FREEZE must SHOW measured deflation
//     (index < 85 or basics pinned at the low edge) without a crash.

const CAP = Number(process.env.MIZAN_CAP_PCT ?? 15);
const REV = Number(process.env.MIZAN_REVERSION ?? 0.1);
(globalThis as Record<string, unknown>).__MIZAN_CAP_PCT__ = CAP;
(globalThis as Record<string, unknown>).__MIZAN_REVERSION__ = REV;
// م4 sandbox: the wage-pressure candidates ride the same hook
// pattern (env WAGE_PRESSURE_K / WAGE_PRESSURE_P). P=0 pins every
// factor at exactly 1 — the loop plumbed but inert (paired baseline).
const WK = Number(process.env.WAGE_PRESSURE_K ?? 0.6);
const WP = Number(process.env.WAGE_PRESSURE_P ?? 0.35);
(globalThis as Record<string, unknown>).__WAGE_PRESSURE_K__ = WK;
(globalThis as Record<string, unknown>).__WAGE_PRESSURE_P__ = WP;

const { createFreshGameState, gameReducer, hydrateGameState } = await import('../../repo/src/game/gameState');
const { serializeGameState, simulateOfflineProgress } = await import('../../repo/src/game/save');
const { computeInflationIndex } = await import('../../repo/src/game/economy');
const { WAGE_BY_THEME, BASE_BUY_PRICES, PRICE_BANDS } = await import('../../repo/src/game/constants');
const { getTotalFood } = await import('../../repo/src/game/people');
const { computeWageMarket } = await import('../../repo/src/game/wagePressure');
const { listFoodPointsOfSale, totalShelfStock } = await import('../../repo/src/game/foodChannel');
const { makeSlotKey } = await import('../../repo/src/game/production');
const { createSeededRng } = await import('../../repo/src/game/rng');
type GameState = import('../../repo/src/game/types').GameState;
type ThemeId = import('../../repo/src/game/types').ThemeId;

const MONTH_MS = 30 * 3600 * 1000;
const MONTHS = Number(process.env.BATTERY_MONTHS ?? 60);
const SET = process.env.BATTERY_SET ?? 'personas';

type Tax = { mode: 'none' | 'grant' | 'take'; percent: number };
interface Cfg {
  id: string; seedNow: number; tax: Tax | ((m: number) => Tax) | null;
  buildPriority: ThemeId[]; landPerMonth: number; buyFoodBelow: number;
  sellAbove: number; materialSpend: boolean;
  start: { gold: number; crops: number; water: number; wealthMult: number; reputation: number; distantBlob: boolean };
}
const PERSONAS: Cfg[] = [
  { id: 'GREEDY', seedNow: 1001, tax: { mode: 'take', percent: 50 }, buildPriority: ['farm', 'sea', 'well', 'house'], landPerMonth: 1, buyFoodBelow: 5, sellAbove: 40, materialSpend: false, start: { gold: 200, crops: 20, water: 10, wealthMult: 0.5, reputation: 50, distantBlob: false } },
  { id: 'HONEST', seedNow: 2002, tax: { mode: 'take', percent: 15 }, buildPriority: ['farm', 'well', 'sea', 'house', 'clinic', 'mosque', 'shop', 'school'], landPerMonth: 2, buyFoodBelow: 30, sellAbove: 120, materialSpend: true, start: { gold: 500, crops: 20, water: 10, wealthMult: 1, reputation: 50, distantBlob: false } },
  { id: 'DECEITFUL', seedNow: 3003, tax: (m) => (m % 6 < 3 ? { mode: 'take', percent: 50 } : { mode: 'grant', percent: 30 }), buildPriority: ['farm', 'sea', 'house', 'shop', 'grand_market', 'theater'], landPerMonth: 3, buyFoodBelow: 10, sellAbove: 30, materialSpend: true, start: { gold: 800, crops: 60, water: 30, wealthMult: 1.5, reputation: 60, distantBlob: false } },
  { id: 'KIND', seedNow: 4004, tax: { mode: 'grant', percent: 25 }, buildPriority: ['house', 'clinic', 'farm', 'well', 'mosque', 'sea', 'garden', 'school'], landPerMonth: 2, buyFoodBelow: 50, sellAbove: 9999, materialSpend: true, start: { gold: 300, crops: 40, water: 20, wealthMult: 0.8, reputation: 55, distantBlob: false } },
  { id: 'FIRM', seedNow: 5005, tax: { mode: 'take', percent: 30 }, buildPriority: ['well', 'farm', 'house', 'clinic', 'school', 'mosque', 'sea', 'warehouse_bldg'], landPerMonth: 4, buyFoodBelow: 25, sellAbove: 150, materialSpend: true, start: { gold: 1500, crops: 20, water: 10, wealthMult: 1, reputation: 50, distantBlob: true } },
];
const STRESS: Cfg[] = [
  { id: 'GRANT_FLOOD', seedNow: 7007, tax: { mode: 'grant', percent: 50 }, buildPriority: ['house', 'farm'], landPerMonth: 0, buyFoodBelow: 999, sellAbove: 99999, materialSpend: false, start: { gold: 1500, crops: 40, water: 20, wealthMult: 1, reputation: 50, distantBlob: false } },
  { id: 'FREEZE', seedNow: 8008, tax: { mode: 'take', percent: 50 }, buildPriority: ['farm', 'well', 'house'], landPerMonth: 0, buyFoodBelow: 0, sellAbove: 5, materialSpend: false, start: { gold: 1500, crops: 20, water: 10, wealthMult: 1, reputation: 50, distantBlob: false } },
];

const foodOf = (s: GameState) => { const w = s.warehouse; return w.fish + w.crops + w.wheat + w.fruit + (w as unknown as Record<string, number>).meat + w.bread + w.lamb + w.beef; };
function worldGold(s: GameState): number {
  const cit = s.citizens.reduce((a, c) => a + (c.wealth || 0), 0);
  return s.gold + cit + (s.palaceOfPeople?.gold ?? 0) + (s.peoplesBank?.gold ?? 0);
}
/**
 * Total value in SILVER across every purse the ledger knows — the
 * inheritance suite's own worldSilver definition, extended with the
 * treasury silver purse and the palace silver purse, and corrected
 * to the gold-fix identity (goldLedger.ts totalWorldSilver, the
 * conservation meter of record): inheritanceTrustsSilver is NOT
 * added — minors' trusts are an earmark INSIDE palace custody
 * (heldEstates x 100 + palace silver already equals them); adding
 * it counted the same silver twice (m4 panel ruling (b): the
 * battery's own 150/5,600/15,400/900 "drifts" were this stick
 * artifact, not the engine). heldEstates is NOT added: it is a
 * custody MEMO inside the palace's gold (the B29 builder's
 * probe-verified accounting), and the palace's fractional silver
 * purse (0-99) MUST be counted — an estate's Bayt al-Mal fraction
 * lands there, and omitting it fakes a leak of exactly that
 * fraction (the battery's first-run artifact: a phantom ±100 / −50
 * that dissolved under this definition).
 */
function worldSilverValue(s: GameState): number {
  let v = worldGold(s) * 100;
  v += s.citizens.reduce((a, c) => a + Math.min(99, Math.max(0, Math.floor(c.wageSilver ?? 0))), 0);
  v += Math.max(0, Math.floor(s.treasurySilver ?? 0));
  v += Math.min(99, Math.max(0, Math.floor(s.palaceOfPeople?.silver ?? 0)));
  return v;
}
function applyStart(s: GameState, cfg: Cfg): GameState {
  let out: GameState = { ...s, gold: cfg.start.gold, reputation: cfg.start.reputation, warehouse: { ...s.warehouse, crops: cfg.start.crops, water: cfg.start.water }, citizens: s.citizens.map((c) => ({ ...c, wealth: Math.round(c.wealth * cfg.start.wealthMult) })) };
  out = { ...out, citizenWealth: out.citizens.reduce((a, c) => a + c.wealth, 0) };
  if (cfg.start.distantBlob) out = { ...out, cubes: out.cubes.map((c) => (c.row <= 2 && c.col <= 3 ? { ...c, owner: 'player' as const } : c)) };
  return out;
}
/**
 * The persona policy (sim-mega's, verbatim in behaviour) — plus the
 * month's EXTERNAL value flow in silver: the treasury-gold delta of
 * the WORLD-FACING dispatches only (bourse trades, material buys,
 * land buys). Tax/build dispatches move value between counted
 * purses; these three face the outside world market / land sink.
 */
function policy(s: GameState, cfg: Cfg, month: number): { state: GameState; extSilver: number } {
  if (!cfg.tax) return { state: s, extSilver: 0 };
  let ext = 0;
  const tax = typeof cfg.tax === 'function' ? cfg.tax(month) : cfg.tax;
  s = gameReducer(s, { type: 'SET_TAX_POLICY', mode: tax.mode, percent: tax.percent });
  if (cfg.materialSpend && s.gold > 200) {
    const g0 = s.gold;
    s = gameReducer(s, { type: 'BUY_MATERIALS', items: { wood: 4, stone: 2 } });
    ext += (s.gold - g0) * 100;
  }
  if (cfg.landPerMonth > 0 && s.gold > 150) {
    const owned = new Set(s.cubes.filter((c) => c.owner === 'player').map((c) => c.id));
    const cand = s.cubes.filter((c) => c.owner !== 'player' && c.owner !== 'bank' && [...owned].some((id) => { const o = s.cubes[id]; return Math.max(Math.abs(o.row - c.row), Math.abs(o.col - c.col)) <= 1; })).slice(0, cfg.landPerMonth).map((c) => c.id);
    if (cand.length) {
      const g0 = s.gold;
      s = gameReducer(s, { type: 'BUY_CUBES_BULK', cubeIds: cand });
      ext += (s.gold - g0) * 100;
    }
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
  if (food > cfg.sellAbove && s.warehouse.crops > 10) {
    const g0 = s.gold;
    s = gameReducer(s, { type: 'TRADE_RESOURCE', resource: 'crops', side: 'sell', quantity: 10 });
    ext += (s.gold - g0) * 100;
  }
  if (food < cfg.buyFoodBelow && s.gold > 60) {
    const g0 = s.gold;
    s = gameReducer(s, { type: 'TRADE_RESOURCE', resource: 'crops', side: 'buy', quantity: 10 });
    ext += (s.gold - g0) * 100;
  }
  return { state: s, extSilver: ext };
}

const BASICS = ['fish', 'crops', 'wheat', 'flour', 'bread', 'lamb', 'beef', 'fruit'] as const;

interface MonthRec {
  month: number; basket: number; cover: number | null; surplusPct: number | null;
  arrearsSilver: number; goldDrift: number; silverDrift: number; pop: number;
  unmetFood: number; shelfFood: number; pinnedBasics: string[];
  vacancy: Record<string, number>;
  // م4 (board C4): share of employed citizens whose TABLE wage is at
  // or below the royal floor — the structural limit on downward
  // pressure, reported, never massaged.
  floorBoundShare: number | null;
  // م4: the seat-side vacancy ratio (vacant / (vacant + waiters))
  // from the game's own market counts — the gauge the factor
  // actually answers to, beside the citizen-side one above.
  seatVacancy: Record<string, number>;
}
function median(xs: number[]): number {
  if (!xs.length) return 0;
  const a = [...xs].sort((x, y) => x - y);
  return a.length % 2 ? a[(a.length - 1) / 2] : (a[a.length / 2 - 1] + a[a.length / 2]) / 2;
}

function runKingdom(cfg: Cfg, targetMonths: number) {
  // F3 (i): pin the harness — the gold fix's optional rng threads
  // through genesis (founders' traits were the one unpinned draw:
  // two processes building the "same" kingdom got different people).
  // genesisSeed stays undefined so the classic endowment — and the
  // battery's baselines — are unchanged; only the founders are pinned.
  let s = applyStart(createFreshGameState(cfg.seedNow, undefined, createSeededRng(cfg.seedNow)), cfg);
  const startGold = worldGold(s);
  const startSilver = worldSilverValue(s);
  let now = 1_700_000_000_000;
  let broke: string | null = null;
  const recs: MonthRec[] = [];
  let prevWealth = new Map<number, number>(s.citizens.map((c) => [c.id, c.wealth]));
  let prevJobs = new Map<number, string | null>(s.citizens.map((c) => [c.id, c.jobThemeId]));
  for (let m = 1; m <= targetMonths; m++) {
    try {
      s = policy(s, cfg, m).state;
      const persisted = serializeGameState(s, now);
      const { restored } = simulateOfflineProgress(persisted, now + MONTH_MS);
      s = hydrateGameState(restored);
      now += MONTH_MS;
    } catch (e) {
      broke = `EXCEPTION month ${m}: ${e instanceof Error ? e.message : String(e)}`;
      break;
    }
    if (!Number.isFinite(s.gold) || s.population <= 0) { broke = `COLLAPSE month ${m}`; break; }
    // worker surplus: citizens employed at BOTH month ends
    const deltas: number[] = [];
    for (const c of s.citizens) {
      const theme = c.jobThemeId;
      if (!theme || prevJobs.get(c.id) !== theme) continue;
      const wage = Math.max((WAGE_BY_THEME as Record<string, number>)[theme] ?? 0, s.minimumWageGold || 0);
      if (wage <= 0 || !prevWealth.has(c.id)) continue;
      deltas.push(((c.wealth - (prevWealth.get(c.id) ?? 0)) / wage) * 100);
    }
    prevWealth = new Map(s.citizens.map((c) => [c.id, c.wealth]));
    prevJobs = new Map(s.citizens.map((c) => [c.id, c.jobThemeId]));
    const outflow = (s.lastPayroll?.paid ?? 0) + (s.lastMonthStats?.upkeepPaid ?? 0) + (s.lastMonthStats?.livingAllowancePaid ?? 0);
    const palaceAvail = Math.max(0, Math.min((s.palaceOfPeople?.gold ?? 0) - 500, 600));
    const cover = outflow > 0 ? (s.gold + palaceAvail) / outflow : null;
    const band = s.level === 1 ? PRICE_BANDS.level1 : PRICE_BANDS.level2;
    const pinned = BASICS.filter((r) => {
      const p = s.prices[r]; const base = BASE_BUY_PRICES[r];
      return p <= Math.max(1, Math.floor(base * band.lo)) || p >= Math.ceil(base * band.hi);
    });
    const snap = (s.mizanSnapshots ?? [])[s.mizanSnapshots.length - 1];
    const vacancy: Record<string, number> = {};
    if (snap?.waitingByTheme) {
      for (const [theme, waiting] of Object.entries(snap.waitingByTheme)) {
        const seated = s.citizens.filter((c) => c.jobThemeId === theme).length;
        vacancy[theme] = waiting + seated > 0 ? waiting / (waiting + seated) : 0;
      }
    }
    // م4 measurements (C4 + seat-side gauge), from the live state.
    let floorBoundShare: number | null = null;
    {
      let employed = 0; let bound = 0;
      for (const c of s.citizens) {
        if (!c.jobThemeId) continue;
        employed++;
        const table = (WAGE_BY_THEME as Record<string, number>)[c.jobThemeId] ?? 0;
        if (table <= (s.minimumWageGold || 0)) bound++;
      }
      if (employed > 0) floorBoundShare = Math.round((bound / employed) * 1000) / 1000;
    }
    const seatVacancy: Record<string, number> = {};
    {
      const market = computeWageMarket(s.citizens, s.cubes, s.totalMonths);
      for (const [theme, row] of Object.entries(market)) {
        if (!row || row.seats <= 0) continue;
        seatVacancy[theme] = row.vacant + row.waiters > 0 ? row.vacant / (row.vacant + row.waiters) : 0.5;
      }
    }
    // F3 (ii): shelf stock via the live food-channel API (mizanGauges
    // pattern) — the old 1-arg listFoodPointsOfSale(s.cubes) call went
    // stale at B23 (3-arg signature) and threw TypeError the moment a
    // shop stood; FoodPointOfSale never had a stockTotal field either.
    // Shelf stock counts whether or not a seller is seated this instant.
    const citizenIds = new Set(s.citizens.map((c) => c.id));
    const allSlots = new Set<string>();
    for (const cube of s.cubes) {
      if (cube.owner !== 'player') continue;
      allSlots.add(makeSlotKey(cube.id, 0));
      allSlots.add(makeSlotKey(cube.id, 1));
    }
    const posList = listFoodPointsOfSale(s.cubes, allSlots, citizenIds);
    let shelfFood = 0;
    for (const good of ['fish', 'crops', 'fruit', 'lamb', 'beef', 'bread'] as const) {
      shelfFood += totalShelfStock(s.chains, posList, good);
    }
    shelfFood += getTotalFood(s.warehouse);
    recs.push({
      month: m,
      basket: Math.round(computeInflationIndex(s.prices) * 10) / 10,
      cover: cover !== null ? Math.round(cover * 100) / 100 : null,
      surplusPct: deltas.length ? Math.round(median(deltas) * 10) / 10 : null,
      arrearsSilver: snap?.arrearsSilver ?? 0,
      goldDrift: worldGold(s) - startGold,
      // THE conservation gate (Mizan §8-1): total VALUE drift in
      // silver across every counted purse. The kingdom is a CLOSED
      // system in this game's model — bourse trades settle against
      // the people's bank, land/material payments land in counted
      // purses, arrivals are funded inside (post-E1) and departures
      // sweep back — so the honest expectation is exactly 0, the
      // same metric the mega-audit's 5×167 measurement reported.
      // Raw gold drift is informational only: silver consolidating
      // into whole gold moves it legally.
      silverDrift: worldSilverValue(s) - startSilver,
      pop: s.population,
      unmetFood: s.lastMonthStats?.unmetFood ?? 0,
      shelfFood,
      pinnedBasics: pinned,
      vacancy,
      floorBoundShare,
      seatVacancy,
    });
  }
  return { id: cfg.id, broke, months: recs, finalPop: s.population, finalGold: s.gold, finalFactors: s.wagePressure?.factors ?? {} };
}

function summarize(r: ReturnType<typeof runKingdom>) {
  const ms = r.months;
  const surplusSeries = ms.map((x) => x.surplusPct).filter((x): x is number => x !== null);
  let outsideRun = 0; let maxOutsideRun = 0;
  for (const x of ms) {
    if (x.surplusPct !== null && (x.surplusPct < 15 || x.surplusPct > 45)) { outsideRun++; maxOutsideRun = Math.max(maxOutsideRun, outsideRun); }
    else outsideRun = 0;
  }
  const coverFrom6 = ms.filter((x) => x.month >= 6 && x.cover !== null);
  const coverOut = coverFrom6.filter((x) => (x.cover as number) < 1.5 || (x.cover as number) > 6);
  const coverOutBenign = coverOut.filter((x) => (x.cover as number) > 6 && x.unmetFood === 0 && x.shelfFood > 0);
  const baskets = ms.map((x) => x.basket);
  const maxVol = baskets.reduce((a, b, i) => (i === 0 ? a : Math.max(a, Math.abs(b - baskets[i - 1]))), 0);
  const win12 = baskets.slice(-12);
  const basket12Avg = win12.length ? Math.round((win12.reduce((a, b) => a + b, 0) / win12.length) * 10) / 10 : null;
  // band-edge pinning: longest run of months any single basic stays pinned
  let pinMax = 0;
  for (const good of BASICS) {
    let run = 0;
    for (const x of ms) { run = x.pinnedBasics.includes(good) ? run + 1 : 0; pinMax = Math.max(pinMax, run); }
  }
  // profession vacancy: longest run with ratio > 0.8 or < 0.2 (themes seen)
  const themes = new Set<string>();
  ms.forEach((x) => Object.keys(x.vacancy).forEach((t) => themes.add(t)));
  let vacMaxRun = 0; let vacTheme = '';
  for (const t of themes) {
    let run = 0;
    for (const x of ms) {
      const v = x.vacancy[t];
      run = v !== undefined && (v > 0.8 || v < 0.2) ? run + 1 : 0;
      if (run > vacMaxRun) { vacMaxRun = run; vacTheme = t; }
    }
  }
  return {
    id: r.id, broke: r.broke, monthsRun: ms.length, finalPop: r.finalPop, finalGold: r.finalGold,
    surplusMedianPct: surplusSeries.length ? Math.round(median(surplusSeries) * 10) / 10 : null,
    surplusMaxOutsideRun: maxOutsideRun,
    surplusSeriesByMonth: ms.map((x) => x.surplusPct),
    coverOutOfBand: coverOut.length, coverOutBenignUpward: coverOutBenign.length,
    basketMin: Math.min(...baskets), basketMax: Math.max(...baskets), basket12Avg,
    basketMaxMonthlyVolatility: Math.round(maxVol * 10) / 10,
    pinnedBasicMaxMonths: pinMax,
    arrearsMaxSilver: Math.max(0, ...ms.map((x) => x.arrearsSilver)),
    goldDriftMaxAbs: Math.max(0, ...ms.map((x) => Math.abs(x.goldDrift))),
    silverDriftMaxAbs: Math.max(0, ...ms.map((x) => Math.abs(x.silverDrift))),
    vacancyMaxRun: vacMaxRun, vacancyTheme: vacTheme,
    floorBoundShareMedian: (() => { const xs = ms.map((x) => x.floorBoundShare).filter((x): x is number => x !== null); return xs.length ? Math.round(median(xs) * 1000) / 1000 : null; })(),
    seatVacancyMaxRun: (() => { const th = new Set<string>(); ms.forEach((x) => Object.keys(x.seatVacancy).forEach((t) => th.add(t))); let best = 0; for (const t of th) { let run = 0; for (const x of ms) { const v = x.seatVacancy[t]; run = v !== undefined && (v > 0.8 || v < 0.2) ? run + 1 : 0; best = Math.max(best, run); } } return best; })(),
    finalFactors: r.finalFactors,
    unmetFoodTotal: ms.reduce((a, x) => a + x.unmetFood, 0),
  };
}

async function main() {
  const out: Record<string, unknown> = { capPct: CAP, reversion: REV, months: MONTHS, set: SET, wageK: WK, wageP: WP };
  if (SET === 'trace') {
    // HONEST, month 1 in daily steps: the finance committee's demanded
    // first-month daily price trace.
    const cfg = PERSONAS[1];
    let s = applyStart(createFreshGameState(cfg.seedNow, undefined, createSeededRng(cfg.seedNow)), cfg);
    let now = 1_700_000_000_000;
    const trace: Array<{ day: number; prices: Record<string, number>; basket: number }> = [];
    for (let d = 1; d <= 30; d++) {
      s = policy(s, cfg, 1).state;
      const persisted = serializeGameState(s, now);
      const { restored } = simulateOfflineProgress(persisted, now + 3600 * 1000);
      s = hydrateGameState(restored);
      now += 3600 * 1000;
      const prices: Record<string, number> = {};
      for (const r of BASICS) prices[r] = s.prices[r];
      trace.push({ day: d, prices, basket: Math.round(computeInflationIndex(s.prices) * 10) / 10 });
    }
    out.trace = trace;
  } else {
    const only = (process.env.BATTERY_ONLY ?? '').split(',').filter(Boolean);
    const cfgs = (SET === 'stress' ? STRESS : PERSONAS).filter(
      (c) => !only.length || only.includes(c.id)
    );
    out.kingdoms = cfgs.map((cfg) => {
      const t0 = Date.now();
      const r = runKingdom(cfg, MONTHS);
      const sum = summarize(r);
      console.log(`BATTERY ${sum.id} cap=${CAP} rev=${REV} months=${sum.monthsRun} broke=${sum.broke ?? 'no'} surplus=${sum.surplusMedianPct}% coverOut=${sum.coverOutOfBand}(benign ${sum.coverOutBenignUpward}) basket=[${sum.basketMin},${sum.basketMax}] avg12=${sum.basket12Avg} vol=${sum.basketMaxMonthlyVolatility} pin=${sum.pinnedBasicMaxMonths}mo arrears=${sum.arrearsMaxSilver} goldDrift=${sum.goldDriftMaxAbs} silverDrift=${sum.silverDriftMaxAbs} vacRun=${sum.vacancyMaxRun}(${sum.vacancyTheme}) unmet=${sum.unmetFoodTotal} (${Math.round((Date.now() - t0) / 1000)}s)`);
      return sum;
    });
  }
  if (process.env.BATTERY_OUT) {
    const { writeFileSync } = await import('node:fs');
    writeFileSync(process.env.BATTERY_OUT, JSON.stringify(out, null, 1));
  }
  console.log('BATTERY DONE', SET, 'cap', CAP, 'rev', REV);
}
await main();
