// V3.170 — Ahmed: tighten open goals against cheating/forgery/fraud.
// Holes closed: external event injection of internal facts, failed
// actions counting, clock moved backward, action-kind spam, forged
// login days outside the stored month.
import assert from 'node:assert/strict';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createOpenGoalsState, recordOpenGoalEvent, sanitizeOpenGoalsOnHydrate } from '../src/game/openGoals';
import { createSeededRng } from '../src/game/rng';
let n = 0; const ok = (c: boolean, m: string) => { assert.ok(c, m); n++; };
const T = Date.UTC(2026, 11, 13, 12);

// 1. Injected internal facts via RECORD_OPEN_GOAL_EVENT earn nothing.
let s = createFreshGameState(T, 11, createSeededRng(11));
s = gameReducer(s, { type: 'TICK', now: T });
const claimed0 = (s.openGoals?.claimed ?? []).length;
const coins0 = s.kingsCoin.coinCents; const dia0 = s.adminDiamondCredit ?? 0;
s = gameReducer(s, { type: 'RECORD_OPEN_GOAL_EVENT', now: T, event: {
  collected: 50000, playedMsToday: 99999999, buildingsBuilt: 9, investGold: 100000,
  worldSell: true, worldBuy: true, employed: 999, actionKind: 'PLACE_THEME',
  localTrade: true, contractAction: true,
} });
ok((s.openGoals?.claimed ?? []).length === claimed0, 'injected internal facts claim nothing');
ok(s.kingsCoin.coinCents === coins0 && (s.adminDiamondCredit ?? 0) === dia0, 'injection mints no coins/diamonds');
ok((s.openGoals?.collectedMonth ?? 0) < 10000, 'injected collect not counted');
ok((s.openGoals?.investedGoldTotal ?? 0) === 0, 'injected invest not counted');

// 2. Receipt-backed world facts still count; replay does not.
s = gameReducer(s, { type: 'RECORD_OPEN_GOAL_EVENT', now: T, event: { tradePlayerId: 'p1', receiptId: 'rc-1' } });
ok((s.openGoals?.tradePlayersDay ?? []).includes('p1'), 'receipt trade counts');
s = gameReducer(s, { type: 'RECORD_OPEN_GOAL_EVENT', now: T, event: { tradePlayerId: 'p2', receiptId: 'rc-1' } });
ok(!(s.openGoals?.tradePlayersDay ?? []).includes('p2'), 'replayed receipt rejected');
s = gameReducer(s, { type: 'RECORD_OPEN_GOAL_EVENT', now: T, event: { helpNeighbor: true } });
ok((s.openGoals?.dailyContracts ?? 0) === 0, 'help without receipt rejected');

// 3. Clock moved backward claims nothing (no farming past days).
let r = recordOpenGoalEvent(createOpenGoalsState(), { employed: 0 }, T);
const back = recordOpenGoalEvent(r.goals, { collected: 500, employed: 0 }, T - 86400000);
ok(back.reward.coins === 0 && back.reward.silverPerCitizen === 0, 'backward clock earns nothing');
ok(back.goals.dayKey === r.goals.dayKey, 'backward clock does not roll day back');

// 4. Action spam: same kind counts at most 5; cosmetic kinds never.
let g = createOpenGoalsState();
for (let i = 0; i < 30; i++) { r = recordOpenGoalEvent(g, { actionKind: 'SET_BORDER_OPEN', employed: 0 }, T); g = r.goals; }
ok(g.dailyActions === 5, `kind spam capped at 5 (got ${g.dailyActions})`);
r = recordOpenGoalEvent(g, { actionKind: 'DISMISS_TOAST', employed: 0 }, T);
ok(r.goals.dailyActions === 5, 'cosmetic action never counts');

// 5. Forged login days outside stored month are dropped on hydrate.
const forged = sanitizeOpenGoalsOnHydrate({ monthKey: '2026-12', dayKey: '2026-12-13',
  loginDaysMonth: Array.from({ length: 22 }, (_, i) => `2026-11-${String(i + 1).padStart(2, '0')}`) });
ok(forged.loginDaysMonth.length === 0, 'login days outside month dropped');
const badKeys = sanitizeOpenGoalsOnHydrate({ dayKey: 'not-a-date', monthKey: 'x', weekKey: 'y' });
ok(badKeys.dayKey === '' && badKeys.monthKey === '' && badKeys.weekKey === '', 'malformed period keys dropped');

console.log(`v3170-goal-anticheat ${n}/${n}`);
