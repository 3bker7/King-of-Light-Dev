// V3.2701 — entry slowness only: phased save init
// overlaps the App chunk instead of waiting for it.
// Proven source cause at V3.2700: App.tsx statically
// imported initializeGame for a fallback mount that
// never happens (main.tsx is the only mount and always
// passes bootInit), so the App chunk waited on the
// initializeGame chunk and app-import/init-import
// timings were not independent; and main awaited
// Promise.all([appImport, initImport]) before starting
// initializeGamePhased, although phased init depends
// only on the save loader + gameState, never on App.
// Fix smallest: bootInit becomes a required prop, the
// static value import becomes type-only, and phased
// init starts the moment initImport resolves, in
// parallel with the App import. Slow notice, hard cap,
// stall watchdog, failure/retry, progress units and
// auth warm position are preserved; the early-init
// promise carries a catch branch so an App-import
// failure first can never leave an unhandled rejection,
// and init still starts exactly once per page load.
// No movement, GPU, economy, save-format or
// player-text change.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
import {
  awaitBootImport,
  awaitBootInit,
} from '../src/components/bootMilestone';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const num = (v: string) => Number(v.replace('V3.', ''));

ok('version at least V3.2701', num(GAME_VERSION) >= 2701,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes("'tests/v32701-boot-init-parallel-test.ts'"));

const app = readFileSync('src/App.tsx', 'utf8');
const main = readFileSync('src/main.tsx', 'utf8');

ok('App has no static initializeGame value import',
  !/import\s*\{[^}]*\binitializeGame\b[^}]*\}\s*from\s*'\.\/game\/initializeGame'/
    .test(app.replace(/import type[^;]*;/g, '')));
ok('App keeps InitializedGame as type-only import',
  app.includes(
    "import type { InitializedGame } from './game/initializeGame';"));
ok('bootInit is a required prop, no sync fallback',
  app.includes(
    'export default function App({ bootInit }: { bootInit: InitializedGame })')
  && !app.includes('bootInit ?? initializeGame()')
  && app.includes('initRef.current = bootInit;'));
ok('main is the mount and always passes bootInit',
  main.includes('root.render(<App bootInit={bootInit} />);'));

const attachAt = main.indexOf('const bootInitPromise = initImport.then(');
const importAwaitAt = main.indexOf('await awaitBootImport(');
const warmAt = main.indexOf('warmFirebaseAuthServices();');
const bootInitAwaitAt = main.indexOf(
  'const bootInit = await bootInitPromise;');
ok('phased init attaches to initImport before import await',
  attachAt >= 0 && importAwaitAt > attachAt);
ok('phased init runs under the stall watchdog exactly once',
  (main.match(/initializeGamePhased\(/g) || []).length === 1
  && main.indexOf('awaitBootInit(', attachAt) > attachAt
  && main.indexOf('awaitBootInit(', attachAt) < importAwaitAt
  && main.includes('BOOT_TIMEOUT_MS,'));
ok('early-init rejection can never go unhandled',
  main.includes('void bootInitPromise.catch(() => {});'));
ok('imports still settle in one capped Promise.all',
  main.includes('Promise.all([appImport, initImport])')
  && main.includes('BOOT_SLOW_NOTICE_MS,')
  && main.includes('BOOT_HARD_TIMEOUT_MS,'));
ok('slow notice latches across phase paints',
  main.includes('let bootSlow = false;')
  && main.includes('bootSlow = true;'));
ok('auth warm before imports, never awaited (V3.2735)',
  warmAt >= 0 && warmAt < importAwaitAt && bootInitAwaitAt > warmAt
  && !main.includes('await warmFirebaseAuthServices'));
ok('failure and retry law unchanged',
  main.includes(
    "failPendingBootUnits(['app', 'save-read', 'save']);")
  && main.includes('if (!autoRetryOnce()) scheduleSlowRetry();')
  && main.indexOf("sessionStorage.removeItem(key)")
    > main.indexOf('root.render(<App'));
ok('gameState chunk joined the preload closure',
  readFileSync('scripts/entry-module-preload.mjs', 'utf8')
    .includes('gameState-[^/]+'));
ok('save phase units still recorded from phased init',
  main.includes("recordBootUnitStart('save-read');")
  && main.includes('recordBootUnitSettle(phase, \'ready\');'));

// Behavioural composition with the real helpers, mirroring
// main: init starts when its chunk lands while the App
// chunk is still pending; entry waits for both.
function deferred<T>() {
  let resolve!: (v: T) => void;
  let reject!: (e: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res; reject = rej;
  });
  return { promise, resolve, reject };
}
const tick = () => new Promise((r) => setTimeout(r, 0));

async function composed() {
  const events: string[] = [];
  const appChunk = deferred<string>();
  const initChunk = deferred<() => Promise<string>>();
  const bootInitPromise = initChunk.promise.then((phased) =>
    awaitBootInit(() => {
      events.push('init-start');
      return phased();
    }, 5000));
  void bootInitPromise.catch(() => {});
  const imports = awaitBootImport(
    Promise.all([appChunk.promise, initChunk.promise]),
    8000, () => events.push('slow'), 45000);
  initChunk.resolve(async () => {
    events.push('init-done');
    return 'state';
  });
  await tick(); await tick();
  ok('init runs while App chunk still pending',
    events.join(',') === 'init-start,init-done', events.join(','));
  appChunk.resolve('App');
  const [[appName]] = await Promise.all([imports]);
  const bootInit = await bootInitPromise;
  ok('entry still waits for both App and init',
    appName === 'App' && bootInit === 'state');

  // App import fails first, init rejects later: the catch
  // branch keeps it handled, failure surfaces once.
  let unhandled = 0;
  const onUnhandled = () => { unhandled++; };
  process.on('unhandledRejection', onUnhandled);
  const appChunk2 = deferred<string>();
  const initChunk2 = deferred<() => Promise<string>>();
  const bootInitPromise2 = initChunk2.promise.then((phased) =>
    awaitBootInit(() => phased(), 5000));
  void bootInitPromise2.catch(() => {});
  let surfaced = '';
  const imports2 = awaitBootImport(
    Promise.all([appChunk2.promise, initChunk2.promise]),
    8000, undefined, 45000);
  appChunk2.reject(new Error('app-chunk-gone'));
  try { await imports2; } catch (e) { surfaced = String(e); }
  initChunk2.resolve(async () => { throw new Error('init-broke'); });
  await tick(); await tick(); await tick();
  process.off('unhandledRejection', onUnhandled);
  ok('App failure surfaces, late init rejection handled',
    surfaced.includes('app-chunk-gone') && unhandled === 0,
    `${surfaced} unhandled=${unhandled}`);
}
await composed();

// 60-tick simulation: boot order must not touch the game.
let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) {
  sim = gameReducer(sim, { type: 'TICK' } as any);
}
ok('60-tick simulation runs', sim && typeof sim.gold === 'number');

console.log(`\n${pass}/${pass + fail} passed`);
if (fail) process.exit(1);
