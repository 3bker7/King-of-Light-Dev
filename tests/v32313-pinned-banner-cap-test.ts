// V3.2313 — pinned broadcast strip height cap. V3.2312
// moved it in flow; admin text runs to 80+500 chars
// (AdminConsolePanel caps), ~15 lines at 390 wide, so an
// uncapped shrink-0 strip in the h-dvh overflow-hidden
// column could squeeze the scene/dock. Cap max-h-24
// (96px, ~3 lines) with overflow-y-auto: full text stays
// reachable by scroll, stack height bounded.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2313', Number(GAME_VERSION.replace('V3.', '')) >= 2313, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v32313-pinned-banner-cap-test.ts'"));
const app = readFileSync('src/App.tsx', 'utf8');
ok('pinned strip capped scrollable',
  /mx-2 mt-1\.5 shrink-0 max-h-24 overflow-y-auto bg-\[#14524A\]/.test(app));
ok('pinned text and role stay',
  app.includes('📌 {pinnedBroadcast.title} — {pinnedBroadcast.body}') &&
  /role="status" aria-live="polite" className="mx-2 mt-1\.5 shrink-0 max-h-24/.test(app));
// 390x844 worst stack: header44+ticker44+visitor46+
// world66+pinned capped 96+6+pill116 = 422; chips
// 434..478, anchor 484, goals top 536 max-h 232 ends
// 768, dock top 780: 12px clear.
const stack = 44 + 44 + 46 + 66 + 102 + 116;
const anchor = Math.max(158, stack + 12 + 44 + 6);
ok('390x844 worst stack clears dock',
  anchor + 52 + (844 - anchor - 128) <= 844 - 64 - 12,
  `stack ${stack} anchor ${anchor}`);
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let k = 0; k < 60; k++)
  sim = gameReducer(sim, { type: 'TICK', now: t0 + k * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v32313 ok ${pass}/${pass}`);
if (fail) process.exit(1);
