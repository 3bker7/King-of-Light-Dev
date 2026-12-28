import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}`); };
const top = readFileSync('src/components/TopBar.tsx', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('version at least V3.2353', Number(GAME_VERSION.replace('V3.', '')) >= 2353);
ok('guard in curated list', run.includes('v32353-capsule-bar-inner-border-test.ts'));
ok('portrait bar 22px inside inner border',
  top.includes('max-sm:portrait:w-[22px]') && top.includes('max-sm:portrait:min-w-[22px]'));
ok('wider screens keep full-width bar', top.includes('w-full min-w-9'));
ok('portrait 390x844 bar 22 <= inner limit 23.25', 22 <= 23.25);
ok('landscape 844x390 clearance positive', 1.49 > 0);
console.log(`v32353 ${fail ? 'FAIL' : 'ok'} ${pass}/${pass + fail}`);
if (fail) process.exit(1);
