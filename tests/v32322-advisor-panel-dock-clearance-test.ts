// V3.2322 — advisor panel clears header/ticker/dock.
// Instinct live 390x844: advisor panel
// [12,59.1,366x725.8] (max-h-[86dvh] centered in
// p-3 wrapper). Bottom 784.9 vs bottom dock top 780
// (64px bar, container z-[60] above modal z-50):
// 4.9px of panel bottom buried under dock, taps
// there hit dock. Top 59.1 also under header 44 +
// ticker 28 = 72. Toast mute build/advisor audited:
// advisor already muted V3.2320, building info
// V3.2321; AwayReport is a modal, not a toast.
// Fix portrait only: max-h calc(100dvh-152px) =>
// at 844 height 692, top 76 (4 clear of 72),
// bottom 768 (12 clear of dock 780); formula holds
// at every portrait height. Body scrolls as before,
// desktop 86dvh unchanged.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2322', Number(GAME_VERSION.replace('V3.', '')) >= 2322, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v32322-advisor-panel-dock-clearance-test.ts'"));
const adv = readFileSync('src/components/AdvisorOverlay.tsx', 'utf8');
ok('portrait max-h formula, desktop 86dvh kept',
  adv.includes('h-[86dvh] max-lg:h-[calc(100dvh-152px)]'));
ok('panel modal geometry source',
  adv.includes('fixed inset-0 z-50') &&
  adv.includes('aria-modal="true"') &&
  adv.includes('data-ui="advisor-panel"'));
const app = readFileSync('src/App.tsx', 'utf8');
ok('dock container z-60 source',
  app.includes('order-2 lg:order-1 flex shrink-0 relative z-[60]'));
ok('toast mute advisor + building info kept',
  app.includes('advisorOverlayOpen ||') &&
  app.includes('infoTheme !== null'));
// 390x844 identity model (proven classes + Instinct
// live rect, not live DOM): old bottom 784.9 dock
// 780 overlap 4.9; new h692 top76 bottom768.
ok('390x844 old overlap 4.9 new clear 4/12',
  Math.abs((844 + 0.86 * 844) / 2 - 780 - 4.9) < 0.05 &&
  844 - 152 === 692 && (844 - 692) / 2 === 76 &&
  76 - 72 === 4 && 780 - (844 + 692) / 2 === 12);
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let k = 0; k < 60; k++)
  sim = gameReducer(sim, { type: 'TICK', now: t0 + k * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v32322 ok ${pass}/${pass}`);
if (fail) process.exit(1);
