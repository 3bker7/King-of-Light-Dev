// V3.2970 — farm transport sack uses current buildPoints shape.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2970',
  Number(GAME_VERSION.replace('V3.', '')) >= 2970, GAME_VERSION);
const runner = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list', runner.includes("'tests/v32970-farm-transport-shape-test.ts'"));
const farm = readFileSync('tests/farm-spacing-vision-test.ts', 'utf8');
ok('transport reads points from buildPoints result', farm.includes('})?.points;'));
ok('field-entry check not weakened',
  farm.includes("check('C working farmers do stand in their own fields (>0 allowed samples)', m.fieldAllowed > 0"));
console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
