// V3.1710 — population-cause lines printed one fixed counted
// form for every births/arrivals/deaths/emigrated/net count
// («3 مولود جديد», «3 وافد جديد», «3 وفاة»,
// «3 مواطنًا غادر المملكة», «صافي الزيادة 3 مواطنًا»), while
// Arabic 3-10 takes the plural, 2 the dual, 1 the singular and
// 11-99 the accusative singular via the V3.1689 countedNounAr
// helper. Display only.
import { readFileSync } from 'node:fs';
import { populationCausesLinesAr } from '../src/game/family';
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

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1710, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31710-population-causes-counted-noun-test.ts'"));

const few = populationCausesLinesAr(
  { births: 3, arrivals: 5, deaths: 4, emigrated: 3 }).join('\n');
ok('births 3 plural', few.includes('3 مواليد جدد'), few);
ok('arrivals 5 plural', few.includes('5 وافدين جدد'), few);
ok('deaths 4 plural', few.includes('4 وفيات'), few);
ok('emigrated 3 plural', few.includes('3 مواطنين غادروا المملكة'), few);
ok('net +1 singular', few.includes('صافي الزيادة 1 مواطن'), few);

const dual = populationCausesLinesAr(
  { births: 2, arrivals: 2, deaths: 2, emigrated: 2 }).join('\n');
ok('births 2 dual', dual.includes('2 مولودان جديدان'), dual);
ok('arrivals 2 dual', dual.includes('2 وافدان جديدان'), dual);
ok('deaths 2 dual', dual.includes('2 وفاتان'), dual);
ok('emigrated 2 dual', dual.includes('2 مواطنان غادرا المملكة'), dual);

const one = populationCausesLinesAr(
  { births: 1, arrivals: 1, deaths: 1, emigrated: 1 }).join('\n');
ok('births 1 singular', one.includes('1 مولود جديد'), one);
ok('arrivals 1 singular', one.includes('1 وافد جديد'), one);
ok('deaths 1 singular', one.includes('1 وفاة'), one);
ok('emigrated 1 singular', one.includes('1 مواطن غادر المملكة'), one);

const many = populationCausesLinesAr(
  { births: 11, arrivals: 12, deaths: 11, emigrated: 11 }).join('\n');
ok('births 11 accusative', many.includes('11 مولودًا جديدًا'), many);
ok('arrivals 12 accusative', many.includes('12 وافدًا جديدًا'), many);
ok('deaths 11 accusative', many.includes('11 وفاة'), many);
ok('emigrated 11 accusative',
  many.includes('11 مواطنًا غادر المملكة'), many);
ok('net +1 singular (many)', many.includes('صافي الزيادة 1 مواطن'), many);

const up = populationCausesLinesAr(
  { births: 5, arrivals: 0, deaths: 0, emigrated: 0 }).join('\n');
ok('net +5 plural', up.includes('صافي الزيادة 5 مواطنين'), up);
const down = populationCausesLinesAr(
  { births: 0, arrivals: 0, deaths: 2, emigrated: 1 }).join('\n');
ok('net -3 plural', down.includes('صافي النقصان 3 مواطنين'), down);

const allLines = [few, dual, one, many, up, down]
  .flatMap((l) => l.split('\n'));
ok('every line under 12 words',
  allLines.every((l) => words(l) < 12),
  allLines.filter((l) => words(l) >= 12).join(' | '));

// Source scan: no raw fixed-form count remains in the face.
const src = readFileSync('src/game/family.ts', 'utf8');
ok('no raw counted form in family.ts',
  !/\} (مولود جديد|وافد جديد|وفاة|مواطنًا)(?![\u0600-\u06FF])/.test(src),
  'raw form remains');

let sim = createFreshGameState(Date.UTC(2026, 11, 20, 12), 7,
  createSeededRng(7));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60-tick simulation sound',
  Number.isFinite(sim.gold) && sim.citizens.length > 0,
  `gold=${sim.gold} pop=${sim.citizens.length}`);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
