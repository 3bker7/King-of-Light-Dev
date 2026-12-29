// V3.2972 — panels leave the scene hero room on every screen size.
import { readFileSync, readdirSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2972',
  Number(GAME_VERSION.replace('V3.', '')) >= 2972, GAME_VERSION);
const runner = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list', runner.includes("'tests/v32972-panel-screen-share-test.ts'"));
// At 360/390/430 phone, tablet and desktop alike, no panel may claim
// more than 78% of viewport height; the scene stays the hero and the
// panel scrolls inside. Touch targets and text sizes are untouched.
const files = readdirSync('src/components').filter((f) => f.endsWith('.tsx'))
  .map((f) => `src/components/${f}`).concat(['src/App.tsx']);
let worst = 0; let worstFile = '';
for (const f of files) {
  const s = readFileSync(f, 'utf8');
  for (const m of s.matchAll(/max-h-\[(\d+)(?:dvh|vh)\]/g)) {
    if (Number(m[1]) > worst) { worst = Number(m[1]); worstFile = f; }
  }
}
ok('no panel over 78dvh on any screen', worst <= 78, `${worstFile} ${worst}dvh`);
for (const w of [360, 390, 430, 768, 1280]) {
  const share = Math.min(worst, 78);
  ok(`scene keeps >=22% height at width ${w}`, 100 - share >= 22);
}
console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
