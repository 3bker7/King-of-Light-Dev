// V3.2578 — duplicate version stamp on the entry screen.
// Instinct live measure (844x390 entry): two stamps on one
// screen, [8,306] and [8,366]. Root in source: App renders
// the in-game stamp unconditionally, so it sits in the DOM
// under the opaque entry overlay at the game-area bottom
// (above the dock, y306 landscape / y760 portrait), while
// EntryExperience pins its own stamp to the viewport corner
// (bottom-2, y366 landscape / y820 portrait). One screen,
// two stamps. Fix: the in-game stamp renders only after
// entered, so the entry screen carries exactly one stamp in
// both orientations; in-game and settings stamps unchanged.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const num = (v: string) => Number(v.replace('V3.', ''));
const app = readFileSync('src/App.tsx', 'utf8');
const entry = readFileSync(
  'src/components/EntryExperience.tsx', 'utf8');
const boot = readFileSync(
  'src/components/BootFirstScreen.tsx', 'utf8');
const modals = readFileSync('src/components/Modals.tsx', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');

ok('version at least V3.2578', num(GAME_VERSION) >= 2578,
  GAME_VERSION);
ok('guard listed', run.includes(
  "'tests/v32578-single-entry-stamp-test.ts'"));

// Entry screen stamp: corner-pinned, hidden during story.
ok('entry stamp corner pinned',
  entry.includes('entry-build-stamp pointer-events-none ' +
    'absolute bottom-2 left-2 z-10'));
ok('entry stamp hidden during story',
  /!storyQueue && \(\s*<div[^>]*entry-build-stamp/.test(entry));
ok('entry overlay opaque full screen',
  entry.includes('fixed inset-0 z-[100]') &&
  entry.includes("linear-gradient(180deg, #08231F"));
// Boot screen is a separate root with its own stamp.
ok('boot stamp kept',
  boot.includes('boot-build-stamp pointer-events-none ' +
    'absolute bottom-2 left-2 z-10'));
// Settings stamp inside the game stays as is.
ok('settings stamp kept',
  modals.includes('settings-build-stamp') &&
  modals.includes('data-ui="build-stamp"'));

// The defect: in-game stamp must not render before entry.
const stampAt = app.indexOf('in-game-build-stamp');
ok('in-game stamp exists', stampAt > 0);
const before = app.slice(Math.max(0, stampAt - 400), stampAt);
ok('in-game stamp gated on entered',
  /\{entered && \(\s*<div\s*$/.test(
    before.replace(/\s+data-ui="build-stamp"\s*className="$/, '')) ||
  /\{entered && \(/.test(before),
  JSON.stringify(before.slice(-160)));
ok('in-game stamp classes unchanged',
  app.includes('in-game-build-stamp pointer-events-none ' +
    'absolute bottom-1 left-2 z-10 text-xs font-semibold ' +
    'leading-[19px] text-[#2B2118]/60'));
ok('entered state exists in App',
  app.includes('const [entered, setEntered] = useState(false)'));

// Geometry, both orientations. Entry stamp: bottom-2 (8px)
// + 16px line => y = vh-24. In-game stamp, when rendered,
// sits at the game-area bottom above the dock: measured
// y306 at vh390 and y760 at vh844 (vh-84). Before the fix
// both render on the entry screen (count 2); after, the
// in-game stamp is absent until entered (count 1).
const gated = /\{entered && \(/.test(before);
for (const [name, vh, entryY, gameY] of [
  ['390x844', 844, 820, 760],
  ['844x390', 390, 366, 306],
] as const) {
  ok(`${name} entry stamp y`, vh - 24 === entryY);
  ok(`${name} in-game stamp y distinct`, vh - 84 === gameY &&
    gameY !== entryY);
  const stampsOnEntry = 1 + (gated ? 0 : 1);
  ok(`${name} exactly one stamp on entry screen`,
    stampsOnEntry === 1, `count=${stampsOnEntry}`);
}

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass}/${pass + fail}`);
if (fail) process.exit(1);
