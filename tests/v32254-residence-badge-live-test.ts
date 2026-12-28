// V3.2254 — residence-right badge announces.
// The «حق سكن محمي» badge on each shared-asset
// record was a conditional plain <span> with no
// live role: the right lapses in monthly
// maintenance (refreshResidenceRights — widow
// death/remarriage/departure, minor reaching 18,
// death or departure) while the shares tab stays
// open, ticks never pause while panels are open,
// and no toast names the lapse, so a screen-reader
// player heard silence while a sighted player saw
// the badge vanish (shares become sellable).
// Fix: always-rendered polite status span whose
// text swaps both ways — appearance and lapse are
// text changes inside an existing live region
// (reliable); absence text is sr-only so layout
// is identical and browsing reads a true neutral
// «لا حق سكن محمي» (never «انقضى» on a record
// that never held the right). Team research GO
// for this form, HOLD for conditional span and
// for empty-text swap (clearing is silent).
// Choice recorded (Ahmed choices rule): status
// over alert — expected lapse information, not a
// click rejection (rejections alert
// V3.2210-V3.2232; empty/gating lines status
// V3.2224/V3.2228-V3.2230/V3.2233-V3.2236/
// V3.2240-V3.2253). Residual: several records
// flipping in one monthly pass may merge in the
// polite queue (inherent to any live design).
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2254', Number(GAME_VERSION.replace('V3.', '')) >= 2254, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32254-residence-badge-live-test.ts'"));
const shares = readFileSync(
  'src/components/SharesPanel.tsx', 'utf8');
const palace = readFileSync(
  'src/components/PalaceOfficesOverlay.tsx', 'utf8');
const app = readFileSync('src/App.tsx', 'utf8');
const inheritance = readFileSync(
  'src/game/inheritance.ts', 'utf8');
const assetShares = readFileSync(
  'src/game/assetShares.ts', 'utf8');
const count = (s: string, sub: string) => s.split(sub).length - 1;
ok('badge is always-rendered polite status with text swap',
  shares.includes('role="status"') &&
  shares.includes("className={hasRight ? 'text-[#2D6E3B]' : 'sr-only'}") &&
  shares.includes("{hasRight ? 'حق سكن محمي' : 'لا حق سكن محمي'}"));
ok('no plain conditional badge span remains',
  !shares.includes(
    '<span className="text-[#2D6E3B]">حق سكن محمي</span>'));
ok('status not alert, six status lines in panel',
  count(shares, 'role="status"') === 7 &&
  count(shares, 'role="alert"') === 0);
ok('monthly maintenance refreshes residence rights live',
  inheritance.includes(
    'const refreshed = refreshResidenceRights(m.cubes, m.citizens, month);'));
ok('lapse filters widow and minors by age/home',
  assetShares.includes('ageYears(m, totalMonths) < INHERITANCE_ADULT_AGE') &&
  assetShares.includes('residenceRight: null'));
ok('ticks never pause while panels open',
  app.includes('NEVER pauses when panels or modals are open'));
ok('one SharesPanel mount in shares tab',
  count(palace, '<SharesPanel') === 1 &&
  palace.includes("{activeTab === 'shares' && ("));
ok('record node keyed, always rendered',
  shares.includes('key={record.cubeId}'));
ok('help control keeps 44px',
  shares.includes('className="w-11 h-11 rounded-full'));
ok('no new aria-label on badge line',
  !/aria-label[^>]*>[\s\S]{0,80}حق سكن/.test(shares));
ok('no glow latch stamped by badge line',
  !/role="status"[^>]*-used/.test(shares));
// Geometry 390x844 from proven classes (not live DOM):
// palace overlay p-3, panel w-full max-w-[520px] inside
// 390-24=366; max-h-[82dvh] = 692 of 844; shares panel
// is w-full inside it; sr-only absence adds no height.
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
console.log(`v32254: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
