// V3.2971 — strict critique archived on dev + noor-brain sample promoted.
import { existsSync, readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2971',
  Number(GAME_VERSION.replace('V3.', '')) >= 2971, GAME_VERSION);
const runner = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list', runner.includes("'tests/v32971-critique-noorbrain-test.ts'"));
const doc = 'docs/critique-2026-12-29/CRITIQUE-2026-12-29.md';
ok('critique archived', existsSync(doc));
const text = existsSync(doc) ? readFileSync(doc, 'utf8') : '';
ok('critique keeps both conversation links',
  text.includes('chatgpt.com/c/6b33a3da') && text.includes('gemini.google.com/app/f0ded5afabbb31a1'));
ok('critique keeps HOLD verdict', text.includes('HOLD'));
for (const f of ['balance-sheet','birth-authorisation','capacity-supply','choices','class-mobility','closeness','courtship','crown-timing'])
  ok(`promoted noor-brain-${f}`, runner.includes(`'tests/noor-brain-${f}-test.ts'`));
console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
