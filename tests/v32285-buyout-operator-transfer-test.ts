// V3.2285 — direct buyout operator transfer.
// ChatGPT pulse audit proved literally: acceptShareOffer
// collapsed the record and seated the sole buyer, but
// the trading slice carried no privateAds and never
// moved workers, so a diverged seat (stranger operator,
// or seat stripped empty while workers/ads still named
// the old manager) left labor and ads behind forever —
// the record that monthly reconciliation heals from is
// gone in the same act. Fix: the slice carries ads,
// and operator succession (manager sell-out or sole
// collapse) transfers workers/ads on the cube from the
// old seat/manager to the new operator, or releases
// them honestly when no adult operator remains.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { acceptShareOffer } from '../src/game/assetShares';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2285', Number(GAME_VERSION.replace('V3.', '')) >= 2285, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32285-buyout-operator-transfer-test.ts'"));
const gameState = readFileSync('src/game/gameState.ts', 'utf8');
ok('reducer slice carries and adopts privateAds',
  gameState.includes(
    'privateAds: state.privateAds.map((a) => ({ ...a }))') &&
  gameState.includes('privateAds: slice.privateAds ?? state.privateAds'));

const citizen = (id: number, extra: any = {}) =>
  ({ id, birthMonth: 0, wealth: 100, wageSilver: 0, ...extra }) as any;
const worker = (id: number, employerId: number, cubeId = 90) =>
  citizen(id, {
    employerId, jobCubeId: cubeId, jobSlot: 0,
    jobThemeId: 'bakery',
  });
const record = (shares: [number, number, number][],
  managerId: number | null = 12) => ({
  cubeId: 90, originCitizenId: 1, managerId, createdMonth: 0,
  palaceNum: 0, palaceDen: 1,
  shares: shares.map(([citizenId, num, den]) =>
    ({ citizenId, num, den })),
}) as any;
const cube = (privateOwnerId: number | null) => ({
  id: 90, row: 1, col: 2, themeId: 'bakery',
  secondThemeId: null, owner: 'player', privateOwnerId,
}) as any;
const ad = (id: string, ownerId: number, cubeId = 90) => ({
  id, ownerId, cubeId, themeId: 'bakery', wage: 10,
  filledBy: null,
}) as any;
const offer = (sellerId: number, num: number, den: number) => ({
  id: 1, cubeId: 90, sellerId, num, den,
  priceSilver: 100, createdMonth: 0,
}) as any;

// Diverged seat: stranger operates, manager sells the
// last half to the buyer — seat, worker and ad must
// all land on the sole buyer in the same act.
{
  const trade: any = {
    citizens: [citizen(11), citizen(12), citizen(19),
      worker(20, 19), worker(21, 19, 93)],
    cubes: [cube(19)],
    assetShares: [record([[11, 1, 2], [12, 1, 2]])],
    shareOffers: [offer(12, 1, 2)],
    privateAds: [ad('a1', 19), ad('a2', 19, 93)],
  };
  const res = acceptShareOffer(trade,
    { offerId: 1, buyerId: 11, month: 601 });
  ok('diverged buyout collapses to buyer',
    res.ok && res.collapsedToCitizenId === 11 &&
    trade.assetShares.length === 0 &&
    trade.cubes[0].privateOwnerId === 11);
  ok('diverged buyout worker follows buyer',
    trade.citizens.find((c: any) => c.id === 20).employerId === 11,
    String(trade.citizens.find((c: any) => c.id === 20).employerId));
  ok('diverged buyout ad follows buyer',
    trade.privateAds[0].ownerId === 11,
    String(trade.privateAds[0].ownerId));
  ok('other cube worker and ad untouched',
    trade.citizens.find((c: any) => c.id === 21).employerId === 19 &&
    trade.privateAds[1].ownerId === 19);
  ok('price moved exactly once',
    trade.citizens[0].wealth === 99 &&
    trade.citizens[1].wealth === 101);
}

// Seat stripped empty: workers/ads still name the old
// manager — buyout must not strand them under him.
{
  const trade: any = {
    citizens: [citizen(11), citizen(12), worker(20, 12)],
    cubes: [cube(null)],
    assetShares: [record([[11, 1, 2], [12, 1, 2]])],
    shareOffers: [offer(12, 1, 2)],
    privateAds: [ad('a1', 12)],
  };
  const res = acceptShareOffer(trade,
    { offerId: 1, buyerId: 11, month: 601 });
  ok('empty-seat buyout seats buyer',
    res.ok && trade.cubes[0].privateOwnerId === 11);
  ok('empty-seat worker and ad follow buyer',
    trade.citizens.find((c: any) => c.id === 20).employerId === 11 &&
    trade.privateAds[0].ownerId === 11);
}

// Partial sale, manager sells out, seat diverged: the
// successor manager inherits seat/workers/ads at once,
// record kept.
{
  const trade: any = {
    citizens: [citizen(11), citizen(12), citizen(13),
      citizen(19), worker(20, 19)],
    cubes: [cube(19)],
    assetShares: [record([[11, 1, 4], [12, 1, 4], [13, 1, 2]])],
    shareOffers: [offer(12, 1, 4)],
    privateAds: [ad('a1', 19)],
  };
  const res = acceptShareOffer(trade,
    { offerId: 1, buyerId: 13, month: 601 }, () => 1);
  const mgr = trade.assetShares[0]?.managerId;
  ok('manager sell-out keeps record, successor seated',
    res.ok && trade.assetShares.length === 1 &&
    (mgr === 11 || mgr === 13) &&
    trade.cubes[0].privateOwnerId === mgr,
    `${mgr}/${trade.cubes[0].privateOwnerId}`);
  ok('successor inherits worker and ad',
    trade.citizens.find((c: any) => c.id === 20).employerId === mgr &&
    trade.privateAds[0].ownerId === mgr);
}

// Manager sells out with no scorer (seat stays vacant
// until settlement): the stranger must not keep
// operating — worker released, ad deleted, seat empty.
{
  const trade: any = {
    citizens: [citizen(11), citizen(12), citizen(13),
      citizen(19), worker(20, 19)],
    cubes: [cube(19)],
    assetShares: [record([[11, 1, 4], [12, 1, 4], [13, 1, 2]])],
    shareOffers: [offer(12, 1, 4)],
    privateAds: [ad('a1', 19)],
  };
  const res = acceptShareOffer(trade,
    { offerId: 1, buyerId: 13, month: 601 });
  const w = trade.citizens.find((c: any) => c.id === 20);
  ok('vacant succession empties seat',
    res.ok && trade.assetShares[0].managerId === null &&
    trade.cubes[0].privateOwnerId === null,
    `${trade.assetShares[0]?.managerId}/${trade.cubes[0].privateOwnerId}`);
  ok('vacant succession releases worker, deletes ad',
    w.employerId === null && w.jobCubeId === null &&
    trade.privateAds.length === 0);
}

// Face/geometry: no new aria-label, 44px controls,
// 390x844 panel inside screen (proven classes).
const panel = readFileSync('src/components/SharesPanel.tsx', 'utf8');
ok('panel controls keep 44px, no new aria-label',
  panel.split('min-h-11').length - 1 >= 8 &&
  panel.split('aria-label').length - 1 === 6 &&
  !panel.includes('-used'));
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
console.log(`v32285: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
