// V3.2509 — tutorial card covered «الولايات» 60.5%
// live on V3.2506, same number as V3.2505: the chips
// floor had three holes. (1) tutorialCardPlacement
// impossibility fallback (safeTop > vh-h-m) returned
// ALL ys unfiltered, top candidates included — card
// could rest over the chips. (2) transition-[left,top]
// 300ms glided the card across the chips between
// resting spots. (3) rectOf took the FIRST twin; a
// hidden/zero twin would zero the floor. Law: card
// rests below safeTop when possible, impossibility anchors
// bottom, no glide, floor = max visible chip bottom.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';
import { tutorialCardPlacement } from '../src/game/tutorial';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}`); };
const read = (p: string) => readFileSync(p, 'utf8');

ok('version at least V3.2509', Number(GAME_VERSION.replace('V3.', '')) >= 2509);
ok('guard listed', read('scripts/run-tests.mjs')
  .includes('v32509-tutorial-card-floor-hard-test.ts'));

type R = { x: number; y: number; w: number; h: number };
const overlap = (a: R, b: R) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) -
    Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) -
    Math.max(a.y, b.y));

// Live geometry both sizes: chips row y139..183,
// card 360x60, safeTop = chip bottom + 8 = 191.
for (const [vw, vh] of [[390, 844], [844, 390]] as const) {
  const goals = { x: 12, y: 139, w: 150, h: 44 };
  const provinces = { x: 168, y: 139, w: 122, h: 44 };
  const spot = tutorialCardPlacement({ vw, vh,
    card: { w: 360, h: 60 },
    obstacles: [goals, provinces,
      { x: 0, y: vh - 64, w: vw, h: 64 }],
    target: { x: 159, y: 388, w: 72, h: 72 },
    safeTop: 191 });
  ok(`${vw}x${vh} card below chips floor`, spot.y >= 191);
  ok(`${vw}x${vh} zero chip overlap`,
    overlap(spot, goals) === 0 &&
    overlap(spot, provinces) === 0);
}

// Impossibility: tall card, safeTop cannot fit below.
// Old law unfiltered all ys and could rest at top
// over the chips; new law anchors bottom, never top.
{
  const provinces = { x: 168, y: 139, w: 122, h: 44 };
  const spot = tutorialCardPlacement({ vw: 390, vh: 390,
    card: { w: 360, h: 300 },
    obstacles: [provinces, { x: 0, y: 200, w: 390, h: 190 }],
    target: null, safeTop: 191 });
  ok('impossible geometry anchors bottom not top',
    spot.y === 390 - 300 - 8);
  ok('impossible geometry least chip overlap',
    overlap(spot, provinces) <=
      overlap({ x: spot.x, y: 8, w: 360, h: 300 }, provinces));
}

const overlay = read('src/components/TutorialOverlay.tsx');
ok('no left/top glide across chips',
  !overlay.includes('transition-[left,top]'));
ok('hysteresis never keeps above-floor spot',
  overlay.includes('prev.y >= effectiveSafeTop'));
ok('floor takes max visible chip bottom',
  overlay.includes('chipBottomOf') &&
  overlay.includes('r.width > 0 && r.height > 0'));

let s = createFreshGameState();
for (let i = 0; i < 60; i++)
  s = gameReducer(s, { type: 'TICK' } as never);
ok('sim60 finite', Number.isFinite(s.gold) &&
  s.citizens.length > 0);
console.log(`sim60 gold=${s.gold} pop=${s.citizens.length}`);
console.log(`${pass}/${pass + fail}`);
if (fail) process.exit(1);
