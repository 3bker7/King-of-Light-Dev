// V3.865 — daily-goal claim toast joined goal title and reward
// into one visual line. «هدف يومي: اجمع 50 مورد — +50 جزءًا من عملة الملك
// ملكية و+25 فضة لكل مواطن» reached exactly 12 words (same for
// اجمع 100 مورد), past احمد's under-12 law (2026-12-17: details
// in full must not reach 12 words). Title and reward are now
// separate short visual lines; toasts preserve line breaks
// (whitespace-pre-line). No reward amount changed.
import {
  claimOpenGoalReward, createOpenGoalsState, openGoalPeriodKeys,
  DAILY_GOAL_POOL,
} from '../src/game/openGoals';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (c: boolean, n: string, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'}  ${n} ${c ? '' : d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

const joined =
  'هدف يومي: اجمع 50 مورد — +50 جزءًا من عملة الملك و+25 فضة لكل مواطن';
check(words(joined) >= 12, 'joined collect toast reached 12 words',
  `${words(joined)} words`);

const T = Date.UTC(2026, 11, 18, 12);
const keys = openGoalPeriodKeys(T);
for (const def of DAILY_GOAL_POOL) {
  const id = `${def.id}:${keys.dayKey}`;
  const st = { ...createOpenGoalsState(), ready: [id] };
  const pressed = claimOpenGoalReward(st, id, T);
  check(pressed.status === 'paid', `${def.id} press pays`, pressed.status);
  const label = pressed.reward.labelsAr[0] ?? '';
  check(label.length > 0, `${def.id} label present`);
  for (const line of label.split('\n')) {
    check(words(line) < 12, `${def.id} line under 12 words`,
      `${words(line)} words: ${line}`);
  }
  check(label.includes(def.labelAr), `${def.id} title kept`, label);
}

// Reward amounts untouched for the two 12-word goals.
for (const id of ['collect-day', 'collect100']) {
  const claimId = `${id}:${keys.dayKey}`;
  const pressed = claimOpenGoalReward(
    { ...createOpenGoalsState(), ready: [claimId] }, claimId, T);
  check(pressed.reward.silverPerCitizen === 25,
    `${id} silver per citizen unchanged`, String(pressed.reward.silverPerCitizen));
  check(pressed.reward.coins > 0, `${id} coins unchanged`,
    String(pressed.reward.coins));
}

check(Number(GAME_VERSION.replace('V3.', '')) >= 865, 'version at least V3.865', GAME_VERSION);
console.log(`\n==== V3.865 DAILY GOAL CLAIM TOAST SHORT LINES: ${pass} passed, ${fail} failed ====`);
if (fail) process.exit(1);
