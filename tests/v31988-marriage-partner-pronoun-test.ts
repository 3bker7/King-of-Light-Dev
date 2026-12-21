// V3.1988 — the marriage-office possible-partner line printed a
// fixed plural pronoun before every count («لهم شريك ممكن 2
// مواطنان»), so the dual disagreed, while sibling lines agree
// through forThemAr (V3.1968/V3.1973). Now: zero keeps «لهم»,
// two reads «لهما», plural counts keep «لهم». Display only; no
// marriage rule or frozen-economy number moves.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { marriageFormationView } from '../src/game/marriageOffice';
import { forThemAr } from '../src/game/countNounAr';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Citizen } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1988, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31988-marriage-partner-pronoun-test.ts'"));

const fresh = createFreshGameState(Date.UTC(2026, 11, 20, 12), 4242);
const TM = 100;
const template = fresh.citizens[0];
function citizen(over: Partial<Citizen>): Citizen {
  return {
    ...template,
    spouseId: null,
    parentIds: null,
    jobCubeId: null,
    jobSlot: null,
    jobThemeId: null,
    employerId: null,
    homeCubeId: null,
    householdId: 9000 + (over.id ?? 0),
    wealth: 0,
    memories: [],
    housingRequestMonth: TM,
    marriedMonth: null,
    birthMonth: TM - 30,
    cvFiled: true,
    cvFiledMonth: TM,
    ...over,
  };
}
const partnerLine = (citizens: Citizen[]): string =>
  marriageFormationView(citizens, TM).linesAr
    .find((l) => l.includes('شريك ممكن') && l.includes('من')) ?? '';

ok('zero keeps plural pronoun',
  partnerLine([]) === 'لهم شريك ممكن 0 مواطن من 0 زوج ممكن.',
  partnerLine([]));
const pair = [citizen({ id: 100, gender: 'm' }), citizen({ id: 101, gender: 'f' })];
ok('two citizens dual pronoun',
  partnerLine(pair) === 'لهما شريك ممكن 2 مواطنان من 1 زوج ممكن.',
  partnerLine(pair));
const twoPairs = [
  ...pair,
  citizen({ id: 102, gender: 'm' }),
  citizen({ id: 103, gender: 'f' }),
];
ok('four citizens plural pronoun',
  partnerLine(twoPairs).startsWith('لهم شريك ممكن 4 مواطنين من '),
  partnerLine(twoPairs));
ok('no fixed plural before dual',
  !partnerLine(pair).startsWith('لهم شريك ممكن 2 مواطنان'),
  partnerLine(pair));
ok('helper forms 1/2/3/11',
  forThemAr(1) === 'له' && forThemAr(2) === 'لهما' &&
  forThemAr(3) === 'لهم' && forThemAr(11) === 'لهم');
ok('lines each under 12 words',
  [[], pair, twoPairs].every(
    (c) => partnerLine(c).split(/\s+/).filter(Boolean).length < 12));

const src = readFileSync('src/game/marriageOffice.ts', 'utf8');
ok('source agrees pronoun with count',
  src.includes("withPossiblePartner === 0 ? 'لهم' : forThemAr(withPossiblePartner)"));
ok('no fixed pronoun in source',
  !src.includes('`لهم شريك ممكن ${citizensCountAr(withPossiblePartner)}'));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks sound', Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(fail === 0 ? `v31988 OK ${pass}/${pass}` : `v31988 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
