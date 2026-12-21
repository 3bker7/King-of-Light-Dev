// V3.1667 — marriage-office counts printed bare with no unit:
// single-adult total, with/without a possible partner, the
// individually-eligible count and the four no-partner reason
// counts all ended in naked numbers, while the lines beside
// them name «رجال/نساء/زوج/عقود». Name citizens on each count.
// Display only, no economy number changed.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { marriageFormationView } from '../src/game/marriageOffice';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Citizen } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1667, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31667-marriage-count-units-test.ts'"));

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

// A possible pair: total and with-partner counts name citizens.
const pair = marriageFormationView(
  [citizen({ id: 100, gender: 'm' }), citizen({ id: 101, gender: 'f' })],
  TM
);
ok('single total names citizens',
  pair.linesAr.some((l) =>
    /^عزاب بالغون 2 مواطنان \(1 رجل و1 امرأة\)$/.test(l)),
  pair.linesAr.join(' | '));
ok('with possible partner names citizens',
  pair.linesAr.some((l) =>
    /^لهما شريك ممكن 2 مواطنان من 1 زوج ممكن\.$/.test(l)),
  pair.linesAr.join(' | '));

// Siblings only: without-partner, eligible and relatives counts.
const siblings = marriageFormationView(
  [
    citizen({ id: 300, gender: 'm', parentIds: [900, 901] }),
    citizen({ id: 301, gender: 'f', parentIds: [900, 901] }),
  ],
  TM
);
ok('without partner and eligible name citizens',
  siblings.linesAr.some((l) =>
    /^بلا شريك ممكن 2 مواطنان، مؤهلون فرديًا 2 مواطنان\.$/.test(l)),
  siblings.linesAr.join(' | '));
ok('only-relatives reason names citizens',
  siblings.linesAr.some((l) =>
    /^2 مواطنان اللي موجودين من الجنس التاني قريباهما القريبان$/.test(l)),
  siblings.linesAr.join(' | '));

// Same gender only: missing-opposite reason count.
const sameGender = marriageFormationView(
  [citizen({ id: 310, gender: 'm' }), citizen({ id: 311, gender: 'm' })],
  TM
);
ok('no-opposite reason names citizens',
  sameGender.linesAr.some((l) =>
    /^2 مواطنان مفيش أعزب بالغ من الجنس التاني لهما$/.test(l)),
  sameGender.linesAr.join(' | '));

// Neither employed nor CV: responsibility reason count.
const noWork = marriageFormationView(
  [
    citizen({ id: 330, gender: 'm', cvFiled: false, cvFiledMonth: null }),
    citizen({ id: 331, gender: 'f', cvFiled: false, cvFiledMonth: null }),
  ],
  TM
);
ok('responsibility reason names citizens',
  noWork.linesAr.some((l) =>
    /^2 مواطنان شرط الشغل أو السيرة الذاتية غير متوفر$/.test(l)),
  noWork.linesAr.join(' | '));

// The fourth reason (other recorded blocker) names citizens too.
const src = readFileSync('src/game/marriageOffice.ts', 'utf8');
ok('blocked-other reason names citizens',
  src.includes('${citizensCountAr(blockedOther)} ${preventingThemAr(blockedOther)} سبب مسجل تاني في ${theirRecordsAr(blockedOther)}'));

const allLines = [
  ...pair.linesAr, ...siblings.linesAr,
  ...sameGender.linesAr, ...noWork.linesAr,
];
ok('every marriage line under 12 words',
  allLines.every((l) => words(l) < 12),
  allLines.filter((l) => words(l) >= 12).join(' | '));

// 60-tick simulation stays sound.
let state = createFreshGameState(Date.UTC(2026, 11, 20, 12), 7,
  createSeededRng(7));
for (let i = 0; i < 60; i++) {
  state = gameReducer(state, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(state.gold) && state.population > 0,
  `gold=${state.gold} pop=${state.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
