// V3.1075 — claim status must match ready. ChatGPT proved a card
// at 100% progress without a ready entry said «اكتمل. اضغط استلم
// الجائزة.» while claimIds was empty — no button behind the
// promise (احمد law: rewards only by pressing «استلم الجائزة»,
// and every shown word must be real). Fix: the press promise is
// ready-only; 100% without ready says the reward is not ready yet.
import { createOpenGoalsState, openGoalCards } from '../src/game/openGoals';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? pass++ : fail++;
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : ` ${detail}`}`);
};
check('boot stamp >=V3.1075', Number(GAME_VERSION.split('.')[1]) >= 1075, GAME_VERSION);

const NOW = Date.UTC(2026, 11, 19, 12, 0, 0);
const PRESS = 'اضغط استلم الجائزة';

// Defect: progress complete (invested 500/500), not ready, no claim.
{
  const g = { ...createOpenGoalsState(), investedGoldTotal: 500, ready: [], claimed: [] };
  const card = openGoalCards(g as never, 0, NOW).find((c) => c.id === 'invest-500');
  check('invest-500 card exists at 100%', !!card && card.percent === 100,
    `percent ${card?.percent}`);
  check('not ready, no claim ids', !!card && !card.ready && card.claimIds.length === 0);
  check('status does not promise the press', !!card && !card.statusAr.includes(PRESS),
    card?.statusAr);
  check('status says reward not ready yet', !!card && card.statusAr.includes('مش جاهزة'),
    card?.statusAr);
}
// Control: ready card promises the press and carries the claim id.
{
  const g = { ...createOpenGoalsState(), investedGoldTotal: 500, ready: ['invest-500'], claimed: [] };
  const card = openGoalCards(g as never, 0, NOW).find((c) => c.id === 'invest-500');
  check('ready: press promised with claim id',
    !!card && card.ready && card.claimIds.includes('invest-500') && card.statusAr.includes(PRESS),
    card?.statusAr);
}
// Invariant across every card in both states: press promise <=>
// ready with a claim id behind it.
for (const ready of [[], ['invest-500', 'invest-2000']]) {
  const g = { ...createOpenGoalsState(), investedGoldTotal: 2000, ready, claimed: [] };
  const cards = openGoalCards(g as never, 0, NOW);
  const bad = cards.filter((c) => c.statusAr.includes(PRESS) && !(c.ready && c.claimIds.length > 0));
  check(`no press promise without ready+claim (ready=${ready.length})`, bad.length === 0,
    bad.map((c) => `${c.id}:${c.statusAr}`).join(' | '));
}

console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
