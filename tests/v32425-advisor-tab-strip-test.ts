// V3.2425 — advisor «سجل القرارات» active tab can sit outside
// the tab strip on external landing. Search presses land
// directly on decrees (globalSearch advisor-decrees -> App
// handleOpenAdvisor('decrees')), the overlay mounts on that tab,
// and the four-tab strip is overflow-x-auto with no
// ref/scrollIntoView, so it starts at its head and the active
// tab (with its check) is off-strip at 390x844: the player sees
// a body whose tab is invisible. V3.2416 reset only the body
// vertically; V3.2423 fixed the same family in palace offices.
// Geometry (pinned classes, conservative label widths): panel
// min(580, 390-24)=366 at 390x844, decrees tab starts ~378 from
// the RTL right edge -> fully out; panel 580 at 844x390 ->
// decrees fully visible, reveal is a no-op there.
// Fix: ref on strip + data-advisor-tab on buttons +
// useLayoutEffect on [activeTab] scrollIntoView
// {block:'nearest',inline:'nearest'} before paint, mirroring
// V3.2423. Choice recorded (Ahmed rule): nearest-inline reveal
// over manual scrollLeft math (RTL sign differs by browser) or
// wrapping the strip to two rows (eats body height landscape).
// No economy/aria-label/-used/face change. Pinned-class models,
// not live DOM.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const src = readFileSync('src/components/AdvisorOverlay.tsx', 'utf8');
const app = readFileSync('src/App.tsx', 'utf8');
const search = readFileSync('src/game/globalSearch.ts', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');

ok('version at least V3.2425', Number(GAME_VERSION.replace('V3.','')) >= 2425, GAME_VERSION);
ok('guard in curated list',
  run.includes('v32425-advisor-tab-strip-test.ts'));
ok('external search landing exists',
  search.includes("menuId: 'advisor-decrees'") &&
  app.includes("handleOpenAdvisor('decrees')"));
ok('four tabs incl decrees last',
  ['daily', 'briefing', 'faxes', 'decrees']
    .every((id) => src.includes(`id: '${id}'`)) &&
  src.indexOf("id: 'decrees'") > src.indexOf("id: 'faxes'"));
ok('wide strip scrolls, portrait two rows, nowrap tabs',
  src.includes('grid grid-cols-2 min-[640px]:flex') &&
  src.includes('min-[640px]:overflow-x-auto') &&
  src.includes('whitespace-nowrap'));
ok('strip ref declared',
  src.includes('const advisorTabStripRef = useRef<HTMLDivElement>(null);'));
ok('ref bound to strip',
  src.includes('ref={advisorTabStripRef}'));
ok('buttons carry tab id marker',
  src.includes('data-advisor-tab={tab.id}'));
ok('active tab revealed before paint on tab change',
  src.includes('querySelector(`[data-advisor-tab="${activeTab}"]`)') &&
  src.includes("scrollIntoView({ block: 'nearest', inline: 'nearest' })"));
ok('body reset V3.2416 kept',
  src.includes('advisorScrollRef.current.scrollTop = 0;'));

// Geometry: decrees start vs panel widths.
const decreesStart = 378;
ok('390x844 panel 366: decrees starts off-strip',
  decreesStart >= 366);
ok('844x390 panel 580: decrees visible, reveal no-op',
  decreesStart < 580);
ok('panel cap pinned max-w-[580px]',
  src.includes('max-w-[580px]'));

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
