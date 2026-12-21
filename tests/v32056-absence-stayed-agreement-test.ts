// V3.2056 — away-summary shielded-defections line printed a fixed
// plural verb phrase before every count («ناس كانت هتمشي وفضلت:
// 1 مواطن» / «2 مواطنان» / «11 مواطنًا»), while the counted noun
// itself agrees via citizensCountAr. Now the verb phrase is counted
// the same way («كان هيمشي وفضل» 1/11, «كانا هيمشيان وفضلا» 2,
// «كانوا هيمشوا وفضلوا» 3-10), matching counted headers
// V3.2013–V3.2055. Display only; no absence shield, defection or
// frozen-economy number moves.
import { readFileSync } from 'node:fs';
import { awaySummaryView } from '../src/game/absenceView';
import { countedVerbAr } from '../src/game/countNounAr';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 2056, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32056-absence-stayed-agreement-test.ts'"));

const src = readFileSync('src/game/absenceView.ts', 'utf8');
ok('source stayed verb counted',
  src.includes(
    "countedVerbAr(absence.shieldedDefections, 'كان هيمشي وفضل', 'كانا هيمشيان وفضلا', 'كانوا هيمشوا وفضلوا')"));
ok('source fixed plural gone',
  !src.includes('ناس كانت هتمشي وفضلت: ${citizensCountAr(absence.shieldedDefections)}'));

const lineFor = (n: number): string[] =>
  awaySummaryView({
    elapsedSeconds: 7200,
    resourcesProduced: {},
    payrollPaid: 0,
    absence: {
      goldDelta: 0, silverDelta: 0, arrearsDeltaSilver: 0,
      reputationDelta: 0, shieldedDefections: n,
      dailyWagePaidSilver: 0,
    },
  } as never).linesAr;

ok('stayed 1 singular',
  lineFor(1).includes('1 مواطن كان هيمشي وفضل'), lineFor(1).join(' | '));
ok('stayed 2 dual',
  lineFor(2).includes('2 مواطنان كانا هيمشيان وفضلا'), lineFor(2).join(' | '));
ok('stayed 3 plural kept',
  lineFor(3).includes('3 مواطنين كانوا هيمشوا وفضلوا'), lineFor(3).join(' | '));
ok('stayed 11 singular verb',
  lineFor(11).includes('11 مواطنًا كان هيمشي وفضل'), lineFor(11).join(' | '));
ok('stayed 0 line absent',
  !lineFor(0).some((l) => l.includes('هيمشي')), lineFor(0).join(' | '));

const form = (n: number) =>
  countedVerbAr(n, 'كان هيمشي وفضل', 'كانا هيمشيان وفضلا', 'كانوا هيمشوا وفضلوا');
ok('forms 1/2/3/11',
  form(1) === 'كان هيمشي وفضل' && form(2) === 'كانا هيمشيان وفضلا' &&
  form(3) === 'كانوا هيمشوا وفضلوا' && form(11) === 'كان هيمشي وفضل');
ok('lines under 12 words',
  [0, 1, 2, 3, 11].flatMap(lineFor).every((l) => words(l) < 12));

let t = createFreshGameState(Date.UTC(2026, 11, 21, 12), 11, createSeededRng(11));
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `gold=${t.gold} pop=${t.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
