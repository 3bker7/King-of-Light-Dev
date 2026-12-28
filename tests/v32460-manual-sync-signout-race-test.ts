// V3.2460 — manual cloud-sync status race across sign-out.
// Pressing «حفظ الآن» then signing out is an ordinary UI path:
// the sign-out door is not disabled by the pending manual sync.
// The auth callback already returns the face to local-only and
// bumps worldFetchTokenRef on any uid change (V3.2459), but the
// late upload result wrote setCloudSyncStatus unguarded while its
// authError neighbour was epoch-guarded — so the guest could see
// green «محفوظة» or red «تعذر الحفظ في حسابك» instead of
// «محفوظة على جهازك بس» in the shared-world header and TopBar dot.
// Fix: capture the world-fetch generation beside the auth epoch
// and guard only that one late status write. No economy,
// aria-label, -used latch or face-text change.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const app = readFileSync('src/App.tsx', 'utf8');
const shared = readFileSync('src/components/SharedWorldOverlay.tsx', 'utf8');
const topbar = readFileSync('src/components/TopBar.tsx', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');
const count = (s: string, sub: string) => s.split(sub).length - 1;

ok('version at least V3.2460', Number(GAME_VERSION.replace('V3.', '')) >= 2460, GAME_VERSION);
ok('guard in curated list',
  run.includes('v32460-manual-sync-signout-race-test.ts'));

// The generation being captured is the V3.2459 uid-change token:
// exactly one bump site, in the auth callback, beside the guest
// local-only face this race must not overwrite.
ok('exactly one world-token bump site in App (auth uid change)',
  count(app, 'worldFetchTokenRef.current++;') === 1,
  String(count(app, 'worldFetchTokenRef.current++;')));
const subAt = app.indexOf('void subscribeAuthState((u) => {');
const guestAt = app.indexOf('if (!u) {', subAt);
const guestEnd = app.indexOf('worldBourseDayRef.current = null;', guestAt);
const guestBlock = guestAt >= 0 && guestEnd > guestAt
  ? app.slice(guestAt, guestEnd) : '';
ok('sign-out face is local-only',
  guestBlock.includes("setCloudSyncStatus('local-only');"));

// Manual sync handler: capture beside the auth epoch, guard only
// the late status write; authError keeps its own epoch guard.
const hAt = app.indexOf('const handleSyncCloudNow = () => {');
const hEnd = app.indexOf('// Prompt 8 Part 2 & 3', hAt);
const hBlock = hAt >= 0 && hEnd > hAt ? app.slice(hAt, hEnd) : '';
ok('manual sync captures world generation beside auth epoch',
  hBlock.includes(
    'const epoch = authEpochRef.current;') &&
  hBlock.includes(
    'const worldToken = worldFetchTokenRef.current;') &&
  hBlock.indexOf('const worldToken = worldFetchTokenRef.current;') <
    hBlock.indexOf('void uploadCloudSave(worldUser.uid'));
ok('late manual-sync status write is generation-guarded',
  hBlock.includes(
    "if (worldToken === worldFetchTokenRef.current) setCloudSyncStatus(res.ok ? 'synced' : 'failed');"));
ok('no unguarded late status write remains in handler',
  !hBlock.includes(
    "\n      setCloudSyncStatus(res.ok ? 'synced' : 'failed');"));
ok('authError neighbour keeps epoch guard',
  hBlock.includes(
    'if (res.ok && epoch === authEpochRef.current && worldToken === worldFetchTokenRef.current) setAuthError(null);') &&
  hBlock.includes(
    'if (!res.ok && epoch === authEpochRef.current && worldToken === worldFetchTokenRef.current) {'));
ok('pending face still set before upload',
  hBlock.indexOf("setCloudSyncStatus('pending');") >= 0 &&
  hBlock.indexOf("setCloudSyncStatus('pending');") <
    hBlock.indexOf('void uploadCloudSave(worldUser.uid'));
ok('deferred-save refusal face unchanged',
  hBlock.includes('lateCloudDeferredUidRef.current === worldUser.uid') &&
  hBlock.includes("setCloudSyncStatus('failed');") &&
  hBlock.includes('setAuthError(LATE_CLOUD_SAVE_DEFERRED_AR);'));

// The lying faces are real: shared-world header label + TopBar dot.
ok('shared header names local-only honestly',
  shared.includes("'local-only': { labelAr: 'محفوظة على جهازك بس'") &&
  shared.includes("synced: { labelAr: 'محفوظة'") &&
  shared.includes("failed: { labelAr: 'تعذر الحفظ في حسابك'"));
ok('topbar dot reads the same status',
  topbar.includes("cloudSyncStatus === 'synced'") &&
  topbar.includes("cloudSyncStatus === 'failed'"));

// Geometry model (pinned classes, not live DOM): wrapper p-4,
// panel max-w-md, max-lg cap 100dvh-152.
ok('portrait panel 358 cap 692',
  Math.min(448, 390 - 32) === 358 && 844 - 152 === 692 &&
  shared.includes('max-w-md') &&
  shared.includes('max-lg:max-h-[calc(100dvh-152px)]'));
ok('landscape panel 448 cap 238',
  Math.min(448, 844 - 32) === 448 && 390 - 152 === 238);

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
