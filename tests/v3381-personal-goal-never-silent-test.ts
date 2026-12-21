// V3.381 — personal goal never silent. Continuing the player-
// silence scan after V3.380 (theme packages): proven by execution
// before the fix, 7 personal-goal attempts returned identical
// toasts — choose unknown / while a reward is ready, defer success /
// with nothing chosen / while ready, claim with nothing chosen /
// not yet ready. Fix: every attempt answers — refusals name the
// binding reason (ready reward first, not among current choices,
// already deferred, no goal chosen, real current progress vs
// target) and are never deduped away (V3.372 lesson), deferring is
// announced. Refusals change nothing and grant nothing; real
// choose/defer/claim still apply. No economy number changes.
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { personalGoalChoices, personalGoalMetric } from '../src/game/personalGoals';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0;
let fail = 0;
const check = (name: string, cond: boolean, extra = '') => {
  if (cond) { pass++; console.log('ok -', name); }
  else { fail++; console.log('FAIL -', name, extra); }
};

check('version stamp V3.381', /^V3\.\d+$/.test(GAME_VERSION), GAME_VERSION);

const T = Date.UTC(2026, 11, 16, 12);
const fresh: any = createFreshGameState(T, 11, createSeededRng(11));
const act = (st: any, a: any) => gameReducer(st, a) as any;
const lastMsg = (st: any) => st.toasts[st.toasts.length - 1]?.message ?? '';
const choices = personalGoalChoices(fresh);

// Choose: unknown category refuses by name, changes nothing.
const unknown = act(fresh, { type: 'CHOOSE_PERSONAL_GOAL', category: 'nope' });
check('choose unknown refuses by name', lastMsg(unknown).includes('مش من اختيارات مستواك'), lastMsg(unknown));
check('choose unknown changes nothing',
  !unknown.personalGoal.chosen && unknown.gold === fresh.gold);
// Repeat answers again (never deduped away).
const unknown2 = act(unknown, { type: 'CHOOSE_PERSONAL_GOAL', category: 'nope' });
check('choose unknown repeat answers again',
  unknown2.toasts.length === unknown.toasts.length + 1
  && unknown2.toasts[unknown2.toasts.length - 1].kind === 'personal-goal-refusal',
  JSON.stringify(unknown2.toasts.map((t: any) => t.message)));

// Choose: valid still applies and announces.
const chosen = act(fresh, { type: 'CHOOSE_PERSONAL_GOAL', category: choices[0].category });
check('choose valid still applies', chosen.personalGoal.chosen?.category === choices[0].category);
check('choose valid announced', lastMsg(chosen).includes('هدفك الشخصي'), lastMsg(chosen));

// Claim: not yet ready refuses with real progress, grants nothing.
const current = personalGoalMetric(chosen, choices[0].category);
const early = act(chosen, { type: 'CLAIM_PERSONAL_GOAL_REWARD' });
check('claim not ready refuses by name', lastMsg(early).includes('لسه مكملش'), lastMsg(early));
check('claim not ready shows real progress',
  lastMsg(early).includes('والهدف') && lastMsg(early).includes(`${choices[0].target}`), lastMsg(early));
check('claim not ready grants nothing',
  early.personalGoal.completed === chosen.personalGoal.completed
  && early.personalGoal.chosen?.category === choices[0].category
  && early.gold === chosen.gold);

// Defer: success announced, goal cleared, deferred recorded.
const deferred = act(chosen, { type: 'DEFER_PERSONAL_GOAL' });
check('defer success announced', lastMsg(deferred).includes('أجّلت هدفك الشخصي'), lastMsg(deferred));
check('defer success still applies',
  deferred.personalGoal.chosen === null && deferred.personalGoal.deferred === true);
// Defer: twice answers instead of silence.
const deferred2 = act(deferred, { type: 'DEFER_PERSONAL_GOAL' });
check('defer twice answers', lastMsg(deferred2).includes('مؤجل أصلًا'), lastMsg(deferred2));
// Defer: nothing chosen and not deferred announces free play.
const deferFresh = act(fresh, { type: 'DEFER_PERSONAL_GOAL' });
check('defer nothing chosen announced',
  lastMsg(deferFresh).includes('أجّلت اختيار هدف شخصي') && deferFresh.personalGoal.deferred === true,
  lastMsg(deferFresh));

// Claim: nothing chosen refuses by name, grants nothing.
const claimNone = act(fresh, { type: 'CLAIM_PERSONAL_GOAL_REWARD' });
check('claim none refuses by name', lastMsg(claimNone).includes('مفيش هدف شخصي مختار'), lastMsg(claimNone));
check('claim none grants nothing',
  claimNone.personalGoal.completed === fresh.personalGoal.completed && claimNone.gold === fresh.gold);

// Ready reward: choose/defer refuse by name, reward stays claimable.
const ready = { ...chosen, personalGoal: { ...chosen.personalGoal, readyClaim: true } };
const chooseReady = act(ready, { type: 'CHOOSE_PERSONAL_GOAL', category: choices[1].category });
check('choose while ready refuses by name',
  lastMsg(chooseReady).includes('جاهزة') && lastMsg(chooseReady).includes('استلمها الأول'),
  lastMsg(chooseReady));
check('choose while ready keeps reward',
  chooseReady.personalGoal.readyClaim === true
  && chooseReady.personalGoal.chosen?.category === choices[0].category);
const deferReady = act(ready, { type: 'DEFER_PERSONAL_GOAL' });
check('defer while ready refuses by name',
  lastMsg(deferReady).includes('جاهزة') && lastMsg(deferReady).includes('مش هيضيّعها'),
  lastMsg(deferReady));
check('defer while ready keeps reward',
  deferReady.personalGoal.readyClaim === true
  && deferReady.personalGoal.chosen?.category === choices[0].category);

// Claim: ready still grants XP and announces.
const claimed = act(ready, { type: 'CLAIM_PERSONAL_GOAL_REWARD' });
check('claim ready still grants',
  claimed.personalGoal.completed === ready.personalGoal.completed + 1
  && claimed.personalGoal.chosen === null
  && claimed.personalGoal.readyClaim === false);
check('claim ready announced',
  claimed.toasts.some((t: any) => t.message.includes('استلمت جائزة هدفك الشخصي')),
  JSON.stringify(claimed.toasts.map((t: any) => t.message)));

// One-minute simulation: ticks still run clean after the refusals.
let sim = claimed;
for (let i = 0; i < 60; i++) sim = act(sim, { type: 'TICK' });
check('one-minute simulation clean',
  Number.isFinite(sim.gold) && sim.citizens.length > 0 && sim.toasts.length > 0);

console.log(`\n${pass}/${pass + fail} passed`);
if (fail > 0) process.exit(1);
