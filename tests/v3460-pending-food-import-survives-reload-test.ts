// V3.460 — a pending citizen food import must survive reload.
// The monthly processor records lastImportedFoodUnits (the food
// citizens still need bought online) beside lastMonthStats.importSink
// (the silver they already paid toward it), and App's month sync is
// the only buyer. But the units were never serialized and hydrate
// hardcoded 0, and the month-sync guard (totalMonths already synced
// on entry) never re-ran for a restored month — so leaving after
// the month boundary silently cancelled the import citizens paid
// for. Law: pending units persist only while positive, revive only
// with a real import sink behind them, and App attempts a restored
// pending import once per account+month (same idempotency key).
import { readFileSync } from 'node:fs';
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
const pending: GameState = {
  ...fresh,
  lastImportedFoodUnits: 37,
  lastMonthStats: { ...fresh.lastMonthStats, importSink: 12 },
};
const restored = hydrateGameState(serializeGameState(pending, T));
check('pending food import survives reload', restored.lastImportedFoodUnits === 37,
  String(restored.lastImportedFoodUnits));
check('import sink still beside it', restored.lastMonthStats.importSink === 12);

// Settled import stays settled: zero writes no field and loads zero.
const settled: GameState = { ...pending, lastImportedFoodUnits: 0 };
const settledSave = serializeGameState(settled, T) as unknown as Record<string, unknown>;
check('settled import absent from save', !('lastImportedFoodUnits' in settledSave));
check('settled import loads zero',
  hydrateGameState(serializeGameState(settled, T)).lastImportedFoodUnits === 0);

// Forged units with no paid sink behind them are dropped, and a
// forged huge count is bounded (unstamped legacy path).
const { integrity: _stamp, ...unstamped } = serializeGameState(pending, T);
const forgedNoSink = hydrateGameState({
  ...unstamped,
  lastMonthStats: { ...pending.lastMonthStats, importSink: 0 },
} as never);
check('forged units without sink dropped', forgedNoSink.lastImportedFoodUnits === 0,
  String(forgedNoSink.lastImportedFoodUnits));
const forgedHuge = hydrateGameState({ ...unstamped, lastImportedFoodUnits: 1e12 } as never);
check('forged huge units bounded',
  (forgedHuge.lastImportedFoodUnits ?? 0) <= 1_000_000,
  String(forgedHuge.lastImportedFoodUnits));

// App must attempt a restored pending import (month already synced
// on entry), once per account+month, with the same idempotency op.
const app = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
check('app attempts restored pending import once per month',
  app.includes('pendingFoodImportAttemptRef') &&
  app.includes('citizenImport:${snapshot.totalMonths}'));

let sim: GameState = restored;
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
check('one-minute simulation clean', Number.isFinite(sim.gold) && sim.citizens.length > 0);
console.log(`simulation population ${sim.population}, satisfaction ${sim.satisfaction}`);
console.log(`\n${pass}/${pass + fail} checks passed`);
if (fail > 0) process.exit(1);
