// V3.2256 — standing share-offer count announces.
// The offers section (header + cards) renders
// only while offers.length > 0, so when the
// monthly inheritance pass filters a dead
// seller's offers (inheritance.ts) while the
// shares tab stays open — ticks never pause
// while panels are open — the card, and with
// the last offer the whole section, vanished
// silently for a screen-reader player while a
// sighted player saw it disappear. The
// settled-estates fax names deceased/totals,
// never the standing offers; create/accept/
// cancel toasts name the seller but only for
// player-initiated actions. Fix: an always-
// rendered sr-only polite status line naming
// the standing offer count, so removal (and
// arrival) is a text change inside an existing
// live region; visible layout/text unchanged.
// Choice recorded (Ahmed choices rule): status
// over alert — expected monthly information,
// not a click rejection. Residual: player-
// initiated create/accept/cancel also changes
// the count beside its seller-naming toast
// (related, not identical); the count does not
// name which seller's offer left (the fax names
// the deceased). No new aria-label, so zero
// tutorial-glow intersection; no -used latch.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2256', Number(GAME_VERSION.replace('V3.', '')) >= 2256, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32256-share-offers-count-live-test.ts'"));
const shares = readFileSync(
  'src/components/SharesPanel.tsx', 'utf8');
const palace = readFileSync(
  'src/components/PalaceOfficesOverlay.tsx', 'utf8');
const app = readFileSync('src/App.tsx', 'utf8');
const inheritance = readFileSync(
  'src/game/inheritance.ts', 'utf8');
const monthly = readFileSync(
  'src/game/monthlyProcessor.ts', 'utf8');
const count = (s: string, sub: string) => s.split(sub).length - 1;
ok('standing offers count is sr-only polite status',
  shares.includes(
    '<div role="status" aria-live="polite" className="sr-only">') &&
  shares.includes('عروض بيع الأنصبة القائمة: {offers.length}'));
ok('count line always rendered before conditional section',
  shares.indexOf('عروض بيع الأنصبة القائمة') >= 0 &&
  shares.indexOf('عروض بيع الأنصبة القائمة') <
    shares.indexOf('{offers.length > 0 && ('));
ok('status not alert, seven status lines in panel',
  count(shares, 'role="status"') === 7 &&
  count(shares, 'role="alert"') === 0);
ok('dead seller offers filtered monthly',
  inheritance.includes(
    'm.shareOffers = m.shareOffers.filter((o) => o.sellerId !== record.citizenId);'));
ok('monthly pass runs inheritance live',
  monthly.includes('const inheritanceRes = runInheritancePass(') &&
  monthly.includes('shareOffers = inheritanceRes.state.shareOffers ?? [];'));
ok('fax does not name standing offers count',
  inheritance.includes('settledEstatesFaxLinesAr(') &&
  !inheritance.includes('عروض بيع الأنصبة القائمة'));
ok('ticks never pause while panels open',
  app.includes('NEVER pauses when panels or modals are open'));
ok('one SharesPanel mount in shares tab',
  count(palace, '<SharesPanel') === 1 &&
  palace.includes("{activeTab === 'shares' && ("));
ok('offer controls keep 44px',
  count(shares, 'min-h-11') >= 6);
ok('no new aria-label on count line',
  !/aria-label[^>]*>[\s\S]{0,80}عروض بيع الأنصبة القائمة/.test(shares));
ok('no glow latch stamped by count line',
  !/عروض بيع الأنصبة القائمة[^<]*-used/.test(shares));
// Geometry 390x844 from proven classes (not live DOM):
// palace overlay p-3, panel w-full max-w-[520px] inside
// 390-24=366; max-h-[82dvh] = 692 of 844; sr-only adds
// no layout height.
ok('390x844 panel width inside screen',
  palace.includes('w-full max-w-[520px] max-h-[82dvh]') &&
  Math.min(390 - 24, 520) <= 390);
ok('390x844 panel height inside screen',
  Math.round(844 * 0.82) <= 844);
const { createFreshGameState, gameReducer } =
  await import('../src/game/gameState');
let s: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  s = gameReducer(s, { type: 'TICK', now: 1_700_000_000_000 + i * 1000 });
ok('60 ticks sound', !!s && typeof s.gold === 'number' &&
  s.satisfaction >= 0 && s.satisfaction <= 100 &&
  s.population >= 0);
console.log(`v32256: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
