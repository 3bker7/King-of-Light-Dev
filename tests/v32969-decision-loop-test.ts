// V3.2969 — logical-tick decision loop, save/restore without duplicates.
import { readFileSync } from 'node:fs';
import { advanceDecision, newDecisionState } from '../src/ai/noor-brain/Decide';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2969',
  Number(GAME_VERSION.replace('V3.', '')) >= 2969, GAME_VERSION);
const runner = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list', runner.includes("'tests/v32969-decision-loop-test.ts'"));

const citizen = { id: 9, money: 5, needs: { hunger: 0.9, thirst: 0, energy: 0, safety: 0, belonging: 0 } };
const worldAt = (tick: number) => ({ tick, actions: [
  { id: 'buy-bread', satisfies: { hunger: 1 }, cost: 3, feasible: true },
]});
let s = newDecisionState();
const r1 = advanceDecision(s, citizen, worldAt(100), 10); s = r1.state;
ok('first tick decides with event', r1.event !== null && r1.decision.actionId === 'buy-bread');
const r2 = advanceDecision(s, citizen, worldAt(105), 10); s = r2.state;
ok('inside interval no re-decide, no event', r2.event === null && r2.decision.actionId === 'buy-bread');
// save/restore roundtrip, then replay the same tick: no duplicate event/wage
const restored = JSON.parse(JSON.stringify(s));
const r3 = advanceDecision(restored, citizen, worldAt(105), 10);
ok('restore replay same tick no duplicate event', r3.event === null);
const r4 = advanceDecision(restored, citizen, worldAt(110), 10);
ok('interval elapsed decides again', r4.event !== null && r4.event.id !== r1.event?.id);
const r5 = advanceDecision(r4.state, citizen, worldAt(110), 10);
ok('same tick replay after decide no duplicate', r5.event === null);
// simulation runs with speech disabled: decision core has no speech input
ok('no speech dependency', advanceDecision(newDecisionState(), citizen, worldAt(0), 10).decision.actionId === 'buy-bread');
console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
