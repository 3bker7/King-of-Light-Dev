// V3.2979 — last-decision memory ring (serializable, bounded).
import { advanceDecision, newDecisionState } from '../src/ai/noor-brain/Decide';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2979',
  Number(GAME_VERSION.replace('V3.', '')) >= 2979, GAME_VERSION);
const citizen = { id: 7, money: 10,
  needs: { hunger: 0.9, thirst: 0.4, energy: 0, safety: 0, belonging: 0 } };
const actions = [
  { id: 'eat', satisfies: { hunger: 1 }, cost: 1, feasible: true },
  { id: 'drink', satisfies: { thirst: 1 }, cost: 1, feasible: true },
];
let st = newDecisionState();
for (let tick = 0; tick < 5; tick++) {
  const r = advanceDecision(st, citizen, { tick, actions }, 1);
  st = r.state;
}
ok('history bounded to last 3', (st.history?.length ?? 0) === 3,
  JSON.stringify(st.history));
ok('history records chosen action',
  (st.history ?? []).every((h) => h === 'eat'));
const restored = JSON.parse(JSON.stringify(st));
const replay = advanceDecision(restored, citizen, { tick: 4, actions }, 1);
ok('replay after restore adds no duplicate history/event',
  replay.event === null && replay.state.history.length === 3);
console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
