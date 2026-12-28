// V3.393 — goal claim press never silent.
// Proven by execution before the fix: pressing «استلم الجائزة» on a
// not-ready or already-claimed open goal produced zero toasts (the
// status was computed in claimOpenGoalReward and dropped), and a
// funding-deferred press answered with a success-tone toast that
// merged into itself on repeat, so the second press read as silence.
// Fix: every press answers by name with kind 'action-refusal'
// (never deduped); deferred is warning, not success. Nothing is
// granted, deducted, or lost on a refused press.
// No economy number changed. V3.409 owner law: the reward is a
// grant from the game, so an empty treasury no longer defers —
// that press pays and answers as success, and a repeat answers
// already-claimed by name instead of merging into silence.
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0;
let fail = 0;
const check = (name: string, cond: boolean, extra = '') => {
  if (cond) { pass++; console.log('ok -', name); }
  else { fail++; console.log('FAIL -', name, extra); }
};

check('version stamp V3.393', /^V3\.\d+$/.test(GAME_VERSION), GAME_VERSION);

const T = Date.UTC(2026, 11, 16, 12);
const fresh: any = createFreshGameState(T, 11, createSeededRng(11));
const act = (st: any, a: any) => gameReducer(st, a) as any;
const press = (st: any, claimId: string) =>
  act(st, { type: 'CLAIM_GOAL_REWARD', claimId, now: T });

// Not-ready press answers by name, grants nothing.
const st: any = { ...fresh, toasts: [] };
const a = press(st, 'collect-week:2026-W51');
check('not-ready press answers', a.toasts.length === 1 &&
  a.toasts[0].message.includes('لسه مكملش'),
  JSON.stringify(a.toasts.map((t: any) => t.message)));
check('not-ready press grants nothing',
  a.gold === st.gold && (a.openGoals.claimed ?? []).length === 0);
const a2 = press(a, 'collect-week:2026-W51');
check('not-ready repeat answers again, not merged', a2.toasts.length === 2);

// Already-claimed press answers by name.
const stB: any = { ...fresh, toasts: [],
  openGoals: { ...fresh.openGoals, claimed: ['invest-500'] } };
const b = press(stB, 'invest-500');
check('already-claimed press answers', b.toasts.length === 1 &&
  b.toasts[0].message.includes('المسجلة مستلمة في حفظك'),
  JSON.stringify(b.toasts.map((t: any) => t.message)));

// Empty-treasury press: grant pays, answers as success, no
// deferral warning; a repeat answers already-claimed by name.
const stC: any = { ...fresh, toasts: [], gold: 0, treasurySilver: 0,
  openGoals: { ...fresh.openGoals, ready: ['invest-500'] } };
const c = press(stC, 'invest-500');
check('empty-treasury press answers as paid grant, no deferral',
  c.toasts.some((t: any) => t.tone === 'success') &&
  !c.toasts.some((t: any) => t.message.includes('مش مكفية')) &&
  c.gold === 0 && c.kingsCoin.coinCents > stC.kingsCoin.coinCents,
  JSON.stringify(c.toasts.map((t: any) => [t.tone, t.message])));
check('empty-treasury goal claimed once, not left ready',
  !c.openGoals.ready.includes('invest-500') &&
  c.openGoals.claimed.includes('invest-500'));
const c2 = press(c, 'invest-500');
check('repeat after grant answers already-claimed, not merged',
  c2.toasts.length === c.toasts.length + 1 &&
  c2.toasts.some((t: any) => t.message.includes('المسجلة مستلمة في حفظك')) &&
  c2.kingsCoin.coinCents === c.kingsCoin.coinCents);

// Funded press still pays exactly once; second press refuses by name.
const stD: any = { ...fresh, toasts: [],
  openGoals: { ...fresh.openGoals, ready: ['invest-500'] } };
const d = press(stD, 'invest-500');
check('funded press pays and claims',
  d.openGoals.claimed.includes('invest-500') &&
  d.kingsCoin.coinCents > stD.kingsCoin.coinCents,
  JSON.stringify(d.toasts.map((t: any) => t.message)));
const d2 = press(d, 'invest-500');
check('second press after payment refuses by name',
  d2.toasts.some((t: any) => t.message.includes('المسجلة مستلمة في حفظك')) &&
  d2.kingsCoin.coinCents === d.kingsCoin.coinCents);

// One-minute simulation clean after claim presses.
let sim = d2;
for (let i = 0; i < 60; i++) sim = act(sim, { type: 'TICK', now: T + i * 1000 });
check('one-minute simulation clean',
  Number.isFinite(sim.gold) && sim.citizens.length > 0);

console.log(`\n${pass}/${pass + fail} passed`);
if (fail > 0) process.exit(1);
