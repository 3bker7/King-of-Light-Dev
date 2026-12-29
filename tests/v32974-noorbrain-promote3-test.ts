// V3.2974 — promote passing noor-brain economy-advisor test.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2974',
  Number(GAME_VERSION.replace('V3.', '')) >= 2974, GAME_VERSION);
const runner = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list', runner.includes("'tests/v32974-noorbrain-promote3-test.ts'"));
ok('economy-advisor promoted', runner.includes("'tests/noor-brain-economy-advisor-test.ts'"));
console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
