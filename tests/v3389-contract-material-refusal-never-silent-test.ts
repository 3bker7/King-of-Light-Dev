// V3.389 — supply/share/material-request/shipment refusals never silent.
// Proven by execution before the fix: repeated refusals (missing supply
// offer/contract, missing share offer/seller, invalid material request,
// cancelling a missing material request) were deduped away — toast count
// unchanged on the second identical attempt, so the player read silence.
// Fix: refusal toasts carry kind 'action-refusal', never deduped.
// Refusals change/charge nothing. No economy change.
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0;
let fail = 0;
const check = (name: string, cond: boolean, extra = '') => {
  if (cond) { pass++; console.log('ok -', name); }
  else { fail++; console.log('FAIL -', name, extra); }
};

check('version stamp V3.389', /^V3\.\d+$/.test(GAME_VERSION), GAME_VERSION);

const T = Date.UTC(2026, 11, 16, 12);
const fresh: any = createFreshGameState(T, 11, createSeededRng(11));
const act = (st: any, a: any) => gameReducer(st, a) as any;
// Second identical attempt must add a fresh action-refusal toast
// (toast list is capped at 3, so compare last toast identity/kind
// and that a refusal is present after each attempt).
const repeatAnswers = (st: any, a: any) => {
  const r1 = act(st, a);
  const t1 = [...r1.toasts].reverse().find((t: any) => t.kind === 'action-refusal');
  const r2 = act(r1, a);
  const t2 = [...r2.toasts].reverse().find((t: any) => t.kind === 'action-refusal');
  return t1?.kind === 'action-refusal'
    && t2?.kind === 'action-refusal'
    && t2.id !== t1.id
    && r2.gold === st.gold;
};

check('supply offer missing repeat answers',
  repeatAnswers(fresh, { type: 'ACCEPT_SUPPLY_OFFER', offerId: 99999 }));
check('supply deliver missing repeat answers',
  repeatAnswers(fresh, { type: 'DELIVER_SUPPLY_CONTRACT', contractId: 99999 }));
check('supply settle missing repeat answers',
  repeatAnswers(fresh, { type: 'SETTLE_SUPPLY_CONTRACT', contractId: 99999 }));
check('share create missing seller repeat answers',
  repeatAnswers(fresh, { type: 'CREATE_SHARE_OFFER', sellerId: 99999, cubeId: 99999, num: 1, den: 2, priceSilver: 10 }));
check('share accept missing repeat answers',
  repeatAnswers(fresh, { type: 'ACCEPT_SHARE_OFFER', offerId: 99999, buyerId: 99999 }));
check('share cancel missing repeat answers',
  repeatAnswers(fresh, { type: 'CANCEL_SHARE_OFFER', offerId: 99999, byCitizenId: 99999 }));
check('material publish invalid repeat answers',
  repeatAnswers(fresh, { type: 'PUBLISH_MATERIAL_REQUEST', channel: 'bourse', resource: 'wheat', quantity: 0, alliedCount: 0 }));
check('material cancel missing repeat answers',
  repeatAnswers(fresh, { type: 'CANCEL_MATERIAL_REQUEST', requestId: 99999 }));
check('shipment cancel missing repeat answers',
  repeatAnswers(fresh, { type: 'CANCEL_SHIPMENT', jobId: 99999 }));

// One-minute simulation clean after refusals.
let sim = act(fresh, { type: 'CANCEL_MATERIAL_REQUEST', requestId: 99999 });
for (let i = 0; i < 60; i++) sim = act(sim, { type: 'TICK' });
check('one-minute simulation clean',
  Number.isFinite(sim.gold) && sim.citizens.length > 0 && sim.toasts.length > 0);

console.log(`\n${pass}/${pass + fail} passed`);
if (fail > 0) process.exit(1);
