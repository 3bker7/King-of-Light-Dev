// V3.2267 — a departed share seller's offer died
// with nobody. V3.2257 filters a dead seller's
// offers in the inheritance pass, but no emigration
// path filtered a departed seller's: the shared
// cleanupEmigratedPrivateOwners never knew
// shareOffers, visa/daily/monthly exits publish
// the offers as-is, and the monthly sanitize runs
// before that month's emigration. The panel then
// read «مواطن غير معروف يعرض…» (nameOf reads
// living + eternal only) with an enabled accept
// button that could only fail «أحد الطرفين لم
// يعد حيًا» — false for a living emigrant.
// Fix root, mirroring the dead seller: the shared
// emigration cleanup also drops offers whose
// seller is no longer living, and every caller
// (daily tick, monthly, offline, visa) passes and
// adopts shareOffers. The degraded/project_waiting
// private-owner fallbacks were audited first and
// rejected: every absence path (death+inheritance,
// daily/monthly/visa cleanup, hydrate sanitize)
// clears privateOwnerId in the same settlement,
// so an absent owner is unreachable in honest
// play — touching them would be cosmetic.
// Choice recorded (Ahmed choices rule): root
// cleanup over naming the departed seller in the
// panel with a disabled accept — the offer is a
// contract its seller can no longer honour, the
// dead seller's offer already dies the same way,
// and display naming would keep a zombie contract
// on the face. No share, price or frozen-economy
// number moves; no new aria-label (zero tutorial
// glow), no -used latch.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { cleanupEmigratedPrivateOwners } from '../src/game/privateJobs';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2267', Number(GAME_VERSION.replace('V3.', '')) >= 2267, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32267-departed-seller-offer-cleanup-test.ts'"));
const count = (s: string, sub: string) => s.split(sub).length - 1;
const privateJobs = readFileSync('src/game/privateJobs.ts', 'utf8');
ok('shared cleanup knows shareOffers',
  privateJobs.includes('shareOffers'));
for (const [file, label] of [
  ['src/game/gameState.ts', 'daily'],
  ['src/game/monthlyProcessor.ts', 'monthly'],
  ['src/game/save.ts', 'offline'],
  ['src/game/visas.ts', 'visa'],
] as const) {
  const src = readFileSync(file, 'utf8');
  ok(`${label} caller passes and adopts shareOffers`,
    /cleanupEmigratedPrivateOwners\(\{[^}]*shareOffers/s.test(src) &&
    /\.shareOffers/.test(src));
}
const panel = readFileSync('src/components/SharesPanel.tsx', 'utf8');
ok('panel controls keep 44px', count(panel, 'min-h-11') >= 8);
ok('no new aria-label in panel',
  count(panel, 'aria-label') === 6, `${count(panel, 'aria-label')}`);
ok('no tutorial glow or used-latch in cleanup',
  !privateJobs.includes('aria-label') &&
  !privateJobs.includes('-used'));

// Behaviour: living seller keeps his offer, absent
// seller's offer dies — even when he owned no
// private plot (the early-return path).
const s: any = createFreshGameState(1_700_000_000_000, 4242);
const living = s.citizens[0];
const offer = (id: number, sellerId: number) => ({
  id, cubeId: s.cubes[0].id, sellerId, num: 1, den: 2,
  priceSilver: 100, createdMonth: 0,
});
const cleaned: any = cleanupEmigratedPrivateOwners({
  cubes: s.cubes, previousCitizens: s.citizens,
  citizens: s.citizens, privateAds: s.privateAds,
  policeRecords: s.policeRecords, totalMonths: s.totalMonths,
  shareOffers: [offer(1, living.id), offer(2, 900)] as any,
} as any);
ok('departed seller offer dropped, living kept',
  Array.isArray(cleaned.shareOffers) &&
  cleaned.shareOffers.length === 1 &&
  cleaned.shareOffers[0].sellerId === living.id,
  JSON.stringify(cleaned.shareOffers));
// Absent private owner + his offer: plot reverts
// (V3.2265 law) and the offer dies in the same call.
const cube = s.cubes.find((c: any) => c.owner === 'player');
const owned = s.cubes.map((c: any) => c.id === cube.id
  ? { ...c, privateOwnerId: 900, privateIntendedTheme: 'bakery' }
  : c);
const cleaned2: any = cleanupEmigratedPrivateOwners({
  cubes: owned, previousCitizens: s.citizens,
  citizens: s.citizens, privateAds: s.privateAds,
  policeRecords: s.policeRecords, totalMonths: s.totalMonths,
  shareOffers: [offer(3, 900)] as any,
} as any);
ok('absent owner plot reverts and offer dies together',
  cleaned2.cubes.find((c: any) => c.id === cube.id)
    .privateOwnerId === null &&
  Array.isArray(cleaned2.shareOffers) &&
  cleaned2.shareOffers.length === 0);
// No offers input: old callers' shape still sound.
const cleaned3: any = cleanupEmigratedPrivateOwners({
  cubes: s.cubes, previousCitizens: s.citizens,
  citizens: s.citizens, privateAds: s.privateAds,
  policeRecords: s.policeRecords, totalMonths: s.totalMonths,
} as any);
ok('omitted shareOffers returns empty list',
  Array.isArray(cleaned3.shareOffers) &&
  cleaned3.shareOffers.length === 0);
// Geometry 390x844 from proven classes (not live
// DOM): palace panel w-full max-w-[520px] inside
// 366, max-h-[82dvh] = 692 of 844.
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
console.log(`v32267: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
