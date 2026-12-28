// V3.2448 — map transition closes also clear the shared error.
// Team audit GO condition on V3.2447: clearing only Escape/X left
// three map exits bare — visit kingdom, propose embassy, open
// seller market all setWorldMapOpen(false) without clearing
// worldPanelError. Visit fetches nothing, so the stale map error
// survived to a later guest reopen (fetcher returns early before
// clearing) and the blocked/suspended external banner; propose/
// seller fetchers clear only when online, guest early-return keeps
// it to show inside embassy/market. Fix: clear beside all three
// transition closes; reign/restore already clear (V3.2441).
// No economy/aria-label/-used/face-text change.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const app = readFileSync('src/App.tsx', 'utf8');
const overlay = readFileSync('src/components/WorldMapOverlay.tsx', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');

ok('version at least V3.2448', Number(GAME_VERSION.replace('V3.', '')) >= 2448, GAME_VERSION);
ok('guard in curated list',
  run.includes('v32448-worldmap-transition-error-clear-test.ts'));
ok('visit transition clears error',
  /onVisitKingdom=\{\(kingdom\) => \{\s+setWorldMapOpen\(false\); setWorldPanelError\(null\);/.test(app));
ok('propose transition clears error',
  /onProposeEmbassy=\{\(hostUid\) => \{\s+setWorldMapOpen\(false\); setWorldPanelError\(null\);/.test(app));
ok('seller transition clears error',
  /onOpenSellerMarket=\{\(sellerUid\) => \{\s+setWorldMapOpen\(false\); setWorldPanelError\(null\);/.test(app));
ok('escape and X clears kept (V3.2447)',
  app.includes("else if (kind === 'worldmap') { setWorldMapOpen(false); setWorldPanelError(null); }") &&
  app.includes('onClose={() => { setWorldMapOpen(false); setWorldPanelError(null); }}'));
ok('reign/restore still clear error (V3.2441)',
  (app.match(/previous kingdom's error never crosses reign\/restore/g) ?? []).length === 2);
ok('seven map close sites total',
  (app.match(/setWorldMapOpen\(false\)/g) ?? []).length === 7,
  String((app.match(/setWorldMapOpen\(false\)/g) ?? []).length));
ok('five inline clears beside map closes',
  (app.match(/setWorldMapOpen\(false\); setWorldPanelError\(null\);/g) ?? []).length === 5,
  String((app.match(/setWorldMapOpen\(false\); setWorldPanelError\(null\);/g) ?? []).length));
ok('map alert face kept',
  overlay.includes('errorMessage: string | null;') &&
  overlay.includes('<div role="alert"'));

// Geometry model (pinned classes, not live DOM): panel max-w-[700px]
// cap calc(100dvh-152px): 366 cap 692 at 390x844, 700 cap 238 at
// 844x390; transitions land in embassy/market panels cap 692/238.
ok('portrait panel 366 cap 692',
  Math.min(700, 390 - 24) === 366 && 844 - 152 === 692 &&
  overlay.includes('max-w-[700px]'));
ok('landscape panel 700 cap 238',
  Math.min(700, 844 - 24) === 700 && 390 - 152 === 238 &&
  overlay.includes('max-lg:max-h-[calc(100dvh-152px)]'));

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
