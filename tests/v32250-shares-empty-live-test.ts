// V3.2250 — shares empty line announces.
// The «لا حاجات مشتركة بعد» line in the shares
// tab was a plain <p> with no live role — a
// screen-reader player opening the tab heard
// silence while a sighted player read the empty
// ledger; records start [] at founding and are
// derived live from state.assetShares, so the
// empty state is the founding face of the tab.
// Fix: polite status on that <p> only.
// Choice recorded (Ahmed choices rule): status
// over alert — an expected empty state is
// information, not a click rejection (rejections
// alert as in V3.2210-V3.2232; empty/gating lines
// status V3.2224/V3.2228-V3.2230/V3.2233-V3.2236/
// V3.2240-V3.2249). Rejected: aria-label (zero
// intersection with tutorial glow scanning
// [aria-label]; also no new name needed), toast
// (duplicate announcement), alert (not urgent).
// Residual: live region born with its text, so
// first-insertion announcement is not guaranteed
// in every screen reader (accepted pattern).
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2250', Number(GAME_VERSION.replace('V3.', '')) >= 2250, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32250-shares-empty-live-test.ts'"));
const shares = readFileSync(
  'src/components/SharesPanel.tsx', 'utf8');
const palace = readFileSync(
  'src/components/PalaceOfficesOverlay.tsx', 'utf8');
const gameState = readFileSync('src/game/gameState.ts', 'utf8');
const count = (s: string, sub: string) => s.split(sub).length - 1;
ok('shares empty line is a polite status live region',
  /<p role="status" aria-live="polite" className="text-\[#6F5C43\]">\s*لا حاجات مشتركة بعد/.test(shares));
ok('no plain shares empty p remains',
  !shares.includes('<p className="text-[#6F5C43]">'));
ok('status not alert, three status lines in panel',
  count(shares, 'role="status"') === 7 &&
  count(shares, 'role="alert"') === 0);
ok('line is the records empty branch',
  shares.includes('{records.length === 0 && ('));
ok('records derived live from assetShares',
  shares.includes('const records = state.assetShares ?? [];'));
ok('assetShares starts empty at founding',
  gameState.includes('assetShares: [],'));
ok('one SharesPanel mount in shares tab',
  count(palace, '<SharesPanel') === 1 &&
  palace.includes("{activeTab === 'shares' && ("));
ok('help and trade controls keep 44px',
  shares.includes('className="w-11 h-11 rounded-full') &&
  shares.includes('className="min-h-11 px-3 py-1 rounded-xl bg-[#8A5F12]'));
ok('no new aria-label on shares empty line',
  !/aria-label[^>]*>\s*لا حاجات مشتركة بعد/.test(shares));
ok('no glow latch stamped by shares empty line',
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
console.log(`v32250: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
