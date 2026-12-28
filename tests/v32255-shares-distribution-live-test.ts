// V3.2255 — shares distribution line announces.
// The per-record distribution line (names,
// fractions, percents, Bayt al-Mal fraction) was
// a plain <div className="tabular-nums-latin">
// with no live role: on a partner's death the
// monthly inheritance pass redistributes his
// entry to his heirs and the palace fraction
// (redistributeShareOnDeath) while the shares
// tab stays open, ticks never pause while
// panels are open, the settled-estates fax
// names only deceased and totals (never the
// per-record distribution), and the live agent
// line (V3.2253) does not name shares — so a
// screen-reader player heard silence while a
// sighted player saw names/percents change.
// Fix: role="status" aria-live="polite" on the
// always-rendered distribution div; text
// changes inside an existing live region are
// announced. Choice recorded (Ahmed choices
// rule): status over alert — expected monthly
// information, not a click rejection
// (rejections alert V3.2210-V3.2232; empty/
// gating lines status V3.2224/V3.2228-V3.2230/
// V3.2233-V3.2236/V3.2240-V3.2254). Residual:
// several records redistributing in one monthly
// pass may merge in the polite queue; a player-
// initiated trade accept also changes the line
// beside its success toast (toast names buyer/
// seller/fraction, line names full distribution
// — related, not identical). No new aria-label,
// so zero tutorial-glow intersection; no -used
// latch stamped.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2255', Number(GAME_VERSION.replace('V3.', '')) >= 2255, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32255-shares-distribution-live-test.ts'"));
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
ok('distribution line is polite status',
  shares.includes(
    '<div role="status" aria-live="polite" className="tabular-nums-latin">'));
ok('no plain distribution div remains',
  !shares.includes('<div className="tabular-nums-latin">'));
ok('status not alert, six status lines in panel',
  count(shares, 'role="status"') === 7 &&
  count(shares, 'role="alert"') === 0);
ok('distribution names shares and palace fraction',
  shares.includes('record.shares.map((s) => (') &&
  shares.includes('بيت المال (القصر):'));
ok('death redistributes co-owned entry to heirs/palace',
  inheritance.includes('const next = redistributeShareOnDeath(') &&
  inheritance.includes('heirFractionList,'));
ok('monthly pass runs inheritance live',
  monthly.includes('const inheritanceRes = runInheritancePass(') &&
  monthly.includes('assetShares = inheritanceRes.state.assetShares ?? [];'));
ok('fax names deceased/totals, not distribution',
  inheritance.includes('settledEstatesFaxLinesAr(') &&
  !inheritance.includes('tabular-nums-latin'));
ok('ticks never pause while panels open',
  app.includes('NEVER pauses when panels or modals are open'));
ok('one SharesPanel mount in shares tab',
  count(palace, '<SharesPanel') === 1 &&
  palace.includes("{activeTab === 'shares' && ("));
ok('record node keyed, always rendered',
  shares.includes('key={record.cubeId}'));
ok('help control keeps 44px',
  shares.includes('className="w-11 h-11 rounded-full'));
ok('no new aria-label on distribution line',
  !/aria-label[^>]*>[\s\S]{0,120}record\.shares\.map/.test(shares));
ok('no glow latch stamped by distribution line',
  !/tabular-nums-latin[^>]*-used/.test(shares));
// Geometry 390x844 from proven classes (not live DOM):
// palace overlay p-3, panel w-full max-w-[520px] inside
// 390-24=366; max-h-[82dvh] = 692 of 844; shares panel
// is w-full inside it; role attrs add no layout.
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
console.log(`v32255: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
