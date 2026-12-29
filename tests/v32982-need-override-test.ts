// V3.2982 — critical-need override named in decision.
import { decide } from '../src/ai/noor-brain/Decide';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2982',
  Number(GAME_VERSION.replace('V3.', '')) >= 2982, GAME_VERSION);
const actions = [
  { id: 'eat', satisfies: { hunger: 1 }, cost: 1, feasible: true },
  { id: 'chat', satisfies: { belonging: 1 }, cost: 0, feasible: true },
];
const critical = { id: 1, money: 5,
  needs: { hunger: 0.9, thirst: 0, energy: 0, safety: 0, belonging: 0.7 },
  traits: { belonging: 1.25, hunger: 0.8 } };
const d = decide(critical, { tick: 1, actions });
ok('critical hunger overrides belonging trait', d.actionId === 'eat');
ok('decision names critical need', d.criticalNeed === 'hunger',
  JSON.stringify(d));
const calm = { id: 2, money: 5,
  needs: { hunger: 0.3, thirst: 0, energy: 0, safety: 0, belonging: 0.4 } };
ok('no critical need named when calm',
  decide(calm, { tick: 2, actions }).criticalNeed === null);
console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
