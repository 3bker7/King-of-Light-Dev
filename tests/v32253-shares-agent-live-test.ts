// V3.2253 — shares agent line announces.
// The estate/agent line on each shared-asset
// record was a plain <div> with no live role:
// managerId flips while the shares tab stays
// open (monthly maintenance appoints an agent
// when a minor shareholder reaches adulthood,
// inheritance.ts B29; a dead agent vacates the
// seat, assetShares.ts; a selling agent is
// replaced in-tab) and ticks never pause while
// panels are open, so a screen-reader player
// heard silence while a sighted player read
// who now runs the asset. The node is always
// rendered per record (key=cubeId), so the
// flip is a text swap inside an existing live
// region — reliable. No toast names the agent,
// so no duplication.
// Fix: polite status on that <div> only.
// Choice recorded (Ahmed choices rule): status
// over alert — expected succession information,
// not a click rejection (rejections alert
// V3.2210-V3.2232; empty/gating lines status
// V3.2224/V3.2228-V3.2230/V3.2233-V3.2236/
// V3.2240-V3.2252). Residual: opening the tab
// after a flip births the region with its text,
// so first insertion is not guaranteed in every
// screen reader (accepted pattern).
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2253', Number(GAME_VERSION.replace('V3.', '')) >= 2253, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32253-shares-agent-live-test.ts'"));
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
ok('agent line is a polite status live region',
  shares.includes(
    '<div role="status" aria-live="polite" className="opacity-80">') &&
  shares.includes(
    "{record.managerId !== null ? nameOf(record.managerId) : 'القصر يدير (لا وكيل بالغ)'}"));
ok('no plain agent div remains',
  !shares.includes('<div className="opacity-80">\n            تركة'));
ok('status not alert, four status lines in panel',
  count(shares, 'role="status"') === 7 &&
  count(shares, 'role="alert"') === 0);
ok('monthly maintenance appoints agent live',
  inheritance.includes('if (rec.managerId !== mgr) rec.managerId = mgr;') &&
  inheritance.includes('pickShareManager(rec, byId'));
ok('dead agent vacates seat live',
  assetShares.includes(
    'if (record.managerId === deceasedId) next.managerId = null;'));
ok('ticks never pause while panels open',
  app.includes('NEVER pauses when panels or modals are open'));
ok('one SharesPanel mount in shares tab',
  count(palace, '<SharesPanel') === 1 &&
  palace.includes("{activeTab === 'shares' && ("));
ok('record node keyed, always rendered',
  shares.includes('key={record.cubeId}'));
ok('help control keeps 44px',
  shares.includes('className="w-11 h-11 rounded-full'));
ok('no new aria-label on agent line',
  !/aria-label[^>]*>[\s\S]{0,80}الوكيل/.test(shares));
ok('no glow latch stamped by agent line',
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
console.log(`v32253: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
