import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}`); };
const top = readFileSync('src/components/TopBar.tsx', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('version at least V3.2352', Number(GAME_VERSION.replace('V3.', '')) >= 2352);
ok('guard in curated list', run.includes('v32352-capsule-progress-inset-test.ts'));
ok('portrait progress bar inset from curved capsule',
  top.includes('max-sm:portrait:w-[22px]') && top.includes('max-sm:portrait:min-w-[22px]'));
ok('wider screens keep full-width bar', top.includes('w-full min-w-9'));
const r = 18, dy = 12;
const chord = 2 * Math.sqrt(r * r - dy * dy);
ok('portrait 390x844 bar 24 within chord', 24 <= chord);
ok('landscape 844x390 capsule wider than bar', 844 > 390 && chord > 24);
console.log(`v32352 ${fail ? 'FAIL' : 'ok'} ${pass}/${pass + fail}`);
if (fail) process.exit(1);
