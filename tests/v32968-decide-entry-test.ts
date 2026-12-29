// V3.2968 — single decide(citizenState, worldSnapshot) entry in NoorBrain.
import { readFileSync } from 'node:fs';
import { decide } from '../src/ai/noor-brain/Decide';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2968',
  Number(GAME_VERSION.replace('V3.', '')) >= 2968, GAME_VERSION);
const runner = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list', runner.includes("'tests/v32968-decide-entry-test.ts'"));

const hungry = { id: 3, money: 5, needs: { hunger: 0.95, thirst: 0, energy: 0, safety: 0, belonging: 0 } };
const world = { tick: 100, actions: [
  { id: 'buy-bread', satisfies: { hunger: 1 }, cost: 3, feasible: true },
  { id: 'rest', satisfies: { energy: 1 }, cost: 0, feasible: true },
]};
const d1 = decide(hungry, world);
const d2 = decide(hungry, world);
ok('same inputs same decision', JSON.stringify(d1) === JSON.stringify(d2));
ok('picks bread', d1.actionId === 'buy-bread', JSON.stringify(d1));
ok('decision carries tick and citizen', d1.tick === 100 && d1.citizenId === 3);
ok('reason named', typeof d1.reason === 'string' && d1.reason.length > 0);

const broke = { ...hungry, money: 0 };
ok('no buy without money', decide(broke, world).actionId !== 'buy-bread');

const stuck = { ...hungry, impossible: { 'buy-bread': 3 } };
ok('impossible task not repeated', decide(stuck, world).actionId !== 'buy-bread');

const calm = { id: 4, money: 5, needs: { hunger: 0, thirst: 0, energy: 0, safety: 0, belonging: 0 } };
ok('no need means idle, not invented work', decide(calm, world).actionId === null);
ok('empty world idle', decide(hungry, { tick: 1, actions: [] }).actionId === null);
console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
