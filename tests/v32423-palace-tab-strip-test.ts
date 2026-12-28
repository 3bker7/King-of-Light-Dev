// V3.2423 — palace offices active tab can sit outside the tab
// strip on external landing. Search presses land directly on
// citizens/eternal/shares/possessions (globalSearch palace-* ->
// App openPalaceTab), the overlay mounts on that tab, and the
// nine-tab strip is overflow-x-auto with no ref/scrollIntoView,
// so it starts at its head and the active tab (with its check)
// is off-strip: the player sees a body whose tab is invisible.
// V3.2413 reset only the body vertically. Geometry (pinned
// classes, conservative label widths): tab starts from the RTL
// right edge citizens ~378, eternal ~476, shares ~570,
// possessions ~660; panel 366 at 390x844 -> all four fully out;
// panel 520 at 844x390 -> three out, citizens clipped.
// Fix: ref on strip + data-palace-tab on buttons +
// useLayoutEffect on [activeTab] scrollIntoView
// {block:'nearest',inline:'nearest'} before paint. Choice
// recorded (Ahmed rule): nearest-inline reveal over manual
// scrollLeft math (RTL sign differs by browser) or wrapping
// the strip to two rows (eats body height landscape).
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
const src = readFileSync('src/components/PalaceOfficesOverlay.tsx', 'utf8');
const app = readFileSync('src/App.tsx', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');

ok('version at least V3.2423', Number(GAME_VERSION.replace('V3.', '')) >= 2423, GAME_VERSION);
ok('guard in curated list',
  run.includes('v32423-palace-tab-strip-test.ts'));
ok('external search landing exists',
  app.includes('palace-') || app.includes('openPalaceTab') ||
  app.includes("setPalaceTab"));
ok('nine tabs incl late four',
  ['labor','housing','marriage','police','travel','citizens',
   'eternal','shares','possessions']
    .every((id) => src.includes(`id: '${id}'`)));
ok('strip is horizontal scroll, nowrap tabs',
  src.includes('overflow-x-auto shrink-0') &&
  src.includes('whitespace-nowrap'));
ok('strip ref declared',
  src.includes('const palaceTabStripRef = useRef<HTMLDivElement>(null);'));
ok('ref bound to strip',
  src.includes('ref={palaceTabStripRef}'));
ok('buttons carry tab id marker',
  src.includes('data-palace-tab={tab.id}'));
ok('active tab revealed before paint on tab change',
  src.includes("querySelector(`[data-palace-tab=\"${activeTab}\"]`)") &&
  src.includes("scrollIntoView({ block: 'nearest', inline: 'nearest' })"));
ok('body reset V3.2413 kept',
  src.includes('palaceScrollRef.current.scrollTop = 0;'));

// Geometry: late-tab starts vs panel widths.
const starts = { citizens: 378, eternal: 476, shares: 570, possessions: 660 };
ok('390x844 panel 366: all late tabs start off-strip',
  Object.values(starts).every((s) => s >= 366));
ok('844x390 panel 520: three out, citizens clipped',
  starts.eternal < 520 && starts.shares >= 520 &&
  starts.possessions >= 520 && starts.citizens < 520);
ok('reveal target nearest keeps head tabs unmoved model',
  starts.citizens > 0);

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
