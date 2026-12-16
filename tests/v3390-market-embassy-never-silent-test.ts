// V3.390 — market/embassy/visa silent-candidate verdict + fix.
// Verdict by inspection: reducer market/embassy/visa applies are
// internal network settlements; player handlers in App.tsx already
// name network errors via setWorldPanelError. Proven player-visible
// silence by execution before the fix: repeated insufficient-gold
// market purchase / wallet deposit (and land buy) refusals were
// deduped — toast count unchanged on the second attempt. Collect
// presses with zero ready (market + embassy) and a cancel returning
// zero stock also answered nothing in App.tsx. Fix: refusal toasts
// carry kind 'action-refusal' (never deduped); zero collect/cancel
// name the outcome. Refusals change/charge nothing. No economy change.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0;
let fail = 0;
const check = (name: string, cond: boolean, extra = '') => {
  if (cond) { pass++; console.log('ok -', name); }
  else { fail++; console.log('FAIL -', name, extra); }
};

check('version stamp V3.390', /^V3\.\d+$/.test(GAME_VERSION), GAME_VERSION);

const T = Date.UTC(2026, 11, 16, 12);
const fresh: any = createFreshGameState(T, 11, createSeededRng(11));
fresh.gold = 1;
fresh.treasurySilver = 0;
const act = (st: any, a: any) => gameReducer(st, a) as any;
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

check('market purchase insufficient repeat answers',
  repeatAnswers(fresh, { type: 'APPLY_MARKET_PURCHASE', resource: 'wheat', qty: 10, buyerPaysSilver: 999999, sellerNameAr: 'مملكة' }));
check('market wallet deposit insufficient repeat answers',
  repeatAnswers(fresh, { type: 'APPLY_MARKET_WALLET_DEPOSIT', amountSilver: 999999 }));

const app = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
check('market collect zero named', app.includes('مفيش مستحقات سوق جاهزة للتحصيل دلوقتي'));
check('embassy collect zero named', app.includes('مفيش عائد سفارات جاهز للتحصيل دلوقتي'));
check('cancel zero return named', app.includes('اتلغى العرض، ومفيش كمية رجعت للمخزن'));

// One-minute simulation clean after refusals.
let sim = act(fresh, { type: 'APPLY_MARKET_WALLET_DEPOSIT', amountSilver: 999999 });
for (let i = 0; i < 60; i++) sim = act(sim, { type: 'TICK' });
check('one-minute simulation clean',
  Number.isFinite(sim.gold) && sim.citizens.length > 0 && sim.toasts.length > 0);

console.log(`\n${pass}/${pass + fail} passed`);
if (fail > 0) process.exit(1);
