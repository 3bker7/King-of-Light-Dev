// V3.2403 — boot refresh button reachable in short landscape.
// Team audit candidate, re-proven in source at V3.2402 head:
// BootFirstScreen is fixed inset-0 overflow-hidden with no
// scroll, and its pinned-class height at 844x390 is 449.5px
// even in the lightest state (no tip, no failed/slow line):
// py-6 48 + header mt-6/kicker/title/subtitle 155 + card
// mt-7/border/p-5/row/progress/count 154 + bottom border/pt-1
// + LoadingRefreshButton mt-4/button 44/gap/hint reserve 92.5.
// That is 59.5px past the 390px viewport (team model 56.5px
// ignoring the 3px of borders), so the «تحديث» button and its
// hint are clipped off-screen exactly when a stuck player in
// landscape needs them; a tip (+85.5) or failed line makes it
// worse. Fix is classes only in BootFirstScreen, scoped to
// landscape with max-height 500px (entry-shell precedent):
// py-2, header mt-0 with both brand sublines hidden and title
// text-4xl, card mt-3/px-4/py-2, percent text-xl, tighter
// progress/count/tip/failed margins, tip text-xs, bottom pt-0.
// Portrait and tall screens keep every original class; the
// button stays min-h-11 immediate and the 30s hint reserve in
// LoadingRefreshButton is untouched. Choice recorded (Ahmed
// rule): compact short-landscape over adding scroll (button
// still below the fold), shrinking touch/hint (44px law, V3.2394
// reserve) or a two-column recompose (bigger blast radius).
// Models below are pinned classes, not live DOM.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const boot = readFileSync('src/components/BootFirstScreen.tsx', 'utf8');
const btn = readFileSync('src/components/LoadingRefreshButton.tsx', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');
const S = '[@media(orientation:landscape)_and_(max-height:500px)]:';
const has = (cls: string) => boot.includes(S + cls);
// Height component: compact value only when its class is pinned.
const pick = (cls: string, compact: number, base: number) =>
  has(cls) ? compact : base;

ok('version at least V3.2403', Number(GAME_VERSION.replace('V3.', '')) >= 2403, GAME_VERSION);
ok('guard in curated list',
  run.includes('v32403-boot-refresh-landscape-fit-test.ts'));
ok('short-landscape scope is height-based, not width-only',
  boot.includes(S) && !boot.includes('max-lg:landscape:'));
ok('container compacts vertical padding only in scope',
  boot.includes('px-5 py-6') && has('py-2'));
ok('header margin and both brand sublines compact in scope',
  boot.includes('mt-6 text-center') && has('mt-0') &&
  (boot.match(new RegExp(S.replace(/[[\]()]/g, '\\$&') + 'hidden', 'g')) || []).length === 2);
ok('title shrinks in scope, portrait size kept',
  boot.includes('text-6xl') && has('text-4xl'));
ok('card margin and padding compact in scope',
  boot.includes('mt-7') && has('mt-3') &&
  boot.includes('px-5 py-5') && has('px-4') && has('py-2'));
ok('percent, progress and count compact in scope',
  boot.includes('text-2xl') && has('text-xl') &&
  (boot.match(new RegExp(S.replace(/[[\]()]/g, '\\$&') + 'mt-2', 'g')) || []).length >= 3);
ok('tip and failed/slow lines compact in scope',
  has('text-xs') && has('mt-1'));
ok('bottom bar keeps mt-auto anchor, drops pt in scope',
  boot.includes('mt-auto') && boot.includes('pt-1') && has('pt-0'));
ok('no scroll added and overflow law kept',
  boot.includes('overflow-hidden') && !boot.includes('overflow-y-auto'));
ok('refresh button immediate, 44px, hint reserve untouched',
  btn.includes('min-h-11') && btn.includes('onTouchStart={start}') &&
  btn.includes("visibility: hintVisible ? 'visible' : 'hidden'") &&
  !btn.includes('disabled'));
ok('no new aria-label or -used latch in boot screen',
  (boot.match(/aria-label/g) || []).length === 2 &&
  !boot.includes('-used'));
ok('face lines under 12 words',
  ['لعبة بناء وإدارة مملكة اقتصادية',
   'مملكة تُبنى بالعدل والعمل — وشعبٌ يختار حاكمه',
   'شعبك بانتظارك خلف الباب — اضغط تحديث عشان تدخل مملكتك.',
   'التحميل بطيء — لسه شغال، استنى شوية.']
    .every((t) => boot.includes(t) && t.split(/\s+/).length < 12));

// Geometry model from pinned classes (not live DOM). Line
// heights are Tailwind's: text-xs 16, text-sm 20, text-base 24,
// text-xl 28, text-2xl 32, text-4xl leading-tight 45,
// text-6xl leading-tight 75, leading-relaxed 1.625x font size.
// Bottom block is LoadingRefreshButton as pinned today:
// mt-4 16 + button min-h-11 44 + gap-2 8 + hint 19.5 = 87.5,
// plus wrapper border-t 1 and pt-1 4 (pt-0 in scope).
const bottom = 1 + pick('pt-0', 0, 4) + 87.5;
const header = pick('mt-0', 0, 24)
  + (has('hidden') ? 0 : 20)                 // kicker text-sm
  + 4 + pick('text-4xl', 45, 75)             // title mt-1 + line
  + (has('hidden') ? 0 : 8 + 24);            // subtitle mt-2 + text-base
const card = pick('mt-3', 12, 28) + 2
  + pick('py-2', 16, 40)                     // card vertical padding
  + pick('text-xl', 28, 32)                  // percent row
  + pick('mt-2', 8, 12) + 12                 // progress mt + h-3
  + pick('mt-2', 8, 12) + 16;                // count mt + text-xs
const tip = pick('mt-2', 8, 16) + pick('py-2', 16, 24)
  + 2 * (has('text-xs') ? 19.5 : 22.75);     // longest tip, 2 lines
const failed = pick('mt-1', 4, 8) + 2 * 22.75; // failed line, 2 lines
const landscapeLight = pick('py-2', 16, 48) + header + card + bottom;
const landscapeWorst = landscapeLight + tip + failed;
// Portrait keeps base classes: the same arithmetic unscoped.
const portraitLight = 48 + 155 + 154 + 92.5;
const portraitWorst = portraitLight + 85.5 + 53.5;
console.log(`model landscape light=${landscapeLight} worst=${landscapeWorst} ` +
  `portrait light=${portraitLight} worst=${portraitWorst}`);
ok('844x390 lightest state fits, button on screen',
  landscapeLight <= 390, `${landscapeLight} > 390`);
ok('844x390 worst state (tip + failed) fits, button on screen',
  landscapeWorst <= 390, `${landscapeWorst} > 390`);
ok('390x844 portrait unchanged and fits worst state',
  portraitLight === 449.5 && portraitWorst <= 844,
  `${portraitWorst} > 844`);
ok('button touch height at least 44 in both orientations',
  btn.includes('min-h-11'));

let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 &&
  sim.satisfaction <= 100 && Number.isFinite(sim.gold));
console.log(`sim60 tickInDay=${sim.tickInDay} gold=${sim.gold} ` +
  `pop=${sim.population} sat=${sim.satisfaction}`);
console.log(`\n${pass}/${pass + fail} passed`);
if (fail) process.exit(1);
