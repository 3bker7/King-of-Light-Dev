// V3.900 — royal wage grant ignored the wealth taper: the face
// says «بتقل كل ما المواطن اغتنى / وبتقف عند الأغنياء تمامًا» and
// the private path (applyWageTaxTransform) tapers 140->420, but
// wageSettlement transformSilver added the full percent to every
// crown worker however rich. Same taper, no new numbers.
import { createFreshGameState } from '../src/game/gameState';
import { settleMonthlyAdvance } from '../src/game/wageSettlement';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'}  ${n} ${c ? '' : d}`);
};

const grantFor = (wealth: number) => {
  const s = createFreshGameState(42);
  const citizens = s.citizens.map((c) => ({ ...c, wealth }));
  return settleMonthlyAdvance({
    citizens, cubes: s.cubes, population: s.population,
    minimumWageGold: 12,
    taxPolicy: { mode: 'grant', percent: 50 },
    treasury: { gold: 100000, silver: 0 }, palaceGold: 0,
    arrears: { gold: 0, silver: 0 },
    totalMonths: s.totalMonths, boundaryDay: 31,
  });
};

const poor = grantFor(0);
check('poor crew: full grant', poor.grantsPaidSilver === 4500,
  `grant=${poor.grantsPaidSilver}`);
const mid = grantFor(280);
check('mid wealth 280: half grant (taper)', mid.grantsPaidSilver === 2250,
  `grant=${mid.grantsPaidSilver}`);
const rich = grantFor(500);
check('rich crew: grant stops', rich.grantsPaidSilver === 0,
  `grant=${rich.grantsPaidSilver}`);
check('wages themselves unchanged',
  poor.dueSilver === 9000 && rich.dueSilver === 9000);
check('version bumped', Number(GAME_VERSION.replace('V3.', '')) >= 900, GAME_VERSION);

console.log(fail ? `${fail} FAIL (${pass} pass)` : `v3900 ok ${pass}/${pass}`);
process.exit(fail ? 1 : 0);
