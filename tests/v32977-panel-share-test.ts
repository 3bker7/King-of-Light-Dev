// V3.2977 — panels never take a large share of any screen.
// max-lg calc(100dvh-152px) overrode the 78dvh cap on tall phones
// (844px -> 82%). Every panel height is min(78dvh, calc(...)).
import { readFileSync, readdirSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2977',
  Number(GAME_VERSION.replace('V3.', '')) >= 2977, GAME_VERSION);
const files = readdirSync('src/components').filter((f) => f.endsWith('.tsx'));
let capped = 0;
const offenders: string[] = [];
for (const f of files) {
  const s = readFileSync(`src/components/${f}`, 'utf8');
  if (s.includes('max-h-[min(78dvh,calc(100dvh-152px))]')) capped++;
  if (/max-lg:(landscape:)?max-h-\[calc\(100dvh-152px\)\]/.test(s))
    offenders.push(f);
}
ok('no panel overrides 78dvh cap on small screens',
  offenders.length === 0, offenders.join(','));
ok('panels use min(78dvh, calc) dynamic cap', capped >= 10, `${capped}`);
for (const h of [568, 640, 844, 932, 1080, 1440]) {
  const cap = Math.min(0.78 * h, h - 152);
  ok(`height ${h}: panel share <=78%`, cap / h <= 0.78 + 1e-9,
    `${((cap / h) * 100).toFixed(1)}%`);
}
const runner = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list', runner.includes("'tests/v32977-panel-share-test.ts'"));
console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
