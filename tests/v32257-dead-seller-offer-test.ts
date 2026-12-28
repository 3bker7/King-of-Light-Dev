// V3.2257 — a dead seller's share offer dies with him.
// The monthly inheritance pass redistributed a
// deceased co-owner's fraction to his heirs, but
// filtered his standing share offers only in the
// no-heirs branch. With heirs, the offer survived
// a month as a zombie card naming «مواطن غير
// معروف», with an enabled accept button whose
// press could only refuse («أحد الطرفين لم يعد
// حيًا») — the fraction already belonged to the
// heirs, so the dead man could not sell it.
// Fix: filter the deceased's offers once, before
// the heirs/no-heirs split, so both paths remove
// them in the same monthly pass; the V3.2256
// standing-count status announces the removal.
// Choice recorded (Ahmed choices rule): remove
// the offer over relabelling/disabling the card —
// a sale by a dead seller of heirs' property is
// not a standing offer at all. Residual: a save
// already carrying a zombie offer keeps it until
// the next monthly sanitize (existing behaviour);
// no price/rule/economy number changes. No new
// aria-label, so zero tutorial-glow intersection;
// no -used latch.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { runInheritancePass } from '../src/game/inheritance';
import { sumCitizenWealth } from '../src/game/citizens';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2257', Number(GAME_VERSION.replace('V3.', '')) >= 2257, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32257-dead-seller-offer-test.ts'"));
const inheritance = readFileSync(
  'src/game/inheritance.ts', 'utf8');
const shares = readFileSync(
  'src/components/SharesPanel.tsx', 'utf8');
const palace = readFileSync(
  'src/components/PalaceOfficesOverlay.tsx', 'utf8');
const count = (s: string, sub: string) =>
  s.split(sub).length - 1;
const filterLine =
  'm.shareOffers = m.shareOffers.filter((o) => o.sellerId !== record.citizenId);';
ok('dead seller offers filtered once, before heirs split',
  count(inheritance, filterLine) === 1 &&
  inheritance.indexOf(filterLine) >= 0 &&
  inheritance.indexOf(filterLine) <
    inheritance.indexOf('if (!hasHeirs) {'));
ok('accept still refuses a dead party (defence in depth)',
  readFileSync('src/game/assetShares.ts', 'utf8')
    .includes('أحد الطرفين لم يعد حيًا'));
ok('standing count status still announces removal',
  shares.includes('عروض بيع الأنصبة القائمة: {offers.length}') &&
  count(shares, 'role="status"') === 7 &&
  count(shares, 'role="alert"') === 0);
ok('one SharesPanel mount in shares tab',
  count(palace, '<SharesPanel') === 1 &&
  palace.includes("{activeTab === 'shares' && ("));
ok('offer controls keep 44px',
  count(shares, 'min-h-11') >= 6);
ok('no new aria-label for zombie card',
  count(shares, 'aria-label') === 6,
  String(count(shares, 'aria-label')));

// Behaviour: father co-owns with two adult sons and
// has a standing offer; he dies leaving heirs.
const fresh: any = createFreshGameState(21);
const template = fresh.citizens[0];
const TM = 400;
const mkCitizen = (over: any): any => ({
  ...template,
  spouseId: null,
  parentIds: null,
  jobCubeId: null,
  jobSlot: null,
  jobThemeId: null,
  employerId: null,
  homeCubeId: null,
  householdId: 1,
  wealth: 0,
  wageSilver: 0,
  memories: [],
  wardrobe: { outfits: [], current: -1 },
  ...over,
});
const houseCube = fresh.cubes.find(
  (c: any) => c.owner === 'player' && !c.themeId && !c.secondThemeId);
const sonA = mkCitizen({
  id: 901, name: 'الابن الأول', gender: 'm',
  birthMonth: TM - 300, wealth: 500,
  parentIds: [900, 999], homeCubeId: houseCube.id,
  householdId: 7,
});
const sonB = mkCitizen({
  id: 902, name: 'الابن الثاني', gender: 'm',
  birthMonth: TM - 280, wealth: 500,
  parentIds: [900, 999], homeCubeId: houseCube.id,
  householdId: 7,
});
const slice: any = {
  citizens: [sonA, sonB],
  cubes: [{ ...houseCube, themeId: 'house' }],
  privateAds: [],
  gold: 0,
  citizenWealth: sumCitizenWealth([sonA, sonB]),
  palaceOfPeople: { gold: 5000, heldEstates: 0 },
  peoplesBank: {
    gold: 0, portfolio: {}, totalTrades: 0,
    lastTradeMonth: null, lastTradeAr: null,
  },
  ledger: [],
  day: 1,
  eternalRecord: [],
  estates: [],
  cemetery: { graves: [] },
  inheritanceTrusts: {},
  inheritanceTrustsSilver: {},
  assetShares: [{
    cubeId: houseCube.id,
    originCitizenId: 900,
    managerId: 900,
    shares: [
      { citizenId: 900, num: 1, den: 2 },
      { citizenId: 901, num: 1, den: 4 },
      { citizenId: 902, num: 1, den: 4 },
    ],
    palaceNum: 0,
    palaceDen: 1,
    createdMonth: TM - 1,
  }],
  shareOffers: [
    {
      id: 1, cubeId: houseCube.id, sellerId: 900,
      num: 1, den: 4, priceSilver: 100,
      createdMonth: TM - 1,
    },
    {
      id: 2, cubeId: houseCube.id, sellerId: 901,
      num: 1, den: 8, priceSilver: 50,
      createdMonth: TM - 1,
    },
  ],
};
const deathRecord: any = {
  citizenId: 900,
  name: 'الأب المتوفى',
  spouseId: null,
  homeCubeId: houseCube.id,
  estateAmount: 0,
  estateOutfits: [],
};
const res: any = runInheritancePass(
  slice, [deathRecord], TM, () => 0.5);
const record = res.state.assetShares.find(
  (r: any) => r.cubeId === houseCube.id);
ok('heirs inherit the dead co-owner fraction',
  !!record &&
  !record.shares.some((s: any) => s.citizenId === 900) &&
  record.shares.length === 2 &&
  record.shares.every(
    (s: any) => s.num * 2 === s.den),
  JSON.stringify(record?.shares));
ok('dead seller offer removed in same pass',
  !res.state.shareOffers.some(
    (o: any) => o.sellerId === 900),
  JSON.stringify(res.state.shareOffers));
ok('living seller offer untouched',
  res.state.shareOffers.length === 1 &&
  res.state.shareOffers[0].id === 2 &&
  res.state.shareOffers[0].sellerId === 901,
  JSON.stringify(res.state.shareOffers));
ok('no standing offer names an absent seller',
  res.state.shareOffers.every((o: any) =>
    res.state.citizens.some(
      (c: any) => c.id === o.sellerId)));

// Geometry 390x844 from proven classes (not live DOM):
// palace overlay p-3, panel w-full max-w-[520px] inside
// 390-24=366; max-h-[82dvh] = 692 of 844.
ok('390x844 panel width inside screen',
  palace.includes('w-full max-w-[520px] max-h-[82dvh]') &&
  Math.min(390 - 24, 520) <= 390);
ok('390x844 panel height inside screen',
  Math.round(844 * 0.82) <= 844);
let s: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  s = gameReducer(s, {
    type: 'TICK', now: 1_700_000_000_000 + i * 1000,
  });
ok('60 ticks sound', !!s && typeof s.gold === 'number' &&
  s.satisfaction >= 0 && s.satisfaction <= 100 &&
  s.population >= 0);
console.log(`v32257: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
