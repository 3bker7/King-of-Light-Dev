// V3.317 (ChatGPT review on V3.315): claim retry after rejection.
// Pressing «استلم الجائزة» disables the button at once; when the
// treasury cannot cover the reward the engine keeps the goal ready
// and says «اضغط تاني لما الخزينة تكفي» — so the button must become
// pressable again after that message, not stay disabled until the
// panel remounts. A paid claim must never be re-armed or paid twice.
import { readFileSync } from 'node:fs';
import {
  pressClaimId, releaseRejectedClaims, releaseStaleClaim,
} from '../src/game/claimRetry';
import { openGoalPeriodKeys } from '../src/game/openGoals';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (c: boolean, n: string) => { c ? pass++ : (fail++, console.log('FAIL', n)); };
ok(GAME_VERSION === 'V3.398', `version stamped V3.317 (${GAME_VERSION})`);

const T = Date.UTC(2026, 11, 15, 12);
const playId = `play60:${openGoalPeriodKeys(T).dayKey}`;
let s = createFreshGameState(T, 11, createSeededRng(11));
s = {
  ...s, gold: 5, treasurySilver: 0,
  openGoals: { ...s.openGoals!, ready: [playId], claimed: [] },
};

// 1) One press accepted; a repeat while pressed never dispatches.
const first = pressClaimId([], playId);
ok(first.accepted && first.pressed.includes(playId), 'first press accepted and marked');
const repeat = pressClaimId(first.pressed, playId);
ok(!repeat.accepted && repeat.pressed.length === 1, 'repeat press while executing rejected');

// 2) Uncovered treasury: engine rejects, deducts nothing, goal
//    stays ready with the retry message — and the pressed mark is
//    released, so the button is pressable again.
const rejected = gameReducer(s, { type: 'CLAIM_GOAL_REWARD', claimId: playId, now: T });
ok(rejected.gold === 5 && rejected.openGoals!.ready.includes(playId)
  && !rejected.openGoals!.claimed.includes(playId),
  'rejection deducts nothing and goal stays ready');
ok(rejected.toasts.some((t) => t.message.includes('اضغط تاني لما الخزينة تكفي')),
  'retry message shown');
const afterRejection = releaseRejectedClaims(first.pressed, rejected.openGoals!.ready);
ok(!afterRejection.includes(playId), 'button re-enabled after rejection');
ok(pressClaimId(afterRejection, playId).accepted, 'retry press accepted after rejection');
// Timer fallback agrees, and covers a press with no state change.
ok(!releaseStaleClaim(first.pressed, rejected.openGoals!.ready, playId).includes(playId),
  'stale-press fallback releases a still-ready claim');

// 3) Retry once the treasury covers it: pays exactly once.
const funded = { ...rejected, gold: 100, treasurySilver: 0 };
const coins0 = funded.kingsCoin.coinCents;
const paid = gameReducer(funded, { type: 'CLAIM_GOAL_REWARD', claimId: playId, now: T });
ok(paid.kingsCoin.coinCents === coins0 + 100 && paid.gold === 90,
  'retry pays +1 coin funded by exactly 10 gold');
ok(paid.openGoals!.claimed.includes(playId) && !paid.openGoals!.ready.includes(playId),
  'paid claim claimed once, no longer ready');
// Neither release path re-arms a paid claim.
ok(releaseRejectedClaims([playId], paid.openGoals!.ready).includes(playId),
  'outcome release keeps paid claim marked');
ok(releaseStaleClaim([playId], paid.openGoals!.ready, playId).includes(playId),
  'timer fallback never re-arms a paid claim');
// Even a forced second dispatch pays and deducts nothing.
const again = gameReducer(paid, { type: 'CLAIM_GOAL_REWARD', claimId: playId, now: T });
ok(again.gold === paid.gold && again.kingsCoin.coinCents === paid.kingsCoin.coinCents
  && again.ledger.length === paid.ledger.length,
  'second press after success moves nothing');

// 4) UI wiring: synchronous guard, outcome release watching the
//    rejection toast, timer fallback, disabled while pressed.
const ui = readFileSync('src/components/Objectives.tsx', 'utf8');
ok(ui.includes('pressClaimId(pressedRef.current, claimId)')
  && ui.includes('if (!attempt.accepted) return;'),
  'handler guard rejects repeat tap before re-render');
ok(ui.includes('releaseRejectedClaims(') && ui.includes('[state.openGoals, state.toasts]'),
  'release watches goals and rejection toast');
ok(ui.includes('releaseStaleClaim(') && ui.includes('window.setTimeout'),
  'timer fallback releases a press with no state change');
ok(ui.includes('disabled={pressed}') && ui.includes('جاري الاستلام…'),
  'button disabled with honest label while pressed');

console.log(`v3317 claim retry after rejection: ${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
