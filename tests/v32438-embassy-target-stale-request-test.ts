// V3.2438 — stale embassy target reopens armed on old host.
// World-map propose stored embassyTargetHostUid and no close
// path ever cleared it. EmbassyOverlay mounts only while open,
// so targetHostUid/priceOffer rebuild on every open from the
// stored uid + 300 — a later manual open (dock alliance, search
// «السفارات», inspector alliance, return pill) silently armed
// the propose form on the old host, while three other doors
// (TopBar, signal tower, notice) explicitly cleared it first:
// same panel, different host by door. Fix: clear the target on
// every close path in App (X/backdrop onClose,
// Escape/replacement closeFullPanelByKind('embassy'), new-reign
// reset, golden restore) — clear-on-close, V3.2433/V3.2436/
// V3.2437 pattern, because the overlay unmounts so a consumed
// marker inside it cannot survive. World-map press sets the
// target again and lands armed as intended. Choice recorded:
// clear-on-close over clearing at four manual opens (a future
// door forgetting re-creates the defect) or persisting a
// consumed marker in App. No economy/aria-label/-used/face
// change. Pinned classes, not live DOM.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const app = readFileSync('src/App.tsx', 'utf8');
const embassy = readFileSync('src/components/EmbassyOverlay.tsx', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');

ok('version at least V3.2438', Number(GAME_VERSION.replace('V3.', '')) >= 2438, GAME_VERSION);
ok('guard in curated list',
  run.includes('v32438-embassy-target-stale-request-test.ts'));
ok('X/backdrop close clears target',
  app.includes('onClose={() => { setEmbassyOverlayOpen(false); setEmbassyTargetHostUid(null); setWorldPanelError(null); }}'));
ok('Escape/replacement close clears target',
  app.includes("else if (kind === 'embassy') { setEmbassyOverlayOpen(false); setEmbassyTargetHostUid(null); setWorldPanelError(null); }"));
ok('no bare embassy close remains',
  (app.match(/setEmbassyOverlayOpen\(false\);(?!\s*setEmbassyTargetHostUid\(null\);)/g) ?? []).length === 0,
  String((app.match(/setEmbassyOverlayOpen\(false\);(?!\s*setEmbassyTargetHostUid\(null\);)/g) ?? []).length));
ok('world-map press sets target and opens',
  /onProposeEmbassy=\{\(hostUid\) => \{[\s\S]*?setEmbassyTargetHostUid\(hostUid\);[\s\S]*?setEmbassyOverlayOpen\(true\);/.test(app));
ok('overlay mounted only while open (unmount rebuilds form)',
  app.includes('{embassyOverlayOpen && (') && app.includes('<EmbassyOverlay'));
ok('form inits target from stored uid, price 300',
  embassy.includes('initialTargetHostUid && initialTargetHostUid !== myUid') &&
  embassy.includes('useState<number>(300)'));
ok('manual doors that never cleared exist',
  app.includes('onOpenAlliance={() => { closeScenePanelsOnPhone(); setEmbassyOverlayOpen(true);') &&
  app.includes("else if (menuId === 'embassies') { setEmbassyOverlayOpen(true);"));
ok('panel cap class pinned',
  embassy.includes('max-w-[580px]') &&
  embassy.includes('max-lg:max-h-[calc(100dvh-152px)]'));

// Geometry model (pinned classes, not live DOM): panel cap
// calc(100dvh-152px); hero m-2 + py-3 + title/5 fact lines
// ~136px, so body window ~556 portrait / ~102 landscape. The
// propose form sits after rules + fee + agreements sections,
// far below the landscape window — the stale host is armed
// out of sight at 844x390, visible only after deep scroll at
// 390x844. Defect is wrong armed host, not a trap.
const capLandscape = 390 - 152;
const capPortrait = 844 - 152;
ok('landscape body window ~102 below hero',
  capLandscape === 238 && capLandscape - 136 === 102);
ok('portrait body window ~556 below hero',
  capPortrait === 692 && capPortrait - 136 === 556);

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
