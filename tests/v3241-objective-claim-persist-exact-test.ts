// V3.242: level-objective claim fixes found by code inspection.
// (1) A ready-but-unpressed objective reward must survive save/load
//     (rewardReady persisted through hydrate), while an OLD save with
//     no rewardReady field counts as already paid and never re-claims.
// (2) The palace grant is all-or-nothing exact: a short palace pays
//     no partial amount and the reward stays claimable with the
//     reason shown; only a full payment closes it, once.
import { readFileSync } from 'node:fs';
import {
  createFreshGameState, gameReducer, hydrateGameState,
} from '../src/game/gameState';
import { serializeGameState } from '../src/game/save';
import { stampSaveIntegrity } from '../src/game/saveIntegrity';
import {
  claimOpenGoalReward, createOpenGoalsState, openGoalPeriodKeys,
} from '../src/game/openGoals';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (c: boolean, n: string) => { c ? pass++ : (fail++, console.log('FAIL', n)); };
ok(/^V3\.\d+$/.test(GAME_VERSION), `version stamped V3.292 (${GAME_VERSION})`);

const T = Date.UTC(2026, 11, 15, 12);
const base = createFreshGameState(T, 11, createSeededRng(11));
const readyState = {
  ...base,
  objectives: base.objectives.map((o) =>
    o.id === 'build_sea' ? { ...o, completed: true, rewardReady: true } : o),
};
const reward = readyState.objectives.find((o) => o.id === 'build_sea')!.rewardGold;
ok(reward > 0, 'fixture objective carries a gold reward');

// 1) rewardReady survives serialize -> hydrate; button state intact.
const restored = hydrateGameState(serializeGameState(readyState, T));
const restoredObj = restored.objectives.find((o) => o.id === 'build_sea')!;
ok(restoredObj.completed === true, 'completed survives reload');
ok(restoredObj.rewardReady === true, 'rewardReady survives reload (button shows)');

// 2) Old save without rewardReady: counted paid, never claims again.
const oldSave = serializeGameState(readyState, T);
oldSave.objectives = oldSave.objectives.map((o) => {
  const { rewardReady: _dropped, ...rest } = o as typeof o & { rewardReady?: boolean };
  return rest;
});
stampSaveIntegrity(oldSave); // a real old save's stamp matches its contents
const oldRestored = hydrateGameState(oldSave);
const oldObj = oldRestored.objectives.find((o) => o.id === 'build_sea')!;
ok(oldObj.completed === true && !oldObj.rewardReady,
  'old save without rewardReady is not ready again');
const oldGold = oldRestored.gold;
const oldPressed = gameReducer(oldRestored,
  { type: 'CLAIM_OBJECTIVE_REWARD', objectiveId: 'build_sea' });
ok(oldPressed.gold === oldGold, 'old save press pays nothing');

// 3) Partial palace balance: no partial payment, stays claimable,
//    reason shown to the player.
const shortPalace = {
  ...readyState,
  palaceOfPeople: { ...readyState.palaceOfPeople, gold: reward - 1 },
};
const goldBefore = shortPalace.gold;
const shortPressed = gameReducer(shortPalace,
  { type: 'CLAIM_OBJECTIVE_REWARD', objectiveId: 'build_sea' });
ok(shortPressed.gold === goldBefore, 'short palace pays no partial gold');
ok(shortPressed.palaceOfPeople.gold === reward - 1,
  'short palace balance untouched');
ok(shortPressed.objectives.find((o) => o.id === 'build_sea')!.rewardReady === true,
  'short palace keeps reward claimable');
ok(shortPressed.toasts.some((t) => t.message.includes('مش مكفي')
  && t.message.includes('لسه قابلة للاستلام')),
  'short palace reason shown');

// 4) Full palace: exact payment once; second press = nothing.
const fullPalace = {
  ...readyState,
  palaceOfPeople: { ...readyState.palaceOfPeople, gold: reward + 50 },
};
const paid = gameReducer(fullPalace,
  { type: 'CLAIM_OBJECTIVE_REWARD', objectiveId: 'build_sea' });
ok(paid.gold === fullPalace.gold + reward, 'full palace pays exact reward');
ok(paid.palaceOfPeople.gold === 50, 'palace debited exactly the reward');
ok(paid.objectives.find((o) => o.id === 'build_sea')!.rewardReady === false,
  'full payment closes the ready state');
const paidAgain = gameReducer(paid,
  { type: 'CLAIM_OBJECTIVE_REWARD', objectiveId: 'build_sea' });
ok(paidAgain.gold === paid.gold && paidAgain.palaceOfPeople.gold === 50,
  'second press after full payment pays nothing');

// 5) Month expiry: unpressed monthly goal expires with its month.
const keys = openGoalPeriodKeys(T);
const monthId = `collect-month35:${keys.monthKey}`;
const staleMonth = { ...createOpenGoalsState(), ready: [monthId] };
const nextMonth = Date.UTC(2027, 0, 15, 12);
const expiredMonth = claimOpenGoalReward(staleMonth, monthId, nextMonth);
ok(expiredMonth.status === 'expired' && expiredMonth.reward.coins === 0
  && expiredMonth.reward.goldPerCitizen === 0,
  'unpressed monthly expires with its month');

// 6) UI button still wired to rewardReady.
const ui = readFileSync('src/components/Objectives.tsx', 'utf8');
ok(ui.includes('obj.rewardReady') && ui.includes('استلم الجائزة')
  && ui.includes('onClaimObjective?.(obj.id)'),
  'claim button shows on rewardReady');
ok(ui.includes('state.palaceOfPeople.gold < obj.rewardGold')
  && ui.includes('قصر الشعب مش مكفي الجائزة دلوقتي — الجائزة لسه قابلة للاستلام'),
  'short-palace reason visible on the card, same condition');

console.log(`v3241 objective claim persist/exact: ${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
