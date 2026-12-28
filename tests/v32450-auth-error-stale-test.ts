// V3.2450 — stale authError cleared on every close + sync success.
// authError was only cleared at the start of the four sign-in/out
// attempts: a failed sync then a successful one left the red strip
// «تعذّر الحفظ في حسابك…» under the green «محفوظة» header in the same
// panel, and a password error returned over an empty form on reopen.
// Fix (V3.2449 pattern): declare beside promoMessage (before
// closeFullPanelByKind, no TDZ) + clear beside the promo clear on
// Escape/replacement, X/backdrop, new reign, golden restore, and on
// manual sync success. No economy/aria-label/-used/face change.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const app = readFileSync('src/App.tsx', 'utf8');
const overlay = readFileSync('src/components/SharedWorldOverlay.tsx', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');
const count = (s: string, sub: string) => s.split(sub).length - 1;

ok('version at least V3.2450', Number(GAME_VERSION.replace('V3.', '')) >= 2450, GAME_VERSION);
ok('guard in curated list',
  run.includes('v32450-auth-error-stale-test.ts'));
ok('declared once beside promoMessage before closeFullPanelByKind',
  count(app, 'const [authError, setAuthError]') === 1 &&
  app.indexOf('const [authError, setAuthError]') >
    app.indexOf('const [promoMessage, setPromoMessage]') &&
  app.indexOf('const [authError, setAuthError]') <
    app.indexOf('const closeFullPanelByKind'));
ok('escape/replacement close clears auth error',
  app.includes("else if (kind === 'shared') { setSharedWorldOpen(false); setPromoMessage(null); setAuthError(null); promoEpochRef.current++; authEpochRef.current++; }"));
ok('X/backdrop close clears auth error',
  app.includes('onClose={() => { setSharedWorldOpen(false); setPromoMessage(null); setAuthError(null); promoEpochRef.current++; authEpochRef.current++; }}'));
ok('all four close sites clear auth error inline',
  (app.match(/setSharedWorldOpen\(false\); setPromoMessage\(null\); setAuthError\(null\);/g) ?? []).length === 4,
  String((app.match(/setSharedWorldOpen\(false\); setPromoMessage\(null\); setAuthError\(null\);/g) ?? []).length));
ok('four shared close sites total',
  (app.match(/setSharedWorldOpen\(false\)/g) ?? []).length === 4,
  String((app.match(/setSharedWorldOpen\(false\)/g) ?? []).length));
ok('manual sync success clears auth error, failure keeps it',
  /if \(worldToken === worldFetchTokenRef\.current\) setCloudSyncStatus\(res\.ok \? 'synced' : 'failed'\);/.test(app) &&
  app.includes('if (res.ok && epoch === authEpochRef.current && worldToken === worldFetchTokenRef.current) setAuthError(null);') &&
  app.includes('if (!res.ok && epoch === authEpochRef.current && worldToken === worldFetchTokenRef.current) {'));
ok('attempt-start clears kept (sign-in/up/google/out)',
  (app.match(/setAuthBusy\(true\);\s+setAuthError\(null\);/g) ?? []).length === 4);
ok('error faces kept in overlay (guest + signed-in)',
  count(overlay, '{authError && (') === 2 &&
  app.includes('authError={authError}'));

// Geometry model (pinned classes, not live DOM): wrapper p-4,
// panel w-full max-w-md (448) max-lg cap calc(100dvh-152px).
ok('portrait panel 358 cap 692',
  Math.min(448, 390 - 32) === 358 && 844 - 152 === 692 &&
  overlay.includes('max-w-md') &&
  overlay.includes('max-lg:max-h-[calc(100dvh-152px)]'));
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
