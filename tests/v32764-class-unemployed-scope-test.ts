// V3.2764 — palace class «بلا عمل» scope named (dev only).
// Housing/work sim 2026-12-25: labor office + population
// panel said unemployed 1 (working-age 18-64), palace
// class distribution said «الطبقة العاملة 12 · بلا عمل 2»
// — same label, different definition: class unemployed is
// any adult (incl. pensioner) with no job, no business and
// low score; children inherit household class. Fix: the
// distribution line names its scope «بلا عمل ولا مشروع»
// so the two counts never read as one number disagreeing.
// Derivation/economy unchanged. Public V0.08 untouched;
// Ahmed device proof owed.
import { readFileSync } from 'node:fs';
import { classDistributionLinesAr } from '../src/game/classes';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version at least V3.2764',
  Number(GAME_VERSION.replace('V3.', '')) >= 2764, GAME_VERSION);
ok('guard in curated list',
  readFileSync('scripts/run-tests.mjs', 'utf8')
    .includes("'tests/v32764-class-unemployed-scope-test.ts'"));

const lines = classDistributionLinesAr({
  investor: 0, rich: 0, middle: 0, working: 12, unemployed: 2,
});
ok('working class line unchanged', lines.includes('الطبقة العاملة 12'), lines.join('|'));
ok('unemployed class line names its scope',
  lines.includes('بلا عمل ولا مشروع 2'), lines.join('|'));
ok('no bare بلا عمل count to clash with labor office',
  !lines.some((l) => /^بلا عمل \d+$/.test(l)), lines.join('|'));
ok('zero classes still omitted',
  classDistributionLinesAr({
    investor: 0, rich: 0, middle: 0, working: 0, unemployed: 0,
  }).length === 0);
ok('every line under 12 words',
  lines.every((l) => l.split(/\s+/).length < 12), lines.join('|'));

console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
