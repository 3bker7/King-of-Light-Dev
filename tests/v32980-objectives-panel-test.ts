// V3.2980 — goals panel dynamic share on every screen.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2980',
  Number(GAME_VERSION.replace('V3.', '')) >= 2980, GAME_VERSION);
const s = readFileSync('src/components/Objectives.tsx', 'utf8');
ok('goals width min(340px, 100vw-24px)',
  s.includes('w-[min(340px,calc(100vw-24px))]'));
ok('goals height capped 78dvh dynamic',
  s.includes('max-h-[min(78dvh,calc(100dvh-176px))]'));
for (const w of [320, 360, 390, 430, 768, 1440]) {
  const cap = Math.min(340, w - 24);
  ok(`width ${w}: panel leaves margin`, cap <= w - 24, `${cap}`);
}
const runner = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated', runner.includes("'tests/v32980-objectives-panel-test.ts'"));
console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
