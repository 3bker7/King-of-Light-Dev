// V3.2774 — v3337 neighbour healed (dev only): counted-noun
// label, plain owner-limit wording, fresh satisfaction 95.
// Facts unchanged. Public V0.08 untouched; device proof owed.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const src = readFileSync(
  'tests/v3337-warehouse-shop-shipment-capacity-transport-test.ts', 'utf8');

ok('version at least V3.2774',
  Number(GAME_VERSION.replace('V3.', '')) >= 2774, GAME_VERSION);
ok('guard in curated list',
  readFileSync('scripts/run-tests.mjs', 'utf8')
    .includes("'tests/v32774-v3337-heal-test.ts'"));
ok('counted label current', src.includes('جاية للمحل: عيش 4 وحدات'));
ok('owner wording current', src.includes('الملك ما يسحبش من مخزن مواطن'));
ok('fresh satisfaction current', src.includes('sim.satisfaction === 95'));

console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
