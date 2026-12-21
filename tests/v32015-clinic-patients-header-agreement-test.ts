// V3.2015 — Inspector clinic header printed fixed plural
// «المرضى دلوقتي» for every sick count: one read
// «المرضى دلوقتي: 1 مريض» and two «المرضى دلوقتي:
// 2 مريضان», while sibling counted headers agree with
// their count (V3.2013/V3.2014). The header noun now
// agrees via countedVerbAr: «المريض دلوقتي» at one and
// eleven, dual at two, plural kept at zero and three.
// Display only; no clinic rule or frozen-economy number
// moves.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { countedVerbAr, patientsCountAr } from '../src/game/countNounAr';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 2015, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v32015-clinic-patients-header-agreement-test.ts'"));

const src = readFileSync('src/components/Inspector.tsx', 'utf8');
ok('header noun agrees via countedVerbAr',
  src.includes("countedVerbAr(clinicView.kingdomSick, 'المريض', 'المريضان', 'المرضى')"));
ok('no fixed plural header left',
  !src.includes('المرضى دلوقتي: {patientsCountAr(clinicView.kingdomSick)}'));

const header = (n: number) =>
  `${countedVerbAr(n, 'المريض', 'المريضان', 'المرضى')} دلوقتي: ${patientsCountAr(n)}`;
const cases: Array<[number, string]> = [
  [0, 'المرضى دلوقتي: 0 مريض'],
  [1, 'المريض دلوقتي: 1 مريض'],
  [2, 'المريضان دلوقتي: 2 مريضان'],
  [3, 'المرضى دلوقتي: 3 مرضى'],
  [11, 'المريض دلوقتي: 11 مريضًا'],
];
for (const [n, expected] of cases) {
  ok(`header agrees at ${n}`, header(n) === expected, header(n));
  ok(`header under 12 words at ${n}`, words(header(n)) < 12, header(n));
}

let state = createFreshGameState(Date.UTC(2026, 11, 21, 12), 7,
  createSeededRng(7));
for (let i = 0; i < 60; i++) {
  state = gameReducer(state, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(state.gold) && state.population > 0,
  `gold=${state.gold} pop=${state.population}`);

console.log(fail === 0 ? `v32015 OK ${pass}/${pass}` : `v32015 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
