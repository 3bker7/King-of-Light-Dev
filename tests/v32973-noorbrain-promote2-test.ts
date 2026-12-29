// V3.2973 — promote passing noor-brain demography/divergence tests.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2973',
  Number(GAME_VERSION.replace('V3.', '')) >= 2973, GAME_VERSION);
const runner = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list', runner.includes("'tests/v32973-noorbrain-promote2-test.ts'"));
ok('demography promoted', runner.includes("'tests/noor-brain-demography-test.ts'"));
ok('divergence promoted', runner.includes("'tests/noor-brain-divergence-trace-test.ts'"));
console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
