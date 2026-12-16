// V3.317 (ChatGPT review on V3.315): claim retry after rejection.
// Pressing «استلم الجائزة» disables the button at once; a refusal
// that leaves the goal ready must re-arm it, not stay disabled
// until the panel remounts. A paid claim must never be re-armed
// or paid twice. V3.409 owner law: the reward is a grant from
// the game — a low treasury no longer rejects or defers at all,
// so the press below pays once and stays locked.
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
ok(/^V3\.\d+$/.test(GAME_VERSION), `version stamped V3.317 (${GAME_VERSION})`);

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

// 2) Low treasury no longer rejects: the grant pays once, the
//    treasury is untouched, no retry message — and the paid
//    claim's pressed mark is never released.
const rejected = gameReducer(s, { type: 'CLAIM_GOAL_REWARD', claimId: playId, now: T });
ok(rejected.gold === 5 && rejected.openGoals!.claimed.includes(playId)
  && !rejected.openGoals!.ready.includes(playId),
  'low treasury never defers: grant pays, deducts nothing');
ok(!rejected.toasts.some((t) => t.message.includes('اضغط تاني لما الخزينة تكفي'))
  && !rejected.toasts.some((t) => t.message.includes('اتخصم من الخزينة')),
  'no retry-after-funding or deduction message shown');
const afterRejection = releaseRejectedClaims(first.pressed, rejected.openGoals!.ready);
ok(afterRejection.includes(playId), 'paid claim button never re-enabled');
ok(!pressClaimId(afterRejection, playId).accepted, 'retry press rejected after payment');
// The release paths themselves still work for a refusal that
// leaves a claim ready (unit level, synthetic ready list).
ok(!releaseRejectedClaims(first.pressed, [playId]).includes(playId),
  'still-ready refusal re-enables the button');
ok(!releaseStaleClaim(first.pressed, [playId], playId).includes(playId),
  'stale-press fallback releases a still-ready claim');

// 3) A second dispatch, even with a full treasury, pays nothing:
//    the grant already landed exactly once on the first press.
const funded = { ...rejected, gold: 100, treasurySilver: 0 };
const coins0 = funded.kingsCoin.coinCents;
const paid = gameReducer(funded, { type: 'CLAIM_GOAL_REWARD', claimId: playId, now: T });
ok(rejected.kingsCoin.coinCents === s.kingsCoin.coinCents + 100
  && paid.kingsCoin.coinCents === coins0 && paid.gold === 100,
  'first press paid +1 coin grant; retry pays and deducts nothing');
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
