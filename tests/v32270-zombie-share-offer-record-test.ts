// V3.2270 — zombie share offers on a dropped or
// collapsed asset-share record: the offer sanitizer
// checked only a real cube and a living seller, so
// an offer whose record had died at the same
// boundary (corrupt sum, unproven absent partner,
// all-absent collapse) survived into the panel with
// an enabled accept that could only fail with
// «سجل الأنصبة لم يعد موجودًا». Fix: the sanitizer
// takes the sanitized records and keeps only offers
// backed by a living record whose seller still
// holds the offered fraction across open offers
// (the createShareOffer commitment law).
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { sanitizeShareOffersOnHydrate } from '../src/game/assetShares';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2270', Number(GAME_VERSION.replace('V3.', '')) >= 2270, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32270-zombie-share-offer-record-test.ts'"));

const adult = (id: number) => ({ id, birthMonth: 0 }) as any;
const living = new Map([[11, adult(11)], [12, adult(12)], [13, adult(13)]]);
const cubes = new Set([90, 91, 92]);
const records = [
  { cubeId: 90, originCitizenId: 1, managerId: 11, createdMonth: 0,
    palaceNum: 0, palaceDen: 1,
    shares: [{ citizenId: 11, num: 1, den: 2 },
             { citizenId: 12, num: 1, den: 2 }] },
  { cubeId: 92, originCitizenId: 1, managerId: 11, createdMonth: 0,
    palaceNum: 0, palaceDen: 1,
    shares: [{ citizenId: 11, num: 1, den: 4 },
             { citizenId: 12, num: 3, den: 4 }] },
] as any;
const offer = (id: number, cubeId: number, sellerId: number,
  num: number, den: number) => ({
  id, cubeId, sellerId, num, den, priceSilver: 500, createdMonth: 0,
});

const kept = sanitizeShareOffersOnHydrate([
  offer(1, 90, 11, 1, 4),   // backed, half of his half
  offer(2, 91, 11, 1, 4),   // zombie: no record on cube 91
  offer(3, 92, 13, 1, 4),   // zombie: seller holds no share
  offer(4, 92, 11, 1, 2),   // zombie: exceeds his 1/4
  offer(5, 90, 11, 1, 4),   // backed: cumulative reaches 1/2
  offer(6, 90, 11, 1, 4),   // zombie: cumulative exceeds 1/2
], cubes, living, records);
ok('only record-backed offers survive',
  kept.map((o) => o.id).join(',') === '1,5',
  kept.map((o) => o.id).join(','));
ok('offer on dropped/collapsed record dies',
  !kept.some((o) => o.id === 2));
ok('offer by non-shareholder dies',
  !kept.some((o) => o.id === 3));
ok('offer exceeding held fraction dies',
  !kept.some((o) => o.id === 4));
ok('cumulative commitment beyond held dies',
  kept.some((o) => o.id === 5) && !kept.some((o) => o.id === 6));

// Every record gone (all-absent collapse): every
// offer on those cubes dies with its record.
const collapsed = sanitizeShareOffersOnHydrate(
  [offer(7, 90, 11, 1, 4), offer(8, 92, 12, 1, 4)],
  cubes, living, []);
ok('collapsed ledger kills its offers',
  collapsed.length === 0, `len ${collapsed.length}`);

// A malformed records argument invents no backing.
const malformed = sanitizeShareOffersOnHydrate(
  [offer(9, 90, 11, 1, 4)], cubes, living,
  [{ cubeId: '90', shares: 'x' }] as any);
ok('malformed record backs no offer',
  malformed.length === 0, `len ${malformed.length}`);

// All three boundaries pass their sanitized records.
const gameState = readFileSync('src/game/gameState.ts', 'utf8');
const monthly = readFileSync('src/game/monthlyProcessor.ts', 'utf8');
const save = readFileSync('src/game/save.ts', 'utf8');
ok('hydrate passes sanitized records',
  /sanitizeShareOffersOnHydrate\(\s*saved\.shareOffers,\s*hydratedCubeIds,\s*hydratedCitizensById,\s*hydratedAssetShares\s*\)/.test(gameState));
ok('monthly passes sanitized records',
  /sanitizeShareOffersOnHydrate\(\s*input\.shareOffers,\s*mpCubeIds,\s*mpCitizensById,\s*assetShares\s*\)/.test(monthly));
ok('offline passes sanitized records',
  /sanitizeShareOffersOnHydrate\(\s*saved\.shareOffers,\s*offlineCubeIds,\s*offlineCitizensById,\s*nextAssetShares\s*\)/.test(save));

// Panel face unchanged: no new aria-label (tutorial
// glow safe), controls keep 44px, no used-latch.
const panel = readFileSync('src/components/SharesPanel.tsx', 'utf8');
ok('panel controls keep 44px',
  panel.split('min-h-11').length - 1 >= 8);
ok('no new aria-label in panel',
  panel.split('aria-label').length - 1 === 6);
ok('no tutorial glow or used-latch',
  !panel.includes('-used'));
// Geometry 390x844 from proven classes (not live
// DOM): palace panel max-w-[520px] inside 366,
// max-h-[82dvh] = 692 of 844.
const palace = readFileSync(
  'src/components/PalaceOfficesOverlay.tsx', 'utf8');
ok('390x844 palace panel inside screen',
  palace.includes('max-w-[520px]') &&
  palace.includes('max-h-[82dvh]') &&
  Math.min(520, 390 - 24) <= 390 &&
  Math.round(844 * 0.82) <= 844);
let st: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  st = gameReducer(st, {
    type: 'TICK', now: 1_700_000_000_000 + i * 1000,
  });
ok('60 ticks sound', !!st && typeof st.gold === 'number' &&
  st.satisfaction >= 0 && st.satisfaction <= 100 &&
  st.population >= 0);
console.log(`v32270: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
