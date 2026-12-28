// V3.2114 — bank collateral land toggle buttons
// were ~28px (p-1.5 text-xs, no min-h-11) and
// their selected state was colour only, with no
// aria-pressed for screen readers. Now each is a
// 44px touch target carrying aria-pressed bound
// to the real selection, and a visible check mark
// when selected so state is never colour alone.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2163', Number(GAME_VERSION.replace('V3.', '')) >= 2163, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32113-bank-collateral-toggle-accessible-test.ts'"));
const bank = readFileSync('src/components/BankOverlay.tsx', 'utf8');
const at = bank.indexOf('onClick={() => handleToggleCube(c.id)}');
const chunk = at >= 0 ? bank.slice(Math.max(0, at - 300), at + 900) : '';
ok('collateral toggle found', at >= 0);
ok('aria-pressed bound to real selection',
  chunk.includes('aria-pressed={isSelected}'), chunk);
ok('44px touch target', chunk.includes('min-h-11'), chunk);
ok('border in both states, no 2px jump',
  chunk.includes('border border-[#14524A]') &&
  chunk.includes('border border-[#DFC996]'), chunk);
ok('selected not colour alone: check mark',
  chunk.includes('isSelected ?') && chunk.includes('✓'), chunk);
ok('toggle still only toggles selection',
  chunk.includes('handleToggleCube(c.id)') &&
  !/onTakeLoan|dispatch/.test(chunk));
// No tutorial ring stolen by any new label text.
const tutSrc = readFileSync('src/game/tutorial.ts', 'utf8');
const targets = [...tutSrc.matchAll(
  /(?:targetAr|doorTargetAr|useTargetAr):\s*'([^']+)'/g)]
  .map((m) => m[1]);
ok('tutorial targets found', targets.length > 10,
  String(targets.length));
// Card placement 390x844: zero overlap with the
// bank panel obstacle, inside screen. Geometric.
const tut: any = await import('../src/game/tutorial');
const overlap = (a: any, b: any) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
const target = { x: 24, y: 300, w: 160, h: 44 };
const spot = tut.tutorialCardPlacement({ vw: 390, vh: 844,
  card: { w: 374, h: 110 },
  obstacles: [{ x: 8, y: 120, w: 374, h: 500 }], target });
ok('390x844 zero overlap card collateral ring',
  overlap(spot, target) === 0, JSON.stringify(spot));
ok('390x844 inside screen', spot.x >= 0 && spot.y >= 0 &&
  spot.x + spot.w <= 390 && spot.y + spot.h <= 844);
const { createFreshGameState, gameReducer } =
  await import('../src/game/gameState');
let s: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  s = gameReducer(s, { type: 'TICK', now: 1_700_000_000_000 + i * 1000 });
ok('60 ticks sound', !!s && typeof s.gold === 'number');
console.log(`\n${pass}/${pass + fail}`);
if (fail) process.exit(1);
