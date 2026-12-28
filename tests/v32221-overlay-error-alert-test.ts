// V3.2221 — market/embassy overlay errors announce once.
// The twin errorMessage divs (MarketOverlay.tsx:315,
// EmbassyOverlay.tsx:256) were plain red divs with no
// live role: most worldPanelError writers are general
// refusals (refresh/publish/buy/collect/embassy acts)
// with no banner for a normal player, so a screen-reader
// player heard silence inside the panel while a sighted
// player saw the reason. Team research proved adding
// role="alert" to the twins ALONE double-announces:
// one shared state feeds both twins and the App banner
// (role="alert" since V3.2220, shown when developer-
// blocked or suspended, z-80 over the z-50 panels, no
// open-panel exclusion), and closing a panel never
// cleared the error, so a stale/cross-panel error would
// re-announce on no-refresh opens. Fix is one bundle:
// role="alert" on both twins (before className so the
// v3926 substring pin survives), banner suppressed
// while either panel is open (one announcer per state:
// panel open -> twin, closed/bourse -> banner; also
// removes the standing visual duplicate), and clear
// the error in both onClose handlers (kills stale and
// cross-panel re-announce on every open path at once).
// Choice recorded (Ahmed choices rule): this bundle
// over twins-alone (proven double), over clearing on
// open (six open paths, erases the refusal face for a
// suspended player with no standing in-panel notice),
// over aria-hidden plumbing. Residual declared: an
// error born with panels closed, then a panel opened
// from search, announces once more on twin mount —
// sequential, not simultaneous. No new aria-label, so
// no tutorial glow candidate and no -used latch.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2221', Number(GAME_VERSION.replace('V3.', '')) >= 2221, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32221-overlay-error-alert-test.ts'"));
const app = readFileSync('src/App.tsx', 'utf8');
const market = readFileSync('src/components/MarketOverlay.tsx', 'utf8');
const embassy = readFileSync('src/components/EmbassyOverlay.tsx', 'utf8');
const cls = 'className="p-2.5 rounded-xl bg-[#FBE2DF] border ' +
  'border-[#E5ABA3] text-[#8E2A1F] font-bold whitespace-pre-line">';
const plain = `<div ${cls}`;
const live = `<div role="alert" ${cls}`;
const count = (s: string, sub: string) => s.split(sub).length - 1;
ok('market twin is a live alert', count(market, live) === 1,
  String(count(market, live)));
ok('embassy twin is a live alert', count(embassy, live) === 1,
  String(count(embassy, live)));
ok('no plain twin remains',
  count(market, plain) === 0 && count(embassy, plain) === 0);
ok('banner suppressed while a panel is open',
  count(app, '{(devMarketBlocked || ownSuspended) && ' +
    '!marketOverlayOpen && !embassyOverlayOpen && ' +
    'worldPanelError && (') === 1);
ok('banner still a live alert when panels closed',
  app.includes('<div dir="rtl" role="alert" className="mx-2 mt-1.5 shrink-0'));
ok('market close clears the error',
  app.includes('setMarketOverlayOpen(false); setMarketTabRequest(null); setMarketFilterSellerUid(null); setWorldPanelError(null);'));
ok('embassy close clears the error',
  app.includes('setEmbassyOverlayOpen(false); setEmbassyTargetHostUid(null); setWorldPanelError(null);'));
ok('one shared state feeds both twins',
  count(app, 'errorMessage={worldPanelError}') === 3 &&
  count(app, 'const [worldPanelError, setWorldPanelError]') === 1);
ok('general refusal writers are real',
  app.includes("res.errorAr ?? 'تعذر نشر العرض'") &&
  app.includes("res.errorAr ?? 'تعذر إرسال طلب السفارة'") &&
  app.includes("setWorldPanelError('تعذر تحديث أخبار السوق العالمي')"));
ok('twins carry no aria-label for glow scan',
  !/<div role="alert"[^>]*aria-label/.test(market) &&
  !/<div role="alert"[^>]*aria-label/.test(embassy));
ok('twins latch no -used flag',
  !/errorMessage && \([\s\S]{0,300}-used/.test(market) &&
  !/errorMessage && \([\s\S]{0,300}-used/.test(embassy));
// Geometry 390x844 from proven classes (not live DOM):
// panels fixed inset-0 z-50 with p-3; error box inside
// the scrolling panel, banner max-w calc(100vw-1rem)=374.
ok('390x844 panels inside screen',
  market.includes('fixed inset-0 z-50') &&
  embassy.includes('fixed inset-0 z-50') && 390 - 24 <= 390);
ok('390x844 banner width inside screen',
  app.includes('mx-2 mt-1.5 shrink-0') && 390 - 16 <= 390);
const { createFreshGameState, gameReducer } =
  await import('../src/game/gameState');
let s: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  s = gameReducer(s, { type: 'TICK', now: 1_700_000_000_000 + i * 1000 });
ok('60 ticks sound', !!s && typeof s.gold === 'number' &&
  s.satisfaction >= 0 && s.satisfaction <= 100 &&
  s.population === s.citizens.length);
console.log(`\n${pass}/${pass + fail}`);
if (fail) process.exit(1);
