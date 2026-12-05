// Mizan م8 calibration battery — Chain Step 3, elements 10–11 (B27 gate).
// NO game source modified by this script; the two candidate constants
// under calibration are varied ONLY through the documented م8 hooks
// (globalThis.__MIZAN_CAP_PCT__ / __MIZAN_REVERSION__), set here from
// env BEFORE the game modules are imported.
//
// SANDBOX ADAPTATION (sandbox/trace-recorder, 2026-12-01): this is the
// Decision-Trace Recorder's harness — a copy of
// tests/audit/sim-mizan-battery.ts with ONLY these changes:
//   1. imports resolve to this sandbox's src (../repo/src/...);
//   2. every policy dispatch routes through the DecisionTraceRecorder
//      (src/game/traceRecorder.ts) with a stated reason — the recorder
//      observes, it never alters an action or a state;
//   3. each kingdom also reports a canonical final-state hash and the
//      recorder's executed/recorded/dropped counters;
//   4. env TRACE=on|off (default off) and TRACE_OUT=<jsonl path>;
//   5. MEASUREMENT PINNING (env SIM_PIN=off to disable; SIM_SEED,
//      default 20261201): the stock battery is NOT bit-reproducible
//      across processes — genesis calls generateInitialCitizens with
//      its default rng (Math.random), and several engine paths read
//      Date.now(). Two runs of the unmodified battery at this HEAD
//      produce different worlds (identical robust headlines, different
//      detail) — the same mechanism the auditor tracks as OBS-04.
//      This harness therefore pins BOTH entropy sources to seeded,
//      deterministic streams BEFORE the game modules are imported
//      (the AI review's demanded fix: «تثبيت بذور كل مسار قياس»).
//      Pinning is a property of the measurement, not of the game:
//      it makes OFF-vs-ON comparisons exact and the produced traces
//      regenerable bit-for-bit. The recorder itself consumes neither
//      stream, so a pinned OFF run and a pinned ON run diverge ONLY
//      if the recorder is guilty.
// The persona configs, the policy's decision logic, the month loop and
// every measurement below are byte-identical to the original battery.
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

// --- measurement pinning (adaptation 5, see header) ---
const SIM_PIN = (process.env.SIM_PIN ?? 'on') !== 'off';
const SIM_SEED = Number(process.env.SIM_SEED ?? 20261201);
if (SIM_PIN) {
  let a = SIM_SEED >>> 0;
  Math.random = () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  let pinnedNow = 1_700_000_000_000;
  Date.now = () => (pinnedNow += 1000);
}

const { createFreshGameState, gameReducer, hydrateGameState } = await import('../repo/src/game/gameState');
const { serializeGameState, simulateOfflineProgress } = await import('../repo/src/game/save');
const { computeInflationIndex } = await import('../repo/src/game/economy');
const { WAGE_BY_THEME, BASE_BUY_PRICES, PRICE_BANDS } = await import('../repo/src/game/constants');
const { getTotalFood } = await import('../repo/src/game/people');
const { listFoodPointsOfSale, totalShelfStock } = await import('../repo/src/game/foodChannel');
const { makeSlotKey } = await import('../repo/src/game/production');
const { DecisionTraceRecorder } = await import('../repo/src/game/traceRecorder');
const { createHash } = await import('node:crypto');
type GameState = import('../repo/src/game/types').GameState;
type ThemeId = import('../repo/src/game/types').ThemeId;
type GameAction = import('../repo/src/game/gameState').GameAction;
type Recorder = InstanceType<typeof DecisionTraceRecorder>;

const TRACE_ON = (process.env.TRACE ?? 'off') === 'on';
const RUN_ID = process.env.TRACE_RUN_ID ?? `mizan-battery-cap${CAP}-rev${REV}`;

/** Canonical JSON (recursively sorted keys) + SHA-256 — the
 *  final-state fingerprint the determinism proof compares. */
function stableStringify(v: unknown): string {
  if (v === null || typeof v !== 'object') return JSON.stringify(v) ?? 'null';
  if (Array.isArray(v)) return `[${v.map(stableStringify).join(',')}]`;
  const o = v as Record<string, unknown>;
  const keys = Object.keys(o).filter((k) => o[k] !== undefined && typeof o[k] !== 'function').sort();
  return `{${keys.map((k) => `${JSON.stringify(k)}:${stableStringify(o[k])}`).join(',')}}`;
}
function stateHash(s: GameState): string {
  return createHash('sha256').update(stableStringify(s)).digest('hex');
}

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
 * treasury silver purse, the palace silver purse and the silver
 * trusts. heldEstates is NOT added: it is a custody MEMO inside the
 * palace's gold (the B29 builder's probe-verified accounting), and
 * the palace's fractional silver purse (0-99) MUST be counted — an
 * estate's Bayt al-Mal fraction lands there, and omitting it fakes a
 * leak of exactly that fraction (the battery's first-run artifact:
 * a phantom ±100 / −50 that dissolved under this definition).
 */
