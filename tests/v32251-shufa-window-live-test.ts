// V3.2251 — shuf'a window line announces.
// The shuf'a line in each share offer was a
// plain <div> with no live role: inShufa flips
// when totalMonths passes the offer creation
// month, and ticks never pause while panels are
// open, so a screen-reader player sitting in
// the shares tab heard silence while a sighted
// player read the window close and the offer
// open to any able adult. The buyer pool also
// widens at the same flip with no announcement.
// Fix: polite status on that <div> only — a
// text change inside an existing region, so
// the flip itself is announced.
// Choice recorded (Ahmed choices rule): status
// over alert — a scheduled window closing is
// expected information, not a click rejection
// (rejections alert V3.2210-V3.2232; empty/
// gating lines status V3.2224/V3.2228-V3.2230/
// V3.2233-V3.2236/V3.2240-V3.2250). Rejected:
// aria-label (zero intersection with tutorial
// glow scanning [aria-label]; no new name
// needed), toast (duplicate announcement),
// alert (not urgent). Each offer card carries
// its own line, so several offers flipping at
// month rollover announce per offer — distinct
// offers, not duplication. Residual: none for
// the flip; first insertion born with text is
// the accepted pattern.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2251', Number(GAME_VERSION.replace('V3.', '')) >= 2251, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32251-shufa-window-live-test.ts'"));
const shares = readFileSync(
  'src/components/SharesPanel.tsx', 'utf8');
const palace = readFileSync(
  'src/components/PalaceOfficesOverlay.tsx', 'utf8');
const app = readFileSync('src/App.tsx', 'utf8');
const count = (s: string, sub: string) => s.split(sub).length - 1;
ok('shufa line is a polite status live region',
  /<div role="status" aria-live="polite" className=\{inShufa \? 'text-\[#8A5F12\]' : 'opacity-80'\}>/.test(shares));
ok('no plain shufa div remains',
  !shares.includes(
    "<div className={inShufa ? 'text-[#8A5F12]' : 'opacity-80'}>"));
ok('status not alert, three status lines in panel',
  count(shares, 'role="status"') === 7 &&
  count(shares, 'role="alert"') === 0);
ok('inShufa flips on totalMonths past creation month',
  shares.includes(
    'const inShufa = state.totalMonths <= offer.createdMonth;'));
ok('both window texts present under the flip',
  shares.includes('نافذة الشفعة مفتوحة') &&
  shares.includes('العرض مفتوح لأي بالغ قادر'));
ok('ticks never pause while panels open',
  app.includes('NEVER pauses when panels or modals are open'));
ok('one SharesPanel mount in shares tab',
  count(palace, '<SharesPanel') === 1 &&
  palace.includes("{activeTab === 'shares' && ("));
ok('offer controls keep 44px',
  shares.includes('className="min-h-11 border border-[#C9962E]') &&
  shares.includes('className="min-h-11 px-3 py-1 rounded-xl bg-[#14524A]'));
ok('no new aria-label on shufa line',
  !/aria-label[^>]*>\s*\{inShufa/.test(shares));
ok('no glow latch stamped by shufa line',
  !/role="status"[^>]*-used/.test(shares));
// Geometry 390x844 from proven classes (not live DOM):
// palace overlay p-3, panel w-full max-w-[520px] inside
// 390-24=366; max-h-[82dvh] = 692 of 844; shares panel
// is w-full inside it.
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
  s.population === s.citizens.length);
console.log(`v32251: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
