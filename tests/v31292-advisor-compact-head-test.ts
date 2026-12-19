// V3.1292 — owner: too many menus, too much talk, crowded screen.
// Advisor hero carried title + slogan + month/day/gold on three
// lines, then a separate salary card with a full-width button sat
// between the first step and the kingdom state. Compact both:
// one meta line, salary text and toggle on one row. No info lost.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1292, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list', runTests.includes("'tests/v31292-advisor-compact-head-test.ts'"));

const adv = readFileSync('src/components/AdvisorOverlay.tsx', 'utf8');
ok('slogan line removed, meta kept on one line',
  !adv.includes('اقتراح سريع لخطوتك الجاية في اللعب') &&
  adv.includes('الشهر {state.totalMonths} · يوم {state.day} · الخزنة {state.gold} ذهب'));
ok('hero padding compact', adv.includes('game-hero m-2 mb-0 flex items-center justify-between px-3 py-2'));
ok('salary and toggle share one row',
  adv.includes('flex items-center gap-2 rounded-lg bg-[#F7EED8]') &&
  adv.includes('مرتب المستشار 5 ذهب — ينبّه ويجهّز، لا يصرف.'));
ok('toggle stays a 44px target, not full width',
  adv.includes('min-h-11 shrink-0 px-3 rounded-xl bg-[#14524A]') &&
  !adv.includes('w-full min-h-11 px-3 rounded-xl bg-[#14524A]'));
ok('first step still first with its button',
  adv.indexOf('deriveFirstStep(state') < adv.indexOf('مرتب المستشار 5 ذهب') &&
  adv.includes('{step.buttonAr}'));
ok('rest of kingdom stays folded',
  adv.includes('<summary className="flex min-h-11 cursor-pointer items-center text-xs font-extrabold text-[#8A5F12]">باقي حال المملكة</summary>'));

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks no crash', sim.clock.totalGameSeconds > 0);

console.log(`\n==== V31292 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
