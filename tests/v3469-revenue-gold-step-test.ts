// V3.469 — revenue/sink month stats are GOLD-equivalent, not silver.
// spending.ts divides the silver flows by 100 before recording
// ("stats report gold-equivalent"), so foodRevenue 85.76 is gold on
// the copper step. Both hydrate sanitizers cleaned it with
// cleanSilverAmount, rounding gold to the nearest 0.5 — a 35-day
// simulation round-trip rewrote 85.76 -> 86 on re-entry, and any
// revenue under 0.25 gold vanished. Same family: the mizan snapshot
// treasury income/outflow gold floored to whole gold, and the salary
// monthTreasuryBeforeSilver floored away its half-silver. Law: every
// money record revives on the step it was recorded on; forged
// negatives/junk invent nothing.
import { createFreshGameState, gameReducer, hydrateGameState } from '../src/game/gameState';
import { serializeGameState } from '../src/game/save';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { GameState } from '../src/game/types';

let pass = 0; let fail = 0;
const check = (name: string, cond: boolean, extra = '') => {
  if (cond) { pass++; console.log('ok -', name); }
  else { fail++; console.log('FAIL -', name, extra); }
};
check('version stamp', /^V3\.\d+$/.test(GAME_VERSION), GAME_VERSION);

const T = Date.UTC(2026, 11, 17, 12);
const fresh = createFreshGameState(T, 11, createSeededRng(11));
const state: GameState = {
  ...fresh,
  lastMonthStats: {
    ...fresh.lastMonthStats,
    foodRevenue: 85.76,
    leisureRevenue: 3.24,
    importSink: 12.34,
    leisureSink: 0.24,
  },
  salarySystem: { ...fresh.salarySystem, monthTreasuryBeforeSilver: 167237.5 },
  mizanSnapshots: [{
    totalMonths: 1, basketIndex: 100, foodBasketIndex: 100, assetIndex: 100,
    silverRatioPct: 50, valueDwellMonths: null, treasuryCoverMonths: null,
    treasuryOutflow: { payrollGold: 12.375, upkeepGold: 1.625, livingAllowanceGold: 0.5 },
    treasuryIncomeGold: 85.76, arrearsSilver: 0, entities: [],
    waitingByTheme: {}, vacantThemes: [],
  }] as never,
};
const restored = hydrateGameState(serializeGameState(state, T));
const s = restored.lastMonthStats;
check('food revenue gold survives exact', s.foodRevenue === 85.76, JSON.stringify(s));
check('leisure revenue gold survives exact', s.leisureRevenue === 3.24, JSON.stringify(s));
check('import sink gold survives exact', s.importSink === 12.34, JSON.stringify(s));
check('sub-quarter leisure sink not erased', s.leisureSink === 0.24, JSON.stringify(s));
check('salary treasury-before keeps half-silver',
  restored.salarySystem.monthTreasuryBeforeSilver === 167237.5,
  String(restored.salarySystem.monthTreasuryBeforeSilver));
const snap = restored.mizanSnapshots?.[0];
check('mizan treasury income gold survives exact', snap?.treasuryIncomeGold === 85.76, JSON.stringify(snap));
check('mizan outflow gold survives on copper step',
  snap?.treasuryOutflow?.payrollGold === 12.375 &&
  snap?.treasuryOutflow?.upkeepGold === 1.625 &&
  snap?.treasuryOutflow?.livingAllowanceGold === 0.5, JSON.stringify(snap));

const { integrity: _stamp, ...unstamped } = serializeGameState(state, T);
const forged = hydrateGameState({ ...unstamped,
  lastMonthStats: { ...state.lastMonthStats, foodRevenue: -5, leisureRevenue: 'x', importSink: 12.346, leisureSink: Number.NaN },
  salarySystem: { ...state.salarySystem, monthTreasuryBeforeSilver: -10 },
} as never);
check('forged negative revenue invents nothing', forged.lastMonthStats.foodRevenue === 0);
check('forged junk revenue invents nothing', forged.lastMonthStats.leisureRevenue === 0);
check('forged off-step sink snaps to copper step', forged.lastMonthStats.importSink === 12.345,
  String(forged.lastMonthStats.importSink));
check('forged NaN sink invents nothing', forged.lastMonthStats.leisureSink === 0);
check('forged negative treasury-before invents nothing',
  (forged.salarySystem.monthTreasuryBeforeSilver ?? 0) === 0,
  String(forged.salarySystem.monthTreasuryBeforeSilver));

let sim: GameState = restored;
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
check('one-minute simulation clean', Number.isFinite(sim.gold) && sim.citizens.length > 0);
console.log(`population ${sim.citizens.length} satisfaction ${sim.satisfaction}`);
console.log(`${pass}/${pass + fail} passed`);
if (fail) process.exit(1);
