// V3.2328 — centered panels landscape dock clearance.
// V3.2322/V3.2325 capped advisor + six centered z-50
// panels portrait-only (max-lg:portrait / max-sm:portrait
// max-h calc(100dvh-152px)); V3.2327 capped stock/news
// landscape. Same family landscape phone 844x390 (<lg,
// dock 64 top 326, container z-[60] over modal z-50):
// full centered panel bottoms bury under dock —
// 92dvh bottom 374.4 burial 48.4 (bank/settings),
// 88dvh bottom 366.6 burial 40.6 (shared world),
// 86dvh bottom 362.7 burial 36.7 (designs/bourse/
// advisor); last scroll row unreachable, taps hit dock.
// Team audit GO 12 of 13 centered z-50 panels (all fill
// at 390 height, bodies scroll): fix unifies cap
// max-lg:max-h-[calc(100dvh-152px)] — five portrait caps
// drop :portrait, advisor max-sm:portrait becomes max-lg,
// six uncapped (away/building-info/embassy/market 85dvh
// burial 34.8, level2/3 92dvh) gain it. h 238, top 76,
// bottom 314, 12 clear of dock. Bodies scroll internally,
// desktop >=lg untouched (side rail, no bottom dock).
// WorldMap excluded recorded: fixed-height canvas +
// shrink-0 bars squeeze under a 238 cap; needs its own
// landscape layout slice, not a cap token.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2328', Number(GAME_VERSION.replace('V3.', '')) >= 2328, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v32328-centered-panels-landscape-dock-test.ts'"));
const cap = 'max-lg:max-h-[calc(100dvh-152px)]';
const bank = readFileSync('src/components/BankOverlay.tsx', 'utf8');
ok('bank 92dvh + max-lg cap', bank.includes(`max-h-[92dvh] ${cap}`));
const designs = readFileSync('src/components/DesignsStoreOverlay.tsx', 'utf8');
ok('designs 86dvh + max-lg cap', designs.includes(`max-h-[86dvh] ${cap}`));
const shared = readFileSync('src/components/SharedWorldOverlay.tsx', 'utf8');
ok('shared 88dvh + max-lg cap', shared.includes(`max-h-[88dvh] ${cap}`));
const modals = readFileSync('src/components/Modals.tsx', 'utf8');
ok('bourse 86vh + max-lg cap', modals.includes(`max-h-[86vh] ${cap}`));
ok('settings 92dvh + max-lg cap', modals.includes(`max-h-[92dvh] ${cap}`));
const advisor = readFileSync('src/components/AdvisorOverlay.tsx', 'utf8');
ok('advisor 86dvh + max-lg cap', advisor.includes('h-[86dvh] max-lg:h-[calc(100dvh-152px)]'));
for (const [name, file, cls] of [
  ['away', 'src/components/AwayReport.tsx', 'max-w-md max-h-[85dvh]'],
  ['building-info', 'src/components/BuildingInfoCard.tsx', 'max-w-[340px] max-h-[85dvh]'],
  ['embassy', 'src/components/EmbassyOverlay.tsx', 'max-w-[580px] max-h-[85dvh]'],
  ['market', 'src/components/MarketOverlay.tsx', 'max-w-[600px] max-h-[85dvh]'],
] as const) {
  ok(`${name} 85dvh + max-lg cap`,
    readFileSync(file, 'utf8').includes(`${cls} ${cap}`));
}
ok('level2+level3 92dvh + max-lg cap x2',
  modals.split(`max-h-[92dvh] ${cap}`).length - 1 === 3);
ok('no portrait-only cap left on the six',
  ![bank, designs, shared, modals].some((s) =>
    s.includes('max-lg:portrait:max-h-[calc(100dvh-152px)]')));
ok('wrappers centered z-50 (dock z-60 over them)',
  bank.includes('fixed inset-0 z-50 flex items-center justify-center') &&
  designs.includes('fixed inset-0 z-50 flex items-center justify-center') &&
  shared.includes('fixed inset-0 z-50 flex items-center justify-center') &&
  advisor.includes('fixed inset-0 z-50 flex items-center justify-center'));
ok('bodies scroll internally',
  bank.includes('flex-1 overflow-y-auto p-4') &&
  designs.includes('flex-1 min-h-0 overflow-y-auto') &&
  shared.includes('overflow-y-auto parchment-scroll space-y-3.5') &&
  advisor.includes('flex-1 overflow-y-auto parchment-scroll p-2.5') &&
  modals.includes('flex-1 overflow-y-auto parchment-scroll px-5 py-4'));
const dock = readFileSync('src/components/BuildDock.tsx', 'utf8');
const app = readFileSync('src/App.tsx', 'utf8');
ok('dock 64px lg:hidden + z-60 container source',
  dock.includes('lg:hidden h-[64px] w-full') &&
  app.includes('order-2 lg:order-1 flex shrink-0 relative z-[60]'));
// 844x390 landscape identity model (proven classes, not
// live DOM): old burials 48.4/40.6/36.7 vs dock top 326;
// new h 238 top 76 bottom 314 clear 12.
ok('844x390 old burials, new bottom 314 top 76',
  Math.abs((390 + 0.92 * 390) / 2 - 326 - 48.4) < 0.01 &&
  Math.abs((390 + 0.88 * 390) / 2 - 326 - 40.6) < 0.01 &&
  Math.abs((390 + 0.86 * 390) / 2 - 326 - 36.7) < 0.01 &&
  Math.abs((390 + 0.85 * 390) / 2 - 326 - 34.75) < 0.01 &&
  390 - 152 === 238 && (390 - 238) / 2 === 76 &&
  (390 + 238) / 2 === 314 && 326 - 314 === 12);
// 390x844 portrait identity unchanged: h 692 top 76
// bottom 768, 12 clear of dock top 780.
ok('390x844 portrait identity unchanged',
  844 - 152 === 692 && (844 - 692) / 2 === 76 &&
  (844 + 692) / 2 === 768 && 780 - 768 === 12);
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let k = 0; k < 60; k++)
  sim = gameReducer(sim, { type: 'TICK', now: t0 + k * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v32328 ok ${pass}/${pass}`);
if (fail) process.exit(1);
