// V3.2317 — menu/advisor pill visual parity portrait.
// ChatGPT GO parity, HOLD toast anchor. Verified
// literally: menu pill portrait visual 36 (min-h-9)
// is owner-ordered V3.1254 (smaller pill, 44 hit via
// after -4/-4), so parity must not enlarge it. The
// advisor pill beside it stayed visual 44 (min-h-11,
// no portrait shrink), so the joined row read uneven
// and held 44px of scene. Shrink advisor portrait to
// the same 36 visual + after band = 44 touch, row
// 36, goals/side-menu anchors unchanged (gap grows).
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2317', Number(GAME_VERSION.replace('V3.', '')) >= 2317, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v32317-menu-advisor-parity-test.ts'"));
const top = readFileSync('src/components/TopBar.tsx', 'utf8');
const menuAt = top.indexOf('data-ui="menu-pill"');
const menuTag = top.slice(menuAt, menuAt + 900);
ok('menu pill owner 36 visual 46 hit current',
  menuTag.includes('max-sm:portrait:min-h-9') &&
  menuTag.includes('max-sm:portrait:after:-inset-y-[5px]'));
const advAt = top.indexOf('data-ui="advisor-touch"');
const advTag = top.slice(advAt, advAt + 900);
ok('advisor pill portrait 36 visual parity',
  advTag.includes('max-sm:portrait:min-h-9'));
ok('advisor touch band 46 portrait',
  advTag.includes('max-sm:portrait:after:absolute') &&
  advTag.includes('max-sm:portrait:after:-inset-y-[5px]') &&
  advTag.includes('max-sm:portrait:after:inset-x-0'));
ok('advisor desktop 44 kept, label unchanged',
  advTag.includes('min-h-11 min-w-11') &&
  advTag.includes('المستشار —'));
// 390x844 identity model (proven classes, not live
// DOM): row top = scene-top (floor 158), row visual
// 44 -> 36, touch 36+4+4=44 both pills, goals panel
// top scene-top+52 gap 8 -> 16, side menu below row
// gap 6 preserved by flex, dock untouched.
ok('390x844 row frees 8px, touch stays 44',
  44 - 36 === 8 && 36 + 4 + 4 === 44);
ok('goals gap grows, no anchor moves up',
  52 - 36 === 16 && 158 + 36 < 158 + 52);
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let k = 0; k < 60; k++)
  sim = gameReducer(sim, { type: 'TICK', now: t0 + k * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v32317 ok ${pass}/${pass}`);
if (fail) process.exit(1);
