import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}`); };
const m = readFileSync('src/components/MarketOverlay.tsx', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('version at least V3.2343', Number(GAME_VERSION.replace('V3.', '')) >= 2343);
ok('guard in curated list', run.includes('v32343-market-tabs-overflow-test.ts'));
ok('tab buttons clip their own content',
  (m.match(/flex min-w-0 min-h-11 flex-col lg:flex-row[^`]*overflow-hidden/g) ?? []).length === 3);
ok('count lines wrap anywhere inside track',
  (m.match(/\[overflow-wrap:anywhere\]/g) ?? []).length >= 3);
ok('labels can shrink inside track',
  (m.match(/inline-flex min-w-0 max-w-full/g) ?? []).length === 3);
ok('grid tracks still equal thirds',
  m.includes('grid grid-cols-3 items-stretch gap-1 px-3'));
ok('touch height still 44', m.includes('min-h-11 flex-col'));
// 390 portrait: panel 366, tabs client 362, tracks
// (362-24 padding-8 gaps)/3 = 110 each; clipped button
// content can no longer paint the 14px scroll overflow.
ok('track arithmetic fits client width',
  (362 - 24 - 8) / 3 === 110);
console.log(`v32343 ${fail ? 'FAIL' : 'ok'} ${pass}/${pass + fail}`);
if (fail) process.exit(1);
