// V3.2775 — count-unit neighbours healed (dev only):
// advisor/inspector faces now use counted-noun helpers
// (unitsCountAr/pointsCountAr), stronger than the bare
// unit words the old assertions pinned. Public untouched.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version at least V3.2775',
  Number(GAME_VERSION.replace('V3.', '')) >= 2775, GAME_VERSION);
ok('guard in curated list',
  readFileSync('scripts/run-tests.mjs', 'utf8')
    .includes("'tests/v32775-count-units-heal-test.ts'"));
ok('v31677 counted helper pinned',
  readFileSync('tests/v31677-supply-contract-count-units-test.ts', 'utf8')
    .includes('unitsCountAr(c.deliveredQuantity)'));
ok('v31678 points helper pinned',
  readFileSync('tests/v31678-inflation-index-points-test.ts', 'utf8')
    .includes('pointsCountAr(state.inflationIndex)'));

console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
