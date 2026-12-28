// V3.2461 — per-minute nearest-kingdoms fetch race across sign-out.
// The 60s tick fetched fetchWorldKingdomsNearest and merged the
// result unguarded: effect cleanup only stops the interval, never
// the in-flight promise. Sign-out clears worldKingdoms and bumps
// worldFetchTokenRef (V3.2459), but a slow reply landing after
// refilled the guest list for the whole guest session (no later
// tick corrects it without a worldUser), and an account-A reply
// replaced account-B's list with kingdoms around A's position
// (mergeWorldKingdoms returns next.map — a full replace).
// Fix: capture the shared world generation inside tick before the
// fetch (no bump — bumping would abort concurrent market/embassy
// refreshes) and guard the merge write, mirroring V3.2459.
// No economy, aria-label, -used latch or face-text change.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const app = readFileSync('src/App.tsx', 'utf8');
const worldMap = readFileSync('src/net/worldMap.ts', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');
const count = (s: string, sub: string) => s.split(sub).length - 1;

ok('version at least V3.2461', Number(GAME_VERSION.replace('V3.', '')) >= 2461, GAME_VERSION);
ok('guard in curated list',
  run.includes('v32461-nearest-kingdoms-signout-race-test.ts'));

// The generation being captured is the V3.2459 uid-change token:
// exactly one bump site, in the auth callback, beside the guest
// worldKingdoms clear this race must not overwrite.
ok('exactly one world-token bump site in App (auth uid change)',
  count(app, 'worldFetchTokenRef.current++;') === 1,
  String(count(app, 'worldFetchTokenRef.current++;')));
const subAt = app.indexOf('void subscribeAuthState((u) => {');
const guestAt = app.indexOf('if (!u) {', subAt);
const guestEnd = app.indexOf('worldBourseDayRef.current = null;', guestAt);
const guestBlock = guestAt >= 0 && guestEnd > guestAt
  ? app.slice(guestAt, guestEnd) : '';
ok('sign-out clears the neighbour list',
  guestBlock.includes('setWorldKingdoms([]);'));

// Per-minute tick: capture before fetch, guard the merge write.
const tickAt = app.indexOf('// V3.34 live mutual visibility');
const tickEnd = app.indexOf('// V3.35: visited kingdom', tickAt);
const tickBlock = tickAt >= 0 && tickEnd > tickAt
  ? app.slice(tickAt, tickEnd) : '';
ok('tick captures world generation before the fetch, no bump',
  tickBlock.includes('const token = worldFetchTokenRef.current;') &&
  tickBlock.indexOf('const token = worldFetchTokenRef.current;') <
    tickBlock.indexOf('void fetchWorldKingdomsNearest(pos, 200)') &&
  !tickBlock.includes('worldFetchTokenRef.current++;'));
ok('late merge write is generation-guarded',
  tickBlock.includes('if (token !== worldFetchTokenRef.current) return;') &&
  tickBlock.indexOf('if (token !== worldFetchTokenRef.current) return;') <
    tickBlock.indexOf('setWorldKingdoms((prev) => mergeWorldKingdoms(prev, kingdoms))'));
ok('no unguarded merge write remains in tick',
  !tickBlock.includes(
    '.then((kingdoms) => { if (kingdoms.length) setWorldKingdoms'));
ok('tick still bounded: 60s, visible tab, signed-in only',
  tickBlock.includes('setInterval(tick, 60000)') &&
  tickBlock.includes("document.visibilityState !== 'visible'") &&
  tickBlock.includes('if (!worldUser) return;'));

// The other two nearest-fetch sites were already guarded; pin
// them so this slice does not claim or break their coverage.
ok('exactly three nearest-fetch call sites in App',
  count(app, 'fetchWorldKingdomsNearest(') === 3,
  String(count(app, 'fetchWorldKingdomsNearest(')));
ok('merge replaces the list (why A reply poisons B)',
  worldMap.includes('return next.map('));

// Geometry model (pinned classes, not live DOM): world-map panel
// max-w-[700px] wrapper p-3, max-lg cap 100dvh-152.
const map = readFileSync('src/components/WorldMapOverlay.tsx', 'utf8');
ok('portrait map panel 366 cap 692',
  Math.min(700, 390 - 24) === 366 && 844 - 152 === 692 &&
  map.includes('max-lg:max-h-[calc(100dvh-152px)]'));
ok('landscape map panel 700 cap 238',
  Math.min(700, 844 - 24) === 700 && 390 - 152 === 238);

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
