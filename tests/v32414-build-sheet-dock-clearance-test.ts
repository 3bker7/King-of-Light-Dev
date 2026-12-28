// V3.2414 — mobile build sheet bottom border hidden under the dock.
// Instinct live reported the mines sheet overlapping the dock by 1px;
// source geometry proves 2px in every category. The sheet wrapper is
// fixed bottom-[56px] with pb-1.5, so the visible card's bottom edge
// sits 62px above the viewport bottom. The dock is h-[64px], same
// z-30, and later in the DOM, so its top 2px paint over the card's
// full bottom border and rounded corners. Portrait 390x844: card
// bottom y=782, dock top y=780. Landscape 844x390: 328 vs 326.
// Fix: wrapper bottom-[64px] only; card edge moves to 70px from the
// bottom, a 6px gap above the dock (palace card bottom-[70px]
// pattern). Choice recorded (Ahmed rule): move the sheet over
// shrinking the dock (touch/label geometry V3.2401) or raising z
// (would cover dock buttons). No economy/aria-label/-used/face
// change. Models are pinned classes, not live DOM.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const src = readFileSync('src/components/BuildDock.tsx', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');
const inspector = readFileSync('src/components/Inspector.tsx', 'utf8');

ok('version at least V3.2414', Number(GAME_VERSION.replace('V3.', '')) >= 2414, GAME_VERSION);
ok('guard in curated list',
  run.includes('v32414-build-sheet-dock-clearance-test.ts'));

const sheetAt = src.indexOf('data-ui="build-sheet"');
const sheet = src.slice(src.lastIndexOf('<div', sheetAt), sheetAt + 260);
const dockAt = src.indexOf('data-ui="bottom-homes"');
const dock = src.slice(src.lastIndexOf('<nav', dockAt), dockAt + 420);

ok('sheet anchored above the 64px dock',
  sheet.includes('lg:hidden fixed inset-x-0 bottom-[64px] z-30') &&
  sheet.includes('px-2 pb-1.5 pointer-events-none'), sheet);
ok('no stale 56px sheet anchor in BuildDock',
  !src.includes('bottom-[56px]'));
ok('sheet card geometry otherwise kept',
  src.includes('panel-rise pointer-events-auto w-full max-h-[45dvh]') &&
  src.includes('border-2 border-[#C9962E] rounded-2xl'));
ok('dock height and layer kept',
  dock.includes('lg:hidden h-[64px] w-full') && dock.includes('z-30') &&
  dock.includes('pb-[env(safe-area-inset-bottom)]'), dock);
ok('dock still later in DOM at same z',
  sheetAt >= 0 && dockAt > sheetAt);
ok('comments name the real dock height',
  src.includes('above 64px bottom rail') &&
  src.includes('Mobile Bottom Icon Bar (64px tall)'));
ok('palace-card 70px pattern matches',
  inspector.includes('fixed bottom-[70px] inset-x-2'));
ok('desktop panel untouched',
  src.includes('hidden lg:flex flex-col absolute top-2 bottom-3 right-[64px]'));

// Geometry parsed from the pinned classes.
const sheetBottom = Number(sheet.match(/bottom-\[(\d+)px\]/)?.[1] ?? -1);
const padBottom = sheet.includes('pb-1.5') ? 6 : -1;
const dockH = Number(dock.match(/h-\[(\d+)px\]/)?.[1] ?? -1);
const cardEdgeFromBottom = sheetBottom + padBottom;
const clearance = cardEdgeFromBottom - dockH;
const overlap = Math.max(0, dockH - cardEdgeFromBottom);
ok('parsed geometry is 64 + 6 over a 64 dock',
  sheetBottom === 64 && padBottom === 6 && dockH === 64,
  `${sheetBottom}+${padBottom} vs ${dockH}`);
ok('zero overlap, 6px clearance', overlap === 0 && clearance === 6,
  `overlap=${overlap} clearance=${clearance}`);

for (const [name, w, h] of [
  ['390x844', 390, 844],
  ['844x390', 844, 390],
  ['360x740', 360, 740],
] as const) {
  const cardBottomY = h - cardEdgeFromBottom;
  const dockTopY = h - dockH;
  ok(`${name} card clears dock by 6px`,
    dockTopY - cardBottomY === 6 && w - 16 > 0,
    `card=${cardBottomY} dock=${dockTopY}`);
}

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
