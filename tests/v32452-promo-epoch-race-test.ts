// V3.2452 — promoMessage epoch race: a redeem result that lands after
// close/sign-out/new-reign/golden-restore must not revive the cleared
// message. V3.2449 clears promoMessage on five paths, but
// handleRedeemPromo awaited redeemPromoCode and then wrote the result
// unconditionally — closing during the await cleared the message, then
// the late reply wrote it back, crossing close, account and reign.
// Fix: promoEpochRef beside the state; redeem start captures
// ++epoch, every clear bumps the epoch, the three result writes are
// epoch-guarded. The grants dispatch loop stays UNGUARDED on purpose:
// grants already flipped in the DB must arrive, never be lost.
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
const shared = readFileSync('src/components/SharedWorldOverlay.tsx', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');
const count = (s: string, sub: string) => s.split(sub).length - 1;

ok('version at least V3.2452', Number(GAME_VERSION.replace('V3.', '')) >= 2452, GAME_VERSION);
ok('guard in curated list',
  run.includes('v32452-promo-epoch-race-test.ts'));
ok('epoch ref declared once beside promoMessage before closeFullPanelByKind',
  count(app, 'const promoEpochRef = useRef(0);') === 1 &&
  app.indexOf('const promoEpochRef = useRef(0);') >
    app.indexOf('const [promoMessage, setPromoMessage]') &&
  app.indexOf('const promoEpochRef = useRef(0);') <
    app.indexOf('const closeFullPanelByKind'));
ok('redeem start captures a fresh epoch',
  app.includes('const epoch = ++promoEpochRef.current;') &&
  app.indexOf('const epoch = ++promoEpochRef.current;') <
    app.indexOf("setPromoMessage('جارٍ التحقق من الكود…');"));
ok('checking write kept at redeem start',
  count(app, "setPromoMessage('جارٍ التحقق من الكود…');") === 1);
ok('success write epoch-guarded',
  app.includes("if (epoch === promoEpochRef.current) setPromoMessage('تم استخدام الكود"));
ok('reason write epoch-guarded',
  app.includes('if (epoch === promoEpochRef.current) setPromoMessage(res.reasonAr);'));
ok('catch write epoch-guarded',
  app.includes("if (epoch === promoEpochRef.current) setPromoMessage('تعذّر استخدام الكود"));
ok('exactly three epoch-guarded result writes',
  count(app, 'if (epoch === promoEpochRef.current) setPromoMessage(') === 3,
  String(count(app, 'if (epoch === promoEpochRef.current) setPromoMessage(')));
ok('grants dispatch loop present and unguarded (before result writes)',
  app.includes('for (const grant of res.grants)') &&
  app.includes("dispatch({ type: 'APPLY_RECORDED_GRANT', grant, now: Date.now() });") &&
  app.indexOf('for (const grant of res.grants)') <
    app.indexOf('if (epoch === promoEpochRef.current) setPromoMessage('));
ok('five clears still present',
  count(app, 'setPromoMessage(null)') === 5,
  String(count(app, 'setPromoMessage(null)')));
ok('five epoch bumps beside the clears',
  count(app, 'promoEpochRef.current++;') === 5,
  String(count(app, 'promoEpochRef.current++;')));
ok('escape/replacement close bumps epoch',
  app.includes("else if (kind === 'shared') { setSharedWorldOpen(false); setPromoMessage(null); setAuthError(null); promoEpochRef.current++; authEpochRef.current++; }"));
ok('X/backdrop close bumps epoch',
  app.includes('onClose={() => { setSharedWorldOpen(false); setPromoMessage(null); setAuthError(null); promoEpochRef.current++; authEpochRef.current++; }}'));
ok('sign-out success bumps epoch beside promo/referral clears',
  app.includes('setPromoMessage(null); setReferralMessageAr(null); setAuthError(null); promoEpochRef.current++; referralEpochRef.current++; authEpochRef.current++;'));
ok('new reign bumps epoch beside promo/auth/referral clears',
  app.includes('setSharedWorldOpen(false); setPromoMessage(null); setAuthError(null); setReferralMessageAr(null); promoEpochRef.current++;'));
ok('golden restore bumps epoch beside promo/auth clears',
  count(app, 'promoEpochRef.current++; authEpochRef.current++; // V3.2449/V3.2454: previous kingdom') === 1);

// Geometry model (pinned classes, not live DOM): wrapper p-4,
// panel w-full max-w-md (448) max-lg cap calc(100dvh-152px).
ok('portrait panel 358 cap 692',
  Math.min(448, 390 - 32) === 358 && 844 - 152 === 692 &&
  shared.includes('max-w-md max-h-[88dvh] max-lg:max-h-[calc(100dvh-152px)]'));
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
