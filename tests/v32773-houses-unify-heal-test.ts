// V3.2773 — houses-unify neighbour healed (dev only).
// Fixture citizens aged 360 (retired, no registered seat),
// housed rows pointed at a missing house cube, and three
// plain-face text assertions drifted. Facts unchanged;
// houses-unify 8/8 again. Public V0.08 untouched.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const src = readFileSync('tests/houses-unify-test.ts', 'utf8');

ok('version at least V3.2773',
  Number(GAME_VERSION.replace('V3.', '')) >= 2773, GAME_VERSION);
ok('guard in curated list',
  readFileSync('scripts/run-tests.mjs', 'utf8')
    .includes("'tests/v32773-houses-unify-heal-test.ts'"));
ok('working-age fixture', src.includes('birthMonth: -30'));
ok('real house cube fixture', src.includes("cube(1, { themeId: 'house' })"));
ok('surplus wording current', src.includes('خروج بس، بلا مصادرة'));

console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
