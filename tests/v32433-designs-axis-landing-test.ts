// V3.2433 — search designs-axis landing never reaches the axis
// in landscape. globalSearch promises «صندوق الماس — يفتح المحور»
// for حسب الحضارة/حسب المبنى; App openDesignsAxis only sets the
// request + opens, DesignsStoreOverlay only setAxis, and the body
// opens at scrollTop 0. The axis row sits below the 7-line
// diamond-balance card: body p-3.5 14 + card 180.5 (p-2.5 20 +
// 7 lines text-xs leading-relaxed 136.5 + space-y-1 24) +
// space-y-3 12 = depth 206.5, buttons min-h-11 end 250.5.
// Panel max-lg cap calc(100dvh-152px), hero ~88 (m-2 8 + py-3
// 24 + 3 text lines 56): 390x844 body window 604 (axis visible,
// sound), 844x390 body window 150 — axis row fully below the
// fold by 56.5px, search landing dead in landscape. Fix mirrors
// V3.2431 people-filter: id on the axis row + delayed 60ms
// scrollIntoView on the search request only; manual axis presses
// keep place. Stale guard (V3.2432 lesson): the request was
// never cleared and the overlay unmounts on close, so a manual
// reopen would re-apply the old axis and jump to it — App clears
// the request on every close path; repeat search nonce lands
// again. Choice recorded: delayed section scroll over moving
// the axis above the balance card (reorders the store home),
// instant layout scroll (axis state/list height stale), or
// weakening the search hint (hides the broken promise). No
// economy/aria-label/-used/face-text change. Pinned classes,
// not live DOM.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const src = readFileSync('src/components/DesignsStoreOverlay.tsx', 'utf8');
const app = readFileSync('src/App.tsx', 'utf8');
const search = readFileSync('src/game/globalSearch.ts', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');

ok('version at least V3.2433', Number(GAME_VERSION.replace('V3.', '')) >= 2433, GAME_VERSION);
ok('guard in curated list',
  run.includes('v32433-designs-axis-landing-test.ts'));
ok('search promises axis opens, two faces',
  (search.match(/صندوق الماس — يفتح المحور/g) ?? []).length === 2);
ok('app press sets request + opens store',
  app.includes('setDesignsAxisRequest((prev) => ({ axis, nonce: (prev?.nonce ?? 0) + 1 }));') &&
  app.includes('setDesignsStoreOpen(true);'));
ok('axis section anchored once',
  (src.match(/id="designs-axis-section"/g) ?? []).length === 1);
ok('anchor on axis row above both axis buttons',
  src.indexOf('id="designs-axis-section"') >= 0 &&
  src.indexOf('id="designs-axis-section"') <
    src.indexOf("onClick={() => setAxis('package')}") &&
  src.indexOf('id="designs-axis-section"') <
    src.indexOf("onClick={() => setAxis('building')}"));
ok('search request scrolls to axis section delayed',
  src.includes("document.getElementById('designs-axis-section')?.scrollIntoView({ block: 'start' });") &&
  src.includes('}, 60);'));
ok('scroll keyed to request, cleanup clears timer',
  src.includes('return () => clearTimeout(t);') &&
  src.includes('}, [openAxisRequest]);'));
ok('manual axis press only setAxis, no scroll yank',
  src.includes("onClick={() => setAxis('package')}") &&
  src.includes("onClick={() => setAxis('building')}") &&
  (src.match(/designs-axis-section/g) ?? []).length === 2);
ok('axis buttons keep touch + pressed truth',
  src.includes("aria-pressed={axis === 'package'}") &&
  src.includes("aria-pressed={axis === 'building'}") &&
  src.includes('min-h-11 rounded-xl text-xs font-extrabold'));
ok('stale request cleared on every close path',
  (app.match(/setDesignsAxisRequest\(null\);/g) ?? []).length >= 3);
ok('panel caps pinned both orientations',
  src.includes('max-lg:max-h-[calc(100dvh-152px)]') &&
  src.includes('flex-1 min-h-0 overflow-y-auto parchment-scroll p-3.5 space-y-3'));

// Geometry model (pinned classes, not live DOM):
const hero = 88; // m-2 8 + py-3 24 + title/sub/sub 56
const balanceCard = 180.5; // p-2.5 20 + 7*19.5 lines + 6*4 gaps
const axisDepth = 14 + balanceCard + 12; // body p-3.5 + space-y-3
const axisBottom = axisDepth + 44; // min-h-11
const portraitWin = 844 - 152 - hero; // 604
const landscapeWin = 390 - 152 - hero; // 150
ok('axis visible at top landing portrait', axisBottom <= portraitWin,
  `${axisBottom} vs ${portraitWin}`);
ok('axis fully below fold landscape', axisDepth > landscapeWin,
  `${axisDepth} vs ${landscapeWin}`);
ok('section scroll lands axis inside both windows',
  portraitWin > 44 && landscapeWin > 44);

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
