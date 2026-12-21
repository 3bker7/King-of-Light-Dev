// V3.1989 — the housing-office homeless line printed a fixed
// plural pronoun after every count («بلا بيت دائم 1 مواطن، منهم
// …» and «2 مواطنان، منهم …»), so singular and dual disagreed,
// while sibling pronoun lines agree through forThemAr
// (V3.1968/V3.1988). Now fromThemAr agrees («منه» at one,
// «منهما» at two; plural kept at zero and plural counts).
// Display only; no housing rule or frozen-economy number moves.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { housingCapacityView } from '../src/game/housingOffice';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Citizen } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1989, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31989-housing-from-them-pronoun-test.ts'"));

const fresh = createFreshGameState(Date.UTC(2026, 11, 20, 12), 4242);
const TM = 100;
const template = fresh.citizens[0];
function homelessCitizens(n: number): Citizen[] {
  return Array.from({ length: n }, (_, i) => ({
    ...template,
    id: 100 + i,
    spouseId: null,
    parentIds: null,
    homeCubeId: null,
    hotelCubeId: null,
    householdId: 9000 + i,
    wealth: 0,
    memories: [],
    housingRequestMonth: TM,
    marriedMonth: null,
    birthMonth: TM - 30,
  }));
}
const homelessLine = (n: number): string =>
  housingCapacityView(homelessCitizens(n), [], TM).linesAr
    .find((l) => l.startsWith('بلا بيت دائم')) ?? '';

ok('zero keeps plural pronoun',
  homelessLine(0) === 'بلا بيت دائم 0 مواطن، منهم 0 مواطن في فندق',
  homelessLine(0));
ok('one citizen singular pronoun',
  homelessLine(1) === 'بلا بيت دائم 1 مواطن، منه 0 مواطن في فندق',
  homelessLine(1));
ok('two citizens dual pronoun',
  homelessLine(2) === 'بلا بيت دائم 2 مواطنان، منهما 0 مواطن في فندق',
  homelessLine(2));
ok('four citizens plural pronoun',
  homelessLine(4) === 'بلا بيت دائم 4 مواطنين، منهم 0 مواطن في فندق',
  homelessLine(4));
ok('eleven citizens plural pronoun',
  homelessLine(11) === 'بلا بيت دائم 11 مواطنًا، منهم 0 مواطن في فندق',
  homelessLine(11));
ok('lines each under 12 words',
  [0, 1, 2, 4, 11].every(
    (n) => homelessLine(n).split(/\s+/).filter(Boolean).length < 12));

const countSrc = readFileSync('src/game/countNounAr.ts', 'utf8');
ok('helper exists with agreeing forms',
  countSrc.includes('export const fromThemAr') &&
  countSrc.includes("one: 'منه', two: 'منهما', few: 'منهم', many: 'منهم'"));
const src = readFileSync('src/game/housingOffice.ts', 'utf8');
ok('source agrees pronoun with count',
  src.includes("homeless === 0 ? 'منهم' : fromThemAr(homeless)"));
ok('no fixed pronoun in source',
  !src.includes('، منهم ${citizensCountAr(hotelResidents)}'));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks sound', Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(fail === 0 ? `v31989 OK ${pass}/${pass}` : `v31989 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
