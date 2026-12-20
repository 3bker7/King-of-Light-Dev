// V3.1290 — advisor crowding (Ahmed: كلام كتير): balance line crammed
// coin + diamonds + caveat in one line; no-alert briefing took three
// lines; empty faxes took a long sentence. Shorter, same meaning.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1290, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list', runTests.includes("'tests/v31290-advisor-less-text-test.ts'"));
const adv = readFileSync('src/components/AdvisorOverlay.tsx', 'utf8');
ok('balance split coin/diamond lines', adv.includes('رصيدك من عملة الملك') && adv.includes('registeredDiamondsCountAr(state.adminDiamondCredit ?? 0)') && adv.includes('— مش للصرف دلوقتي') && !adv.includes('(غير قابل للصرف دلوقتي)'));
ok('no-alert one short line', adv.includes('مفيش تنبيه شهري باقي دلوقتي.') && !adv.includes('ده مش شهادة'));
ok('empty faxes short', adv.includes('مفيش برقيات لسه.') && !adv.includes('لا توجد برقيات واردة'));
function lcg(seed: number): () => number { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks no crash', sim.clock.totalGameSeconds > 0);
console.log(`\n==== V31290 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
