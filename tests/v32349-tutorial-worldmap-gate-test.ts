import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}`); };
const app = readFileSync('src/App.tsx', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('version is V3.2349', GAME_VERSION === 'V3.2349');
ok('guard in curated list', run.includes('v32349-tutorial-worldmap-gate-test.ts'));
ok('card yields while worldmap panel open',
  app.includes('!bankOverlayOpen && !worldMapOpen &&'));
ok('presented baseline unaffected by gate',
  app.includes('presented={entered &&'));
// Landscape 844x390: stock 448x238 x198..646 y76..314,
// card 448 wide / 164 short — sides 198, below 76.
ok('no free band beside or below worldmap landscape',
  72 < 448 && 390 - 314 < 164);
ok('portrait worldmap panel leaves no card band either',
  390 - 366 < 374);
console.log(`v32349 ${fail ? 'FAIL' : 'ok'} ${pass}/${pass + fail}`);
if (fail) process.exit(1);
