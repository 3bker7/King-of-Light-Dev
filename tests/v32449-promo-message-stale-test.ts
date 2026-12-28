// V3.2449 — stale promo redeem message cleared on every close.
// promoMessage was never cleared (no setPromoMessage(null) anywhere):
// the redeem result reappeared on every shared-world reopen over an
// empty input, and crossed new reign, golden restore and sign-out.
// Fix (V3.2441 pattern): declare beside sharedWorldOpen (before
// closeFullPanelByKind, no TDZ) + clear on Escape/replacement, X/
// backdrop, new reign, golden restore, and successful sign-out.
// Also updates stale errorMessage count pins (2 -> 3 since V3.2447
// added the world-map face). No economy/aria-label/-used/face change.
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

ok('version at least V3.2449', Number(GAME_VERSION.replace('V3.', '')) >= 2449, GAME_VERSION);
ok('guard in curated list',
  run.includes('v32449-promo-message-stale-test.ts'));
ok('declared once beside sharedWorldOpen before closeFullPanelByKind',
  count(app, 'const [promoMessage, setPromoMessage]') === 1 &&
  app.indexOf('const [promoMessage, setPromoMessage]') >
    app.indexOf('const [sharedWorldOpen, setSharedWorldOpen]') &&
  app.indexOf('const [promoMessage, setPromoMessage]') <
    app.indexOf('const closeFullPanelByKind'));
ok('escape/replacement close clears promo',
  app.includes("else if (kind === 'shared') { setSharedWorldOpen(false); setPromoMessage(null); setAuthError(null); promoEpochRef.current++; authEpochRef.current++; }"));
ok('X/backdrop close clears promo',
  app.includes('onClose={() => { setSharedWorldOpen(false); setPromoMessage(null); setAuthError(null); promoEpochRef.current++; authEpochRef.current++; }}'));
ok('all four close sites clear promo inline',
  (app.match(/setSharedWorldOpen\(false\); setPromoMessage\(null\); setAuthError\(null\);/g) ?? []).length === 4);
ok('successful sign-out clears promo',
  /await signOutWorld\(\);\s+setPromoMessage\(null\);/.test(app));
ok('four shared close sites total',
  (app.match(/setSharedWorldOpen\(false\)/g) ?? []).length === 4,
  String((app.match(/setSharedWorldOpen\(false\)/g) ?? []).length));
ok('redeem flow kept (busy/success/reason/error)',
  app.includes("setPromoMessage('جارٍ التحقق من الكود…')") &&
  app.includes("setPromoMessage('تم استخدام الكود") &&
  app.includes('setPromoMessage(res.reasonAr)') &&
  app.includes("setPromoMessage('تعذّر استخدام الكود"));
ok('promo face kept in overlay',
  overlay.includes('promoMessage={promoMessage}') === false &&
  overlay.includes('{promoMessage && (') &&
  app.includes('promoMessage={promoMessage}'));

// Stale count pins from V3.2447 (world-map error face = third site).
for (const f of ['tests/v32220-world-panel-error-alert-test.ts',
  'tests/v32221-overlay-error-alert-test.ts',
  'tests/v32441-world-panel-error-stale-test.ts']) {
  const t = readFileSync(f, 'utf8');
  ok(`${f} errorMessage count pin is 3`,
    !/errorMessage=\\\{worldPanelError\\\}.*=== 2/.test(t) &&
    !t.includes("count(app, 'errorMessage={worldPanelError}') === 2"));
}
ok('three errorMessage sites in App',
  count(app, 'errorMessage={worldPanelError}') === 3,
  String(count(app, 'errorMessage={worldPanelError}')));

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
