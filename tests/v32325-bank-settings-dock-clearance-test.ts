// V3.2325 — six centered panels clear dock:
// bank/settings 92dvh, map/shared 88dvh,
// designs 86dvh, bourse 86vh (team audit GO all
// six, HOLD 85 group burial 0.7). max-lg:portrait
// not max-sm: dock shows below 1024, tablet
// portrait 768x1024 bank burial was 23.2.
// Both centered z-50 modals cap max-h-[92dvh]:
// at 390x844 full height 776.5, centered bottom
// 810.2 vs bottom dock top 780 (64px, z-[60]):
// 30.2px of panel bottom buried under dock, taps
// there hit dock; top 33.8 under header+ticker 72.
// Both bodies scroll internally (bank flex-1
// overflow-y-auto, settings same), so capping
// height loses nothing. Fix portrait only, same
// formula as advisor V3.2322: calc(100dvh-152px)
// => h692 top76 bottom768, 4 clear of 72 and
// 12 clear of dock; desktop 92dvh unchanged.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version is V3.2325', GAME_VERSION === 'V3.2325', GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v32325-bank-settings-dock-clearance-test.ts'"));
const bank = readFileSync('src/components/BankOverlay.tsx', 'utf8');
ok('bank portrait formula, desktop 92dvh kept',
  bank.includes('max-h-[92dvh] max-lg:portrait:max-h-[calc(100dvh-152px)]'));
ok('bank modal + scrolling body source',
  bank.includes('fixed inset-0 z-50') &&
  bank.includes('data-ui="bank-panel"') &&
  bank.includes('flex-1 overflow-y-auto'));
const modals = readFileSync('src/components/Modals.tsx', 'utf8');
ok('settings portrait formula, desktop 92dvh kept',
  modals.includes('max-w-sm max-h-[92dvh] max-lg:portrait:max-h-[calc(100dvh-152px)]'));
ok('settings modal + scrolling body source',
  modals.includes('aria-label={STRINGS.modals.settingsTitle}') &&
  modals.includes('flex-1 overflow-y-auto parchment-scroll'));
const map = readFileSync('src/components/WorldMapOverlay.tsx', 'utf8');
ok('world map 88dvh portrait formula',
  map.includes('max-h-[88dvh] max-lg:portrait:max-h-[calc(100dvh-152px)]'));
const shared = readFileSync('src/components/SharedWorldOverlay.tsx', 'utf8');
ok('shared world 88dvh portrait formula',
  shared.includes('max-h-[88dvh] max-lg:portrait:max-h-[calc(100dvh-152px)]'));
const designs = readFileSync('src/components/DesignsStoreOverlay.tsx', 'utf8');
ok('designs store 86dvh portrait formula + scrolling body',
  designs.includes('max-h-[86dvh] max-lg:portrait:max-h-[calc(100dvh-152px)]') &&
  designs.includes('flex-1 min-h-0 overflow-y-auto'));
ok('bourse 86vh portrait formula',
  modals.includes('max-h-[86vh] max-lg:portrait:max-h-[calc(100dvh-152px)]'));
const app = readFileSync('src/App.tsx', 'utf8');
ok('dock container z-60 source',
  app.includes('order-2 lg:order-1 flex shrink-0 relative z-[60]'));
// 390x844 identity model (proven classes, not live
// DOM): old bottom 810.2 dock 780 overlap 30.2;
// new h692 top76 bottom768.
ok('390x844 old overlap 30.2 new clear 4/12',
  Math.abs((844 + 0.92 * 844) / 2 - 780 - 30.2) < 0.05 &&
  844 - 152 === 692 && (844 - 692) / 2 === 76 &&
  76 - 72 === 4 && 780 - (844 + 692) / 2 === 12);
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let k = 0; k < 60; k++)
  sim = gameReducer(sim, { type: 'TICK', now: t0 + k * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v32325 ok ${pass}/${pass}`);
if (fail) process.exit(1);
