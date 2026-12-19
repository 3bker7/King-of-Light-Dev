// V3.1287 — v31010/v31013 stale pins: away declaration and goals
// daily header were shortened to plain honest lines (V3.1107/V3.1260);
// old pins demanded longer technical wording. Re-pin, no face change.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1287, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list', runTests.includes("'tests/v31287-away-goals-pin-test.ts'"));
const v31010 = readFileSync('tests/v31010-away-word-alert-label-visit-guest-face-test.ts', 'utf8');
ok('v31010 pins plain away line', v31010.includes('اتحسبت غيبتك بالوقت الصح') && !v31010.includes('من بره ساعة الجهاز'));
const v31013 = readFileSync('tests/v31013-plain-local-land-shipment-investment-referral-face-test.ts', 'utf8');
ok('v31013 pins short goals header', !v31013.includes('أهداف اليوم — الدخول والساعة تسجيل على جهازك'));
function lcg(seed: number): () => number { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks no crash', sim.clock.totalGameSeconds > 0);
console.log(`\n==== V31287 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
