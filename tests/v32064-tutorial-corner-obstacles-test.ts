// V3.2064 — UX research follow-up: side menu, camera buttons,
// goals panel, palace panel, search and the return pill are
// obstacles too; glow ring clamps inside corners; secondary
// buttons fold behind one small toggle.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2064',
  Number(GAME_VERSION.replace('V3.', '')) >= 2064, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v32064-tutorial-corner-obstacles-test.ts'"));
const tut: any = await import('../src/game/tutorial');
const overlay = readFileSync('src/components/TutorialOverlay.tsx', 'utf8');
for (const sel of ['side-menu', 'camera-controls', 'goals-panel',
  'palace-panel', 'data-search-panel'])
  ok(`obstacle ${sel}`, overlay.includes(sel));
ok('return pill obstacle', overlay.includes('ارجع إلى'));
const r = tut.clampGlowRing({ x: -4, y: 830, w: 64, h: 64 }, 390, 844);
ok('ring clamped inside', r.x >= 2 && r.y >= 2 &&
  r.x + r.w <= 388 && r.y + r.h <= 842, JSON.stringify(r));
const r2 = tut.clampGlowRing({ x: 340, y: -8, w: 64, h: 64 }, 390, 844);
ok('ring clamped top-right', r2.x + r2.w <= 388 && r2.y >= 2,
  JSON.stringify(r2));
ok('secondary buttons fold', overlay.includes('showMore') &&
  overlay.includes('إعادة المرحلة') && overlay.includes('تخطي الكل'));
const { createFreshGameState, gameReducer } =
  await import('../src/game/gameState');
let s: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  s = gameReducer(s, { type: 'TICK', now: 1_700_000_000_000 + i * 1000 });
ok('60 ticks sound', !!s && typeof s.gold === 'number');
console.log(`\n${pass}/${pass + fail}`);
if (fail) process.exit(1);
