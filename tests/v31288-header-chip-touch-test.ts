// V3.1288 — header vital chips are buttons but portrait touch was
// only 28px tall (Ahmed: header smaller, but touch must stay easy).
// Visual stays 28px; invisible touch extension reaches 44px.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1288, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list', runTests.includes("'tests/v31288-header-chip-touch-test.ts'"));
const top = readFileSync('src/components/TopBar.tsx', 'utf8');
const chip = top.match(/const chipCls =\s*'([^']+)'/)?.[1] ?? '';
ok('chip visual stays small', chip.includes('max-sm:portrait:min-h-[28px]'), chip);
ok('chip touch extends to 44', chip.includes('relative') && chip.includes('after:absolute') && chip.includes('max-sm:portrait:after:-top-[8px]') && chip.includes('max-sm:portrait:after:-bottom-[8px]'), chip);
ok('five vital chips use it', (top.match(/\$\{chipCls\}/g) ?? []).length >= 5);
function lcg(seed: number): () => number { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks no crash', sim.clock.totalGameSeconds > 0);
console.log(`\n==== V31288 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