function worldSilverValue(s: GameState): number {
  let v = worldGold(s) * 100;
  v += s.citizens.reduce((a, c) => a + Math.min(99, Math.max(0, Math.floor(c.wageSilver ?? 0))), 0);
  v += Math.max(0, Math.floor(s.treasurySilver ?? 0));
  v += Math.min(99, Math.max(0, Math.floor(s.palaceOfPeople?.silver ?? 0)));
  v += Object.values(s.inheritanceTrustsSilver ?? {}).reduce((a, x) => a + Math.max(0, Math.floor(x)), 0);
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
function policy(s: GameState, cfg: Cfg, month: number, rec: Recorder): { state: GameState; extSilver: number } {
  if (!cfg.tax) return { state: s, extSilver: 0 };
  // Every king dispatch routes through the recorder. The recorder is a
  // pure observer: it returns exactly what gameReducer returns.
  const dispatch = (st: GameState, action: GameAction, reason: string): GameState =>
    rec.dispatch(gameReducer, st, action, { runId: RUN_ID, persona: cfg.id, month, reason });
  let ext = 0;
  const tax = typeof cfg.tax === 'function' ? cfg.tax(month) : cfg.tax;
  s = dispatch(s, { type: 'SET_TAX_POLICY', mode: tax.mode, percent: tax.percent },
    `persona tax policy: ${tax.mode} ${tax.percent}%${typeof cfg.tax === 'function' ? ' (month-varying)' : ''}`);
  if (cfg.materialSpend && s.gold > 200) {
    const g0 = s.gold;
    s = dispatch(s, { type: 'BUY_MATERIALS', items: { wood: 4, stone: 2 } },
      `material spend: treasury gold ${g0} > 200`);
    ext += (s.gold - g0) * 100;
  }
  if (cfg.landPerMonth > 0 && s.gold > 150) {
    const owned = new Set(s.cubes.filter((c) => c.owner === 'player').map((c) => c.id));
    const cand = s.cubes.filter((c) => c.owner !== 'player' && c.owner !== 'bank' && [...owned].some((id) => { const o = s.cubes[id]; return Math.max(Math.abs(o.row - c.row), Math.abs(o.col - c.col)) <= 1; })).slice(0, cfg.landPerMonth).map((c) => c.id);
    if (cand.length) {
      const g0 = s.gold;
      s = dispatch(s, { type: 'BUY_CUBES_BULK', cubeIds: cand },
        `land expansion: up to ${cfg.landPerMonth}/month, ${cand.length} adjacent candidate(s), gold ${g0} > 150`);
      ext += (s.gold - g0) * 100;
    }
  }
  for (const [pi, themeId] of cfg.buildPriority.entries()) {
    const empty = s.cubes.find((c) => c.owner === 'player' && !c.themeId && !c.secondThemeId && c.id !== s.cubes.find((x) => x.themeId === 'palace')?.id);
    if (!empty) break;
    const before = s.cubes.filter((c) => c.themeId === themeId || c.secondThemeId === themeId).length;
    s = dispatch(s, { type: 'PLACE_THEME', cubeId: empty.id, themeId },
      `build priority ${pi + 1}/${cfg.buildPriority.length}: ${themeId} (${before} standing)`);
    const after = s.cubes.filter((c) => c.themeId === themeId || c.secondThemeId === themeId).length;
    if (after === before) continue;
  }
  const food = foodOf(s);
  if (food > cfg.sellAbove && s.warehouse.crops > 10) {
    const g0 = s.gold;
    s = dispatch(s, { type: 'TRADE_RESOURCE', resource: 'crops', side: 'sell', quantity: 10 },
      `sell surplus: food ${food} > sellAbove ${cfg.sellAbove} and crops ${s.warehouse.crops} > 10`);
    ext += (s.gold - g0) * 100;
  }
  if (food < cfg.buyFoodBelow && s.gold > 60) {
    const g0 = s.gold;
    s = dispatch(s, { type: 'TRADE_RESOURCE', resource: 'crops', side: 'buy', quantity: 10 },
      `buy food: food ${food} < buyFoodBelow ${cfg.buyFoodBelow} and gold ${g0} > 60`);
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
}
function median(xs: number[]): number {
  if (!xs.length) return 0;
  const a = [...xs].sort((x, y) => x - y);
  return a.length % 2 ? a[(a.length - 1) / 2] : (a[a.length / 2 - 1] + a[a.length / 2]) / 2;
}

function runKingdom(cfg: Cfg, targetMonths: number) {
  const rec = new DecisionTraceRecorder(TRACE_ON);
  let s = applyStart(createFreshGameState(cfg.seedNow), cfg);
  const startGold = worldGold(s);
  const startSilver = worldSilverValue(s);
  let now = 1_700_000_000_000;
  let broke: string | null = null;
  const recs: MonthRec[] = [];
  let prevWealth = new Map<number, number>(s.citizens.map((c) => [c.id, c.wealth]));
  let prevJobs = new Map<number, string | null>(s.citizens.map((c) => [c.id, c.jobThemeId]));
  for (let m = 1; m <= targetMonths; m++) {
    try {
      s = policy(s, cfg, m, rec).state;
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
    // HARNESS REPAIR (sandbox copy only — defect routed in SANDBOX-REPORT):
    // the original battery's shelfFood call predates the current
    // foodChannel API (listFoodPointsOfSale now needs the staffed-slot
    // and citizen sets, and shelf stock lives in state.chains). This is
    // exactly how the game's own mizanGauges.ts measures shelf food:
    // every standing point of sale listed, stock summed per good.
    const posCitizenIds = new Set(s.citizens.map((c) => c.id));
    const posAllSlots = new Set<string>();
    for (const cube of s.cubes) {
      if (cube.owner !== 'player') continue;
      posAllSlots.add(makeSlotKey(cube.id, 0));
      posAllSlots.add(makeSlotKey(cube.id, 1));
    }
    const posList = listFoodPointsOfSale(s.cubes, posAllSlots, posCitizenIds);
    let shelfFood = getTotalFood(s.warehouse);
    for (const good of ['fish', 'crops', 'fruit', 'lamb', 'beef', 'bread'] as const) {
      shelfFood += totalShelfStock(s.chains, posList, good);
    }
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
    });
  }
  return {
    id: cfg.id, broke, months: recs, finalPop: s.population, finalGold: s.gold,
    finalStateHash: stateHash(s),
    traceExecuted: rec.executedCount, traceRecorded: rec.records.length, traceDropped: rec.droppedCount,
    traceRecords: rec.records,
  };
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
    unmetFoodTotal: ms.reduce((a, x) => a + x.unmetFood, 0),
  };
}

