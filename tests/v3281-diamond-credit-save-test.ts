// V3.281 — recorded diamond credit must survive save/reload.
//
// Defect (ChatGPT review): claiming a diamond reward (or a recorded
// grant) raised state.adminDiamondCredit, but serializeGameState
// never wrote it into PersistedSaveData and hydrateGameState never
// read it back — so earned diamonds silently vanished on reload
// even though the goal stayed claimed and could not pay again.
//
// Fix pinned here: the balance is serialized (only once positive,
// so a diamond-free save stays byte-identical), restored on
// hydrate, and cleaned at the trust boundary — a forged negative,
// fractional, string, or absurd value never becomes credit. Old
// saves without the field hydrate to zero, inventing nothing.
// Diamonds stay a recorded grant balance: no wallet, no spending.
import { createFreshGameState, gameReducer, hydrateGameState } from '../src/game/gameState';
import { openGoalPeriodKeys } from '../src/game/openGoals';
import { createSeededRng } from '../src/game/rng';
import { serializeGameState } from '../src/game/save';
import { stampSaveIntegrity } from '../src/game/saveIntegrity';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { GameState, PersistedSaveData } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (c: boolean, n: string, d = '') => {
  if (c) { pass++; console.log(`ok - ${n}`); }
  else { fail++; console.log(`FAIL - ${n} ${d}`); }
};
ok(/^V3\.\d+$/.test(GAME_VERSION), `version stamped V3.292 (${GAME_VERSION})`);

const T = Date.UTC(2026, 11, 15, 12);
const keys = openGoalPeriodKeys(T);
const roundTrip = (s: GameState): GameState =>
  hydrateGameState(JSON.parse(JSON.stringify(serializeGameState(s, T))) as PersistedSaveData);

// ---- Claim a real diamond reward, then save -> reload.
{
  const id = `collect-month50:${keys.monthKey}`;
  let s = createFreshGameState(T, 11, createSeededRng(11));
  s = gameReducer(s, { type: 'TICK', now: T });
  const before: GameState = {
    ...s,
    gold: 100000,
    treasurySilver: 0,
    adminDiamondCredit: 5,
    openGoals: { ...s.openGoals!, ready: [id], claimed: [] },
  };
  const claimed = gameReducer(before, { type: 'CLAIM_GOAL_REWARD', claimId: id, now: T });
  ok(claimed.openGoals!.claimed.includes(id), 'monthly diamond reward claimed on press');
  ok((claimed.adminDiamondCredit ?? 0) === 7,
    'claim records exactly +2 diamonds on prior 5', String(claimed.adminDiamondCredit));

  const saved = serializeGameState(claimed, T);
  ok(saved.adminDiamondCredit === 7,
    'serialized save carries the diamond balance', String(saved.adminDiamondCredit));
  const restored = roundTrip(claimed);
  ok((restored.adminDiamondCredit ?? 0) === 7,
    'diamond balance survives save/reload', String(restored.adminDiamondCredit));
  ok(restored.openGoals!.claimed.includes(id),
    'claimed goal stays claimed after reload (no double pay)');
}

// ---- Diamond-free kingdom: field absent, reload invents nothing.
{
  let s = createFreshGameState(T, 11, createSeededRng(11));
  s = gameReducer(s, { type: 'TICK', now: T });
  const saved = serializeGameState(s, T);
  ok(saved.adminDiamondCredit === undefined,
    'zero balance writes no field (old save shape kept)');
  ok((roundTrip(s).adminDiamondCredit ?? 0) === 0,
    'diamond-free reload stays at zero');
}

// ---- Old save without the field: hydrates to zero, no crash.
{
  let s = createFreshGameState(T, 11, createSeededRng(11));
  s = gameReducer(s, { type: 'TICK', now: T });
  const legacy = serializeGameState({ ...s, adminDiamondCredit: 9 }, T);
  delete legacy.adminDiamondCredit;
  stampSaveIntegrity(legacy);
  const restored = hydrateGameState(
    JSON.parse(JSON.stringify(legacy)) as PersistedSaveData);
  ok((restored.adminDiamondCredit ?? 0) === 0,
    'legacy save without the field hydrates to zero');
  ok(restored.citizens.length === s.citizens.length,
    'legacy save still hydrates the kingdom');
}

// ---- Forged values never become credit.
{
  let s = createFreshGameState(T, 11, createSeededRng(11));
  s = gameReducer(s, { type: 'TICK', now: T });
  const base = serializeGameState(s, T);
  const forged: Array<[unknown, number, string]> = [
    [-50, 0, 'negative'],
    [2.9, 0, 'fractional'],
    ['500', 0, 'string'],
    [Number.NaN, 0, 'NaN'],
    [Number.POSITIVE_INFINITY, 0, 'Infinity'],
    [1e12, 1_000_000, 'absurd capped'],
    [42, 42, 'honest integer kept'],
  ];
  for (const [value, expected, label] of forged) {
    const tampered = { ...base, adminDiamondCredit: value } as PersistedSaveData;
    stampSaveIntegrity(tampered);
    const restored = hydrateGameState(
      JSON.parse(JSON.stringify(tampered)) as PersistedSaveData);
    ok((restored.adminDiamondCredit ?? 0) === expected,
      `forged ${label} -> ${expected}`, String(restored.adminDiamondCredit));
  }
}

console.log(`v3281 diamond credit save: ${pass}/${pass + fail}`);
if (fail > 0) process.exit(1);
