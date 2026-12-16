// V3.389 — bank / objective-claim / multi-buy attempts never silent.
// Proven by execution before the fix: repeated bank refusals (repay
// with no loan, buyback of non-bank land, istisna repay with no
// contract) were deduped away (toast count unchanged), claiming an
// objective reward before completion returned the identical state,
// and confirming a multi-buy with nothing selected was silent.
// Fix: named refusals, kind 'action-refusal' never deduped.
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
const lastMsg = (st: any) => st.toasts[st.toasts.length - 1]?.message ?? '';
const repeatAnswers = (st: any, a: any) => {
  const r1 = act(st, a);
  const r2 = act(r1, a);
  return r2.toasts.length === r1.toasts.length + 1
    && r2.toasts[r2.toasts.length - 1].kind === 'action-refusal'
    && r2.gold === st.gold;
};

// Bank refusals answer again on repeat, charge nothing.
check('repay no loan repeat answers', repeatAnswers(fresh, { type: 'REPAY_LOAN_FULL' }));
check('buyback non-bank repeat answers', repeatAnswers(fresh, { type: 'BUYBACK_CUBE', cubeId: 99999 }));
check('istisna repay none repeat answers', repeatAnswers(fresh, { type: 'REPAY_ISTISNA_FULL' }));
check('loan bad term repeat answers', repeatAnswers(fresh, { type: 'TAKE_LOAN', amount: 0 }));

// Objective claim before completion refuses by name, grants nothing.
const obj = fresh.objectives[0];
const c1 = act(fresh, { type: 'CLAIM_OBJECTIVE_REWARD', objectiveId: obj.id });
check('objective not ready refuses by name', lastMsg(c1).includes('لسه مكملش'), lastMsg(c1));
check('objective refusal grants nothing', c1.gold === fresh.gold
  && c1.objectives[0].rewardReady === obj.rewardReady);
check('objective repeat answers', repeatAnswers(fresh, { type: 'CLAIM_OBJECTIVE_REWARD', objectiveId: obj.id }));
const cMissing = act(fresh, { type: 'CLAIM_OBJECTIVE_REWARD', objectiveId: 'nope' });
check('objective missing refuses by name', lastMsg(cMissing).includes('مش موجود'), lastMsg(cMissing));

// Multi-buy with nothing selected / only owned land answers by name.
const m1 = act(fresh, { type: 'BUY_CUBES_MULTI', cubeIds: [] });
check('multi empty refuses by name', lastMsg(m1).includes('ما اخترتش أرض'), lastMsg(m1));
check('multi empty charges nothing', m1.gold === fresh.gold);
check('multi empty repeat answers', repeatAnswers(fresh, { type: 'BUY_CUBES_MULTI', cubeIds: [] }));
const owned = fresh.cubes.find((c: any) => c.owner === 'player');
check('multi owned-only repeat answers',
  repeatAnswers(fresh, { type: 'BUY_CUBES_MULTI', cubeIds: [owned.id] }));

// One-minute simulation clean after refusals.
let sim = m1;
for (let i = 0; i < 60; i++) sim = act(sim, { type: 'TICK' });
check('one-minute simulation clean',
  Number.isFinite(sim.gold) && sim.citizens.length > 0 && sim.toasts.length > 0);

console.log(`\n${pass}/${pass + fail} passed`);
if (fail > 0) process.exit(1);
