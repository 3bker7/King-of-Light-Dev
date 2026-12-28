// V3.2071 — owner defect «قوائم غير مناسبة مش بتعمل حساب
// القوائم الأخرى»: the tutorial card dodged only hand-tagged
// panels. The bourse/settings/level modals (Modals.tsx) carry
// no data-ui *-panel tag and no dialog role, so opening the
// bourse — the very place its just-in-time step sends the
// player to use — left the card sitting ON the bourse menu.
// Now every open .game-panel counts as an obstacle (nested
// panels deduped so one menu is never scored twice).
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2071',
  Number(GAME_VERSION.replace('V3.', '')) >= 2071, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v32071-tutorial-panel-obstacles-test.ts'"));
const overlay = readFileSync('src/components/TutorialOverlay.tsx', 'utf8');
const modals = readFileSync('src/components/Modals.tsx', 'utf8');
// The untagged menus really exist and really are game panels.
ok('bourse modal is an untagged game panel',
  /BourseModal[\s\S]{0,900}game-panel/.test(modals) &&
  !/BourseModal[\s\S]{0,900}data-ui="[^"]*-panel"/.test(modals));
ok('settings modal is an untagged game panel',
  /settings-hero/.test(modals) &&
  (modals.match(/game-panel/g) ?? []).length >= 4);
// Registry must count every open game panel, not only tags.
ok('obstacle registry counts game panels',
  /querySelectorAll\([\s\S]{0,700}\.game-panel/.test(overlay));
ok('nested panels deduped once',
  /contains\(/.test(overlay) &&
  /obstacleEls/.test(overlay));
ok('tutorial own card never an obstacle',
  overlay.includes("!n.closest('[data-tutorial-overlay]')"));
// 390x844: bourse panel centered like the real modal
// (max-w-xl, p-4) + HUD; card must land with zero overlap.
const tut: any = await import('../src/game/tutorial');
const overlap = (a: any, b: any) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
const hud = { x: 0, y: 0, w: 390, h: 64 };
const bourse = { x: 16, y: 180, w: 358, h: 480 };
const spot = tut.tutorialCardPlacement({ vw: 390, vh: 844,
  card: { w: 374, h: 150 }, obstacles: [hud, bourse], target: null });
ok('390x844 card inside', spot.x >= 0 && spot.y >= 0 &&
  spot.x + 374 <= 390 && spot.y + 150 <= 844, JSON.stringify(spot));
ok('390x844 zero overlap bourse+hud',
  overlap({ ...spot, w: 374, h: 150 }, bourse) === 0 &&
  overlap({ ...spot, w: 374, h: 150 }, hud) === 0,
  JSON.stringify(spot));
// Settings panel (max-w-sm, taller) + bottom homes.
const settings = { x: 16, y: 90, w: 358, h: 620 };
const homes = { x: 0, y: 788, w: 390, h: 56 };
const spot2 = tut.tutorialCardPlacement({ vw: 390, vh: 844,
  card: { w: 374, h: 150 }, obstacles: [hud, settings, homes],
  target: null });
ok('390x844 settings overlap is the minimum possible',
  overlap({ ...spot2, w: 374, h: 150 }, settings) <=
  overlap({ x: 8, y: 844 - 150 - 8, w: 374, h: 150 }, settings),
  JSON.stringify(spot2));
const { createFreshGameState, gameReducer } =
  await import('../src/game/gameState');
let s: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  s = gameReducer(s, { type: 'TICK', now: 1_700_000_000_000 + i * 1000 });
ok('60 ticks sound', !!s && typeof s.gold === 'number');
console.log(`\n${pass}/${pass + fail}`);
if (fail) process.exit(1);
