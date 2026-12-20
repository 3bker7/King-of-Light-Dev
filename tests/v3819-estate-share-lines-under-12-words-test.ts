// V3.819 — eternal-register estate share line. A minor heir with a
// trust amount, a faraid fraction, managed plots and outfits had every
// fact joined into one visible line well past 12 words, breaking
// احمد's 2026-12-17 under-12-words law.
import { formatEstateDistributionAr } from '../src/game/inheritance';
import type { EstateRecord } from '../src/game/types';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? (pass++, console.log(`PASS  ${name}`)) : (fail++, console.log(`FAIL  ${name} ${detail}`));
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

const estate: EstateRecord = {
  citizenId: 9,
  name: 'محمود الخطيب',
  deathMonth: 6,
  settledMonth: 6,
  goldFromWealth: 20,
  trustFoldedGold: 0,
  liquidationGold: 0,
  goldTotal: 20,
  funeralSilver: 0,
  debtsSilver: 0,
  wasiyyaSilver: 0,
  poolSilver: 2000,
  toPalaceSilver: 0,
  awlApplied: false,
  raddApplied: false,
  primaryHeirId: 3,
  custodianId: 3,
  shares: [
    {
      heirId: 3,
      relationAr: 'الابن',
      weight: 0,
      gold: 5,
      silver: 530,
      fractionNum: 1,
      fractionDen: 4,
      inTrust: true,
      cubeIds: [11, 12],
      outfitCount: 3,
    },
    {
      heirId: 4,
      relationAr: 'الزوجة',
      weight: 0,
      gold: 2,
      silver: 250,
      fractionNum: 1,
      fractionDen: 8,
      inTrust: false,
      cubeIds: [],
      outfitCount: 0,
    },
  ],
  toPalace: 0,
  outfitsDonated: 0,
  homeCubeId: null,
};

const names = new Map([[3, 'سامي المغربي'], [4, 'نور الخباز']]);
const lines = formatEstateDistributionAr(estate, (id) => names.get(id) ?? null);
const joined = lines.join('\n');

check('heir header is its own short line',
  lines.includes('الابن سامي المغربي:'), joined);
check('trust amount is its own line',
  lines.includes('5 ذهب و30 فضة (أمانة لدى القصر حتى الرشد)'), joined);
check('faraid fraction is its own line',
  lines.includes('النصيب الشرعي 1/4 من التركة'), joined);
check('managed plots are their own line',
  lines.includes('يدير 2 أرضان/مشروعان كوكيل للورثة'), joined);
check('outfits are their own line', lines.includes('3 أزياء'), joined);
check('second heir facts stay separate',
  lines.includes('الزوجة نور الخباز:') &&
  lines.includes('2 ذهب و50 فضة') &&
  lines.includes('النصيب الشرعي 1/8 من التركة'), joined);
check('no line joins two share facts',
  !lines.some((l) =>
    (l.includes('النصيب الشرعي') && l.includes('يدير')) ||
    (l.includes('أمانة لدى القصر') && l.includes('النصيب الشرعي'))),
  joined);
check('every visual line under 12 words',
  lines.every((l) => words(l) < 12), joined);

// An heir with no recorded facts adds no invented line.
const empty = formatEstateDistributionAr(
  { ...estate, shares: [{ ...estate.shares[0], silver: 0, fractionNum: 0, fractionDen: 0, cubeIds: [], outfitCount: 0 }] },
  (id) => names.get(id) ?? null
);
check('factless share stays silent', empty.length === 0, empty.join('\n'));

check('version bumped to V3.819', GAME_VERSION === 'V3.819', GAME_VERSION);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
