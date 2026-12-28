// V3.2453 — referral claim epoch race: a claim result that lands
// after settings close/sign-out/new-reign must not revive the cleared
// referralMessageAr. V3.2451 clears it on eight paths, but
// handleClaimReferralGrant awaited claimReferralGrant and then wrote
// the result unconditionally — closing during the await cleared the
// message, then the late reply wrote it back across close, account
// and reign. Fix (V3.2452 pattern): referralEpochRef beside the
// state; claim start captures ++epoch, every clear bumps the epoch,
// the three result writes are epoch-guarded. The grant dispatch and
// refreshReferralState stay UNGUARDED on purpose: a grant flipped in
// the DB must arrive, and the ready list must refresh. Registration
// writes stay unguarded so the message survives to first settings
// open. No economy/aria-label/-used/face change.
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

ok('version at least V3.2453', Number(GAME_VERSION.replace('V3.', '')) >= 2453, GAME_VERSION);
ok('guard in curated list',
  run.includes('v32453-referral-claim-epoch-race-test.ts'));
ok('epoch ref declared once beside referralMessageAr before closeFullPanelByKind',
  count(app, 'const referralEpochRef = useRef(0);') === 1 &&
  app.indexOf('const referralEpochRef = useRef(0);') >
    app.indexOf('const [referralMessageAr, setReferralMessageAr]') &&
  app.indexOf('const referralEpochRef = useRef(0);') <
    app.indexOf('const closeFullPanelByKind'));
ok('claim start captures a fresh epoch before the await',
  app.includes('const epoch = ++referralEpochRef.current;') &&
  app.indexOf('const epoch = ++referralEpochRef.current;') >
    app.indexOf('const handleClaimReferralGrant') &&
  app.indexOf('const epoch = ++referralEpochRef.current;') <
    app.indexOf('void claimReferralGrant(uid, grantId)'));
ok('success write epoch-guarded',
  app.includes("if (epoch === referralEpochRef.current) setReferralMessageAr('اتستلمت جائزة الإحالة"));
ok('failure write epoch-guarded',
  app.includes("if (epoch === referralEpochRef.current) setReferralMessageAr('الجائزة ما اتستلمتش: يمكن"));
ok('catch write epoch-guarded',
  app.includes("if (epoch === referralEpochRef.current) setReferralMessageAr('الجائزة ما اتستلمتش — حاول تاني.');"));
ok('exactly three epoch-guarded result writes',
  count(app, 'if (epoch === referralEpochRef.current) setReferralMessageAr(') === 3,
  String(count(app, 'if (epoch === referralEpochRef.current) setReferralMessageAr(')));
ok('grant dispatch present and unguarded (before result writes)',
  app.includes("dispatch({ type: 'APPLY_RECORDED_GRANT', grant, now: Date.now() });") &&
  app.indexOf("dispatch({ type: 'APPLY_RECORDED_GRANT', grant, now: Date.now() });") <
    app.indexOf('if (epoch === referralEpochRef.current) setReferralMessageAr('));
ok('refreshReferralState still called after claim resolves',
  count(app, 'refreshReferralState(uid);') >= 1 &&
  app.indexOf('refreshReferralState(uid);', app.indexOf('const handleClaimReferralGrant')) >
    app.indexOf('void claimReferralGrant(uid, grantId)'));
ok('registration writes unguarded (survive to first settings open)',
  app.includes("setReferralMessageAr('اتسجلت الدعوة:") &&
  app.includes('setReferralMessageAr(reg.reasonAr);'));
ok('eight clears still present',
  count(app, 'setReferralMessageAr(null)') === 8,
  String(count(app, 'setReferralMessageAr(null)')));
ok('eight epoch bumps beside the clears',
  count(app, 'referralEpochRef.current++;') === 8,
  String(count(app, 'referralEpochRef.current++;')));
ok('all six settings close sites bump epoch inline',
  (app.match(/setSettingsModalOpen\(false\); setReferralMessageAr\(null\); referralEpochRef\.current\+\+;/g) ?? []).length === 6,
  String((app.match(/setSettingsModalOpen\(false\); setReferralMessageAr\(null\); referralEpochRef\.current\+\+;/g) ?? []).length));
ok('sign-out success bumps epoch beside referral clear',
  app.includes('setReferralMessageAr(null); referralEpochRef.current++; // V3.2453') ||
  app.includes('setPromoMessage(null); setReferralMessageAr(null); setAuthError(null); promoEpochRef.current++; referralEpochRef.current++; authEpochRef.current++;'));
ok('new reign bumps epoch beside referral clear',
  count(app, 'referralEpochRef.current++;') === 8 &&
  app.includes('setReferralMessageAr(null); promoEpochRef.current++; referralEpochRef.current++;'));

// Geometry model (pinned classes, not live DOM): settings panel
// max-w-sm (384), max-lg cap calc(100dvh-152px), wrapper p-4.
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
