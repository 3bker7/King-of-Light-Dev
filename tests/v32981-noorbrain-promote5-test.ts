// V3.2981 — promote passing noor-brain sample 5.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2981',
  Number(GAME_VERSION.replace('V3.', '')) >= 2981, GAME_VERSION);
const runner = readFileSync('scripts/run-tests.mjs', 'utf8');
for (const f of ['wage-rule','household-formation','town-meetings','economy-rng','ruler-tax-bases']) {
  ok(`noor-brain-${f} in curated`,
    runner.includes(`'tests/noor-brain-${f}-test.ts'`));
}
ok('guard in curated', runner.includes("'tests/v32981-noorbrain-promote5-test.ts'"));
console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
