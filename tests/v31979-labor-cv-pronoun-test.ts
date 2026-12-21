// V3.1979 — labor-office no-CV line printed a fixed singular
// pronoun after every count («3 عاطلين لسه سيرته مش نشطة»,
// dual likewise), while the counted noun itself varies. Now via
// theirCvAr («سيرته/سيرتهما/سيرهم», eleven keeps plural).
// Display only; no unemployment or frozen-economy number moves.
import { readFileSync } from 'node:fs';
import { theirCvAr } from '../src/game/countNounAr';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { jobsSkillUnemploymentView } from '../src/game/laborOffice';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Citizen } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1979, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31979-labor-cv-pronoun-test.ts'"));

ok('cv pronoun 1/2/3/11 forms',
  theirCvAr(1) === 'سيرته' && theirCvAr(2) === 'سيرتهما'
  && theirCvAr(3) === 'سيرهم' && theirCvAr(11) === 'سيرهم');

const fresh = createFreshGameState(Date.UTC(2026, 11, 15, 12));
const TM = fresh.totalMonths;
const template = fresh.citizens[0];
const lineFor = (n: number): string => {
  const citizens: Citizen[] = Array.from({ length: n }, (_, i) => ({
    ...template,
    id: 1000 + i,
    spouseId: null,
    parentIds: null,
    jobCubeId: null,
    jobSlot: null,
    jobThemeId: null,
    employerId: null,
    skills: undefined,
    cvFiled: false,
    cvFiledMonth: null,
    birthMonth: TM - 30,
  }));
  const view = jobsSkillUnemploymentView(citizens, [], n, TM);
  return view.linesAr.find((l) => l.includes('مش نشطة')) ?? '';
};

ok('one unemployed keeps singular pronoun',
  lineFor(1).includes('1 عاطل لسه سيرته مش نشطة'), lineFor(1));
ok('two unemployed take dual pronoun',
  lineFor(2).includes('2 عاطلان لسه سيرتهما مش نشطة'), lineFor(2));
ok('three unemployed take plural pronoun',
  lineFor(3).includes('3 عاطلين لسه سيرهم مش نشطة'), lineFor(3));
ok('eleven unemployed keep plural pronoun',
  lineFor(11).includes('11 عاطلًا لسه سيرهم مش نشطة'), lineFor(11));
ok('line under 12 words',
  [1, 2, 3, 11].every((n) =>
    lineFor(n).split(/\s+/).filter(Boolean).length < 12));

const src = readFileSync('src/game/laborOffice.ts', 'utf8');
ok('source uses theirCvAr for no-CV line',
  src.includes('لسه ${theirCvAr(unemployedWithoutCv)} مش نشطة'));
ok('no fixed singular pronoun left',
  !src.includes('لسه سيرته مش نشطة'));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks sound', Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(fail === 0 ? `v31979 OK ${pass}/${pass}` : `v31979 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
