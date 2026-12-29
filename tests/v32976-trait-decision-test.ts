// V3.2976 — bounded trait weights in citizen decision.
// Traits tilt choice between comparable actions but never override
// a critical need, money, feasibility or the impossible limit.
import { decide, scoreActions } from '../src/ai/noor-brain/Decide';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2976',
  Number(GAME_VERSION.replace('V3.', '')) >= 2976, GAME_VERSION);
const needs = { hunger: 0.5, thirst: 0.5, energy: 0, safety: 0, belonging: 0 };
const actions = [
  { id: 'eat', satisfies: { hunger: 1 }, cost: 1, feasible: true },
  { id: 'drink', satisfies: { thirst: 1 }, cost: 1, feasible: true },
];
const plain = { id: 1, money: 10, needs };
ok('no traits: deterministic tie by id',
  decide(plain, { tick: 1, actions }).actionId === 'drink');
const thirstyTrait = { ...plain, traits: { thirst: 1.25, hunger: 0.8 } };
const hungryTrait = { ...plain, traits: { hunger: 1.25, thirst: 0.8 } };
ok('trait tilts comparable choice',
  decide(thirstyTrait, { tick: 1, actions }).actionId === 'drink' &&
  decide(hungryTrait, { tick: 1, actions }).actionId === 'eat');
const critical = {
  id: 2, money: 10,
  needs: { hunger: 0.95, thirst: 0.5, energy: 0, safety: 0, belonging: 0 },
  traits: { hunger: 0.8, thirst: 1.25 },
};
ok('critical need dominates trait tilt',
  decide(critical, { tick: 2, actions }).actionId === 'eat');
const forged = { ...plain, traits: { hunger: 999, thirst: -5 } };
const forgedScores = scoreActions(forged, actions);
ok('forged trait weights are clamped bounded',
  forgedScores.every((s) => s.score <= 0.5 * 1.25 + 1e-9),
  JSON.stringify(forgedScores));
ok('trait never buys without money',
  decide({ ...hungryTrait, money: 0 }, { tick: 3, actions }).actionId === null);
ok('same inputs same decision',
  JSON.stringify(decide(hungryTrait, { tick: 4, actions })) ===
  JSON.stringify(decide(hungryTrait, { tick: 4, actions })));
console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
