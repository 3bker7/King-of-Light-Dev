// V3.1973 — the marriage office's no-opposite-single line
// printed a fixed plural pronoun after every count («1 مواطن
// مفيش أعزب بالغ من الجنس التاني ليهم», and the dual too),
// while the bachelor line beside it agrees through forThemAr
// (V3.1968). Now the same helper carries it («له» / «لهما» /
// «ليهم», eleven keeps the plural pronoun). Display only; no
// marriage rule or frozen-economy number moves.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { marriageFormationView } from '../src/game/marriageOffice';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Citizen } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1973, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31973-marriage-no-opposite-pronoun-test.ts'"));

const fresh = createFreshGameState(Date.UTC(2026, 11, 20, 12), 4242);
const TM = 100;
const template = fresh.citizens[0];
function citizen(id: number): Citizen {
  return {
    ...template,
    id,
    gender: 'm',
    spouseId: null,
    parentIds: null,
    jobCubeId: null,
    jobSlot: null,
    jobThemeId: null,
    employerId: null,
    homeCubeId: null,
    householdId: 9000 + id,
    wealth: 0,
    memories: [],
    housingRequestMonth: TM,
    marriedMonth: null,
    birthMonth: TM - 30,
    cvFiled: true,
    cvFiledMonth: TM,
  };
}
function noOppositeLine(count: number): string {
  const citizens = Array.from({ length: count }, (_, i) => citizen(400 + i));
  const view = marriageFormationView(citizens, TM);
  return view.linesAr.find((l) => l.includes('مفيش أعزب بالغ')) ?? '';
}

ok('singular pronoun agrees', noOppositeLine(1)
  === '1 مواطن مفيش أعزب بالغ من الجنس التاني له', noOppositeLine(1));
ok('dual pronoun agrees', noOppositeLine(2)
  === '2 مواطنان مفيش أعزب بالغ من الجنس التاني لهما', noOppositeLine(2));
ok('plural pronoun agrees', noOppositeLine(3)
  === '3 مواطنين مفيش أعزب بالغ من الجنس التاني لهم', noOppositeLine(3));
ok('eleven keeps plural pronoun', noOppositeLine(11)
  === '11 مواطنًا مفيش أعزب بالغ من الجنس التاني لهم', noOppositeLine(11));
ok('line under 12 words',
  [1, 2, 3, 11].every((n) =>
    noOppositeLine(n).split(/\s+/).filter(Boolean).length < 12));

const src = readFileSync('src/game/marriageOffice.ts', 'utf8');
ok('source uses agreeing pronoun helper',
  src.includes('من الجنس التاني ${forThemAr(noOppositeSingle)}'));
ok('no fixed plural pronoun after count',
  !src.includes('من الجنس التاني ليهم`'));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks sound', Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(fail === 0 ? `v31973 OK ${pass}/${pass}` : `v31973 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
