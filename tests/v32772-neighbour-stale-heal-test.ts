// V3.2772 — neighbour stale assertions healed to current law
// (dev only). Queue: health fresh anchor 85 (aud06 law: no
// fake floor, satisfaction follows real basics), v3623 worker
// age 360 retired under registered-seat law, goal text drift
// after counted-noun/plain-face slices (v3311/v3393/v3961),
// v3865 exact version pin. Facts unchanged, assertions now
// read current truth. Public V0.08 untouched; device proof owed.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const read = (p: string) => readFileSync(p, 'utf8');

ok('version at least V3.2772',
  Number(GAME_VERSION.replace('V3.', '')) >= 2772, GAME_VERSION);
ok('guard in curated list',
  read('scripts/run-tests.mjs')
    .includes("'tests/v32772-neighbour-stale-heal-test.ts'"));
ok('health anchor follows aud06 law',
  !read('tests/health-test.ts').includes('satisfaction EXACTLY ' + '85'));
ok('v3623 worker working age',
  read('tests/v3623-degraded-workplace-health-test.ts')
    .includes('birthMonth: TM - 30'));
ok('v3311 counted-noun text',
  read('tests/v3311-monthly-rewards-condition-progress-claim-test.ts')
    .includes('جمعت 12345 موردًا من 35000 مورد'));
ok('v3393 current claimed wording',
  read('tests/v3393-goal-claim-press-never-silent-test.ts')
    .includes('المسجلة مستلمة في حفظك'));
ok('v3961 grave counted noun',
  read('tests/v3961-goal-claim-registry-limits-test.ts')
    .includes('timesObjectCountAr(grave.visits)'));
ok('v3865 pin at-least',
  !read('tests/v3865-daily-goal-claim-toast-short-lines-test.ts')
    .includes("GAME_VERSION === '" + 'V3.865' + "'"));

console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