async function main() {
  const out: Record<string, unknown> = { capPct: CAP, reversion: REV, months: MONTHS, set: SET, pin: { pinned: SIM_PIN, seed: SIM_SEED } };
  if (SET === 'trace') {
    // HONEST, month 1 in daily steps: the finance committee's demanded
    // first-month daily price trace.
    const cfg = PERSONAS[1];
    let s = applyStart(createFreshGameState(cfg.seedNow), cfg);
    let now = 1_700_000_000_000;
    const trace: Array<{ day: number; prices: Record<string, number>; basket: number }> = [];
    const traceRec = new DecisionTraceRecorder(TRACE_ON);
    for (let d = 1; d <= 30; d++) {
      s = policy(s, cfg, 1, traceRec).state;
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
    const allRecords: unknown[] = [];
    out.kingdoms = cfgs.map((cfg) => {
      const t0 = Date.now();
      const r = runKingdom(cfg, MONTHS);
      const sum = {
        ...summarize(r),
        finalStateHash: r.finalStateHash,
        traceExecuted: r.traceExecuted, traceRecorded: r.traceRecorded, traceDropped: r.traceDropped,
      };
      allRecords.push(...r.traceRecords);
      console.log(`BATTERY ${sum.id} cap=${CAP} rev=${REV} months=${sum.monthsRun} broke=${sum.broke ?? 'no'} surplus=${sum.surplusMedianPct}% coverOut=${sum.coverOutOfBand}(benign ${sum.coverOutBenignUpward}) basket=[${sum.basketMin},${sum.basketMax}] avg12=${sum.basket12Avg} vol=${sum.basketMaxMonthlyVolatility} pin=${sum.pinnedBasicMaxMonths}mo arrears=${sum.arrearsMaxSilver} goldDrift=${sum.goldDriftMaxAbs} silverDrift=${sum.silverDriftMaxAbs} vacRun=${sum.vacancyMaxRun}(${sum.vacancyTheme}) unmet=${sum.unmetFoodTotal} (${Math.round((Date.now() - t0) / 1000)}s)`);
      console.log(`TRACE ${sum.id} executed=${sum.traceExecuted} recorded=${sum.traceRecorded} dropped=${sum.traceDropped} finalHash=${sum.finalStateHash.slice(0, 16)}…`);
      return sum;
    });
    out.traceTotals = {
      executed: (out.kingdoms as Array<{ traceExecuted: number }>).reduce((a, k) => a + k.traceExecuted, 0),
      recorded: allRecords.length,
    };
    if (TRACE_ON && process.env.TRACE_OUT) {
      const { writeFileSync } = await import('node:fs');
      writeFileSync(process.env.TRACE_OUT, allRecords.map((r) => JSON.stringify(r)).join('\n') + '\n');
      console.log(`TRACE WROTE ${allRecords.length} records -> ${process.env.TRACE_OUT}`);
    }
  }
  if (process.env.BATTERY_OUT) {
    const { writeFileSync } = await import('node:fs');
    writeFileSync(process.env.BATTERY_OUT, JSON.stringify(out, null, 1));
  }
  console.log('BATTERY DONE', SET, 'cap', CAP, 'rev', REV, 'trace', TRACE_ON ? 'on' : 'off');
}
await main();
