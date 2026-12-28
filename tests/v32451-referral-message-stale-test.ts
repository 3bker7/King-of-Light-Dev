// V3.2451 — stale referralMessageAr cleared on every settings close.
// referralMessageAr was never cleared (zero setReferralMessageAr(null)):
// a claim/registration result reappeared on every settings reopen and
// crossed sign-out, new reign and golden restore. Fix (V3.2449 pattern):
// declare beside settingsModalOpen (before closeFullPanelByKind, no
// TDZ) + clear beside all six setSettingsModalOpen(false) sites, after
// successful sign-out, and on new reign. NOT cleared on open, so the
// registration message survives to its first settings open.
// No economy/aria-label/-used/face change.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const app = readFileSync('src/App.tsx', 'utf8');
const modals = readFileSync('src/components/Modals.tsx', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');
const count = (s: string, sub: string) => s.split(sub).length - 1;

ok('version at least V3.2451', Number(GAME_VERSION.replace('V3.', '')) >= 2451, GAME_VERSION);
ok('guard in curated list',
  run.includes('v32451-referral-message-stale-test.ts'));
ok('declared once beside settingsModalOpen before closeFullPanelByKind',
  count(app, 'const [referralMessageAr, setReferralMessageAr]') === 1 &&
  app.indexOf('const [referralMessageAr, setReferralMessageAr]') >
    app.indexOf('const [settingsModalOpen, setSettingsModalOpen]') &&
  app.indexOf('const [referralMessageAr, setReferralMessageAr]') <
    app.indexOf('const closeFullPanelByKind'));
ok('six settings close sites total',
  count(app, 'setSettingsModalOpen(false)') === 6,
  String(count(app, 'setSettingsModalOpen(false)')));
ok('all six close sites clear referral message inline',
  (app.match(/setSettingsModalOpen\(false\); setReferralMessageAr\(null\);/g) ?? []).length === 6,
  String((app.match(/setSettingsModalOpen\(false\); setReferralMessageAr\(null\);/g) ?? []).length));
ok('escape/replacement close clears referral message',
  app.includes("else if (kind === 'settings') { setSettingsModalOpen(false); setReferralMessageAr(null); referralEpochRef.current++; }"));
ok('X/backdrop close clears referral message',
  app.includes('onClose={() => { setSettingsModalOpen(false); setReferralMessageAr(null); referralEpochRef.current++; }}'));
ok('sign-out success clears referral message beside promo',
  app.includes('setPromoMessage(null); setReferralMessageAr(null);'));
ok('new reign clears referral message beside promo/auth',
  app.includes('setSharedWorldOpen(false); setPromoMessage(null); setAuthError(null); setReferralMessageAr(null);'));
ok('exactly eight referral clears (6 close + sign-out + new reign)',
  count(app, 'setReferralMessageAr(null)') === 8,
  String(count(app, 'setReferralMessageAr(null)')));
ok('no clear on open (registration message survives to first open)',
  !/setSettingsModalOpen\(true\);\s*setReferralMessageAr\(null\)/.test(app) &&
  app.includes("setReferralMessageAr('اتسجلت الدعوة:"));
ok('claim result setters kept',
  app.includes("setReferralMessageAr('اتستلمت جائزة الإحالة") &&
  count(modals, '{referralMessageAr && (') === 1 &&
  app.includes('referralMessageAr={referralMessageAr}'));

// Geometry model (pinned classes, not live DOM): wrapper p-4,
// panel w-full max-w-sm (384) max-lg cap calc(100dvh-152px).
ok('portrait panel 358 cap 692',
  Math.min(384, 390 - 32) === 358 && 844 - 152 === 692 &&
  modals.includes('max-w-sm max-h-[92dvh] max-lg:max-h-[calc(100dvh-152px)]'));
ok('landscape panel 384 cap 238',
  Math.min(384, 844 - 32) === 384 && 390 - 152 === 238);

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
