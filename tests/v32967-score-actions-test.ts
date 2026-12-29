// V3.2967 — pure deterministic scoreActions in NoorBrain.
import { readFileSync } from 'node:fs';
import { scoreActions } from '../src/ai/noor-brain/Decide';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2967',
  Number(GAME_VERSION.replace('V3.', '')) >= 2967, GAME_VERSION);
const runner = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list', runner.includes("'tests/v32967-score-actions-test.ts'"));

const citizen = { id: 7, money: 10, needs: { hunger: 0.9, thirst: 0.2, energy: 0.1, safety: 0, belonging: 0 } };
const actions = [
  { id: 'drink', satisfies: { thirst: 1 }, cost: 1, feasible: true },
  { id: 'eat', satisfies: { hunger: 1 }, cost: 2, feasible: true },
  { id: 'feast', satisfies: { hunger: 1, belonging: 1 }, cost: 99, feasible: true },
  { id: 'far-food', satisfies: { hunger: 1 }, cost: 1, feasible: false },
];
const a = scoreActions(citizen, actions);
const b = scoreActions(citizen, [...actions].reverse());
ok('deterministic same inputs same ranking',
  JSON.stringify(a.map((x) => x.id)) === JSON.stringify(b.map((x) => x.id)),
  JSON.stringify(a));
ok('hungriest need wins', a[0]?.id === 'eat', JSON.stringify(a));
ok('no buy without money excluded', !a.some((x) => x.id === 'feast'));
ok('infeasible excluded', !a.some((x) => x.id === 'far-food'));
ok('scores finite descending',
  a.every((x) => Number.isFinite(x.score)) &&
  a.every((x, i) => i === 0 || a[i - 1].score >= x.score));
ok('pure: inputs unmutated',
  citizen.money === 10 && actions[0].id === 'drink' && actions.length === 4);
console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
