// V3.1938 — the eternal-tab estate distribution printed the heir's
// raw id when the name was missing («الابن #70:»), while sibling
// faces declare the unknown («غير معروف», «الأسماء غير مسجلة»).
// A missing heir name now reads «غير معروف», never a raw id and
// never invented. Display only; no estate or frozen-economy number
// changed.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { formatEstateDistributionAr } from '../src/game/inheritance';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { EstateRecord } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (line: string) => line.split(/\s+/).filter(Boolean).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1938, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31938-estate-heir-unknown-name-test.ts'"));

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
  primaryHeirId: 70,
  custodianId: 71,
  shares: [
    {
      heirId: 70, relationAr: 'الابن', weight: 0, gold: 5, silver: 530,
      fractionNum: 1, fractionDen: 4, inTrust: true,
      cubeIds: [], outfitCount: 0,
    },
    {
      heirId: 71, relationAr: 'الزوجة', weight: 0, gold: 2, silver: 250,
      fractionNum: 1, fractionDen: 8, inTrust: false,
      cubeIds: [], outfitCount: 0,
    },
  ],
  toPalace: 0,
  outfitsDonated: 0,
  homeCubeId: null,
};

// Both heirs missing from citizen/eternal records: declared unknown.
const missing = formatEstateDistributionAr(estate, () => null);
ok('missing son declared unknown, no raw id',
  missing.includes('الابن غير معروف:') &&
  !missing.some((l) => l.includes('#70')),
  JSON.stringify(missing));
ok('missing wife declared unknown, no raw id',
  missing.includes('الزوجة غير معروف:') &&
  !missing.some((l) => l.includes('#71')),
  JSON.stringify(missing));
ok('share facts still shown for unknown heir',
  missing.includes('5 ذهب و30 فضة (أمانة لدى القصر حتى الرشد)') &&
  missing.includes('النصيب الشرعي 1/4 من التركة'),
  JSON.stringify(missing));

// A known heir keeps his real name; only the missing one is unknown.
const mixed = formatEstateDistributionAr(
  estate, (id) => (id === 70 ? 'سامي المغربي' : null));
ok('known heir keeps real name',
  mixed.includes('الابن سامي المغربي:') &&
  mixed.includes('الزوجة غير معروف:'),
  JSON.stringify(mixed));

ok('every estate line under 12 words',
  [...missing, ...mixed].every((l) => words(l) < 12),
  JSON.stringify([...missing, ...mixed].filter((l) => words(l) >= 12)));

const src = readFileSync('src/game/inheritance.ts', 'utf8');
ok('no raw heir id template left',
  !src.includes('nameOf(s.heirId) ?? `#${s.heirId}`'));

// 60 ticks stay sound.
const T = Date.UTC(2026, 11, 21, 12);
let t = createFreshGameState(T, 11, createSeededRng(11));
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `gold=${t.gold} pop=${t.population}`);

console.log(fail === 0 ? `v31938 OK ${pass}/${pass}` : `v31938 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
