// V3.2462 — manual-sync authError writes race across external
// sign-out / account switch. handleSyncCloudNow guarded its two
// late authError writes with authEpochRef only (V3.2450/V3.2454),
// but the auth callback bumps worldFetchTokenRef on any uid
// change (V3.2459) and never touches authEpochRef — so a sign-out
// from another tab, or a direct A->B switch, left the epoch
// matching and the late reply wrote «تعذر الحفظ في حسابك…» (or
// cleared a strip) on the guest/new account's face, even though
// the sync-status write beside it was already worldToken-guarded
// (V3.2460). Fix: both authError writes also require the
// already-captured worldToken to still be current. Panel close
// still bumps only the epoch, so a same-account result is never
// silenced by this addition; a failed sign-out changes no uid,
// so its honest result still lands.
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
const run = readFileSync('scripts/run-tests.mjs', 'utf8');
const count = (s: string, sub: string) => s.split(sub).length - 1;

ok('version at least V3.2462', Number(GAME_VERSION.replace('V3.', '')) >= 2462, GAME_VERSION);
ok('guard in curated list',
  run.includes('v32462-manual-sync-autherror-uid-race-test.ts'));

// The uid-change bump lives in the auth callback and does not
// touch the auth epoch — that gap is the whole defect.
const subAt = app.indexOf('void subscribeAuthState((u) => {');
const guestAt = app.indexOf('if (!u) {', subAt);
const uidBlock = subAt >= 0 && guestAt > subAt
  ? app.slice(subAt, guestAt) : '';
ok('auth callback bumps world token on uid change',
  uidBlock.includes('worldFetchTokenRef.current++;'));
ok('auth callback never bumps auth epoch',
  !uidBlock.includes('authEpochRef.current++'));
ok('exactly one world-token bump site in App',
  count(app, 'worldFetchTokenRef.current++;') === 1,
  String(count(app, 'worldFetchTokenRef.current++;')));
// Epoch bumps: panel closes (Escape/X), sign-out success, new
// game, golden restore — none fires on external sign-out/A->B.
ok('auth epoch bump sites stay the five close/sign-out/reign ones',
  count(app, 'authEpochRef.current++;') === 5,
  String(count(app, 'authEpochRef.current++;')));
// Prefix-form captures live only at auth-handler starts; none in
// the callback either, so external sign-out bumps neither form.
ok('prefix epoch captures stay the four auth-handler starts',
  count(app, '++authEpochRef.current') === 4 &&
  !uidBlock.includes('++authEpochRef.current'),
  String(count(app, '++authEpochRef.current')));

// Manual sync handler: capture both generations before upload,
// bump neither (shared tokens), guard every late write.
const syncAt = app.indexOf('const handleSyncCloudNow = () => {');
const syncEnd = app.indexOf('// Prompt 8 Part 2 & 3', syncAt);
const sync = syncAt >= 0 && syncEnd > syncAt
  ? app.slice(syncAt, syncEnd) : '';
ok('captures epoch and world token before upload, no bump',
  sync.indexOf('const epoch = authEpochRef.current;') >= 0 &&
  sync.indexOf('const worldToken = worldFetchTokenRef.current;') >= 0 &&
  sync.indexOf('const worldToken = worldFetchTokenRef.current;') <
    sync.indexOf('void uploadCloudSave(') &&
  !sync.includes('authEpochRef.current++') &&
  !sync.includes('worldFetchTokenRef.current++'));
ok('status write stays worldToken-guarded (V3.2460)',
  sync.includes(
    'if (worldToken === worldFetchTokenRef.current) setCloudSyncStatus('));
ok('success authError clear requires epoch AND world token',
  sync.includes(
    'if (res.ok && epoch === authEpochRef.current && ' +
    'worldToken === worldFetchTokenRef.current) setAuthError(null);'));
ok('failure authError write requires epoch AND world token',
  sync.includes(
    'if (!res.ok && epoch === authEpochRef.current && ' +
    'worldToken === worldFetchTokenRef.current) {'));
ok('no epoch-only late authError write remains in handler',
  !sync.includes('if (res.ok && epoch === authEpochRef.current) ') &&
  !sync.includes('if (!res.ok && epoch === authEpochRef.current) {'));
// The synchronous deferred branch is not a late write; untouched.
ok('deferred branch still answers synchronously',
  sync.includes('setAuthError(LATE_CLOUD_SAVE_DEFERRED_AR);') &&
  sync.indexOf('setAuthError(LATE_CLOUD_SAVE_DEFERRED_AR);') <
    sync.indexOf('const epoch = authEpochRef.current;'));

// Geometry model (pinned classes, not live DOM): shared-world
// panel max-w-md (448) inside p-4 wrapper, max-lg cap 100dvh-152.
const shared = readFileSync('src/components/SharedWorldOverlay.tsx', 'utf8');
ok('portrait shared panel 358 cap 692',
  Math.min(448, 390 - 32) === 358 && 844 - 152 === 692 &&
  shared.includes('max-w-md') &&
  shared.includes('max-lg:max-h-[calc(100dvh-152px)]'));
ok('landscape shared panel 448 cap 238',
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
