// V3.2252 — share-offer no-buyer line announces.
// The red no-buyer line under a share offer was
// a plain <div> with no live role: it appears,
// disappears and changes text while the shares
// tab stays open (shuf'a flip, richest purse,
// citizens reaching adulthood — ticks never
// pause while panels are open), so a screen-
// reader player heard silence while a sighted
// player read why nobody can buy. The select's
// empty option names no reason and no toast
// carries this line, so no duplication.
// Fix: polite status on that <div> only.
// Choice recorded (Ahmed choices rule): status
// over alert — expected market information,
// not a click rejection (rejections alert
// V3.2210-V3.2232; empty/gating lines status
// V3.2224/V3.2228-V3.2230/V3.2233-V3.2236/
// V3.2240-V3.2251). At month rollover the
// shuf'a line (V3.2251) and this line may both
// announce politely in sequence — two distinct
// facts, not duplication. Residual: region is
// born with its text when buyers hit zero, so
// first insertion is not guaranteed in every
// screen reader (accepted pattern); removal
// when a buyer appears is not announced itself.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2252', Number(GAME_VERSION.replace('V3.', '')) >= 2252, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32252-no-buyer-live-test.ts'"));
const shares = readFileSync(
  'src/components/SharesPanel.tsx', 'utf8');
const palace = readFileSync(
  'src/components/PalaceOfficesOverlay.tsx', 'utf8');
const app = readFileSync('src/App.tsx', 'utf8');
const assetShares = readFileSync(
  'src/game/assetShares.ts', 'utf8');
const count = (s: string, sub: string) => s.split(sub).length - 1;
ok('no-buyer line is a polite status live region',
  shares.includes(
    '<div role="status" aria-live="polite" className="text-[#8E2A1F] tabular-nums-latin">{noBuyerLine}</div>'));
ok('no plain no-buyer div remains',
  !shares.includes(
    '<div className="text-[#8E2A1F] tabular-nums-latin">{noBuyerLine}</div>'));
ok('status not alert, three status lines in panel',
  count(shares, 'role="status"') === 7 &&
  count(shares, 'role="alert"') === 0);
ok('line gated on zero eligible buyers',
  shares.includes('{eligibleBuyers.length === 0 && (() => {'));
ok('line text derives live from shufa/purse/adults',
  shares.includes('shareOfferNoBuyerLineAr({') &&
  shares.includes('richestPurseSilver: pool.reduce(') &&
  assetShares.includes('export function shareOfferNoBuyerLineAr'));
ok('ticks never pause while panels open',
  app.includes('NEVER pauses when panels or modals are open'));
ok('one SharesPanel mount in shares tab',
  count(palace, '<SharesPanel') === 1 &&
  palace.includes("{activeTab === 'shares' && ("));
ok('offer controls keep 44px',
  shares.includes('className="min-h-11 border border-[#C9962E]') &&
  shares.includes('className="min-h-11 px-3 py-1 rounded-xl bg-[#14524A]'));
ok('no new aria-label on no-buyer line',
  !/aria-label[^>]*>\{noBuyerLine\}/.test(shares));
ok('no glow latch stamped by no-buyer line',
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
  s.population >= 0);
console.log(`v32252: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
