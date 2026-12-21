// V3.2035 — civil-registry families heading printed a fixed plural
// «الأسر» before every family count («السجل المدني — الأسر
// (1 أسرة)», «… الأسر (2 أسرتان)»), while counted headers beside
// it agree through countedVerbAr (V3.2013–V3.2034). Now the
// heading agrees («الأسرة (1 أسرة)», «الأسرتان (2 أسرتان)»,
// plural kept at zero/three, singular at eleven). Display only;
// no registry rule or frozen-economy number moves.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { peoplePanelFamilies } from '../src/game/hudDetails';
import { countedVerbAr, familiesCountAr } from '../src/game/countNounAr';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 2035, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v32035-registry-families-header-agreement-test.ts'"));

// 1 and 2 families are really reachable: households group by id.
for (const n of [1, 2, 3, 11]) {
  const citizens = Array.from({ length: n }, (_, i) => ({
    id: i + 1, householdId: i + 1,
  }));
  ok(`families really ${n}`, peoplePanelFamilies(citizens).length === n);
}

const heading = (n: number) =>
  `السجل المدني — ${countedVerbAr(n, 'الأسرة', 'الأسرتان', 'الأسر')} (${familiesCountAr(n)})`;
const cases: Array<[number, string]> = [
  [0, 'السجل المدني — الأسر (0 أسرة)'],
  [1, 'السجل المدني — الأسرة (1 أسرة)'],
  [2, 'السجل المدني — الأسرتان (2 أسرتان)'],
  [3, 'السجل المدني — الأسر (3 أسر)'],
  [11, 'السجل المدني — الأسرة (11 أسرة)'],
];
for (const [n, expected] of cases) {
  ok(`families heading agrees at ${n}`, heading(n) === expected, heading(n));
  ok(`line under 12 words at ${n}`, words(heading(n)) < 12, heading(n));
}

const src = readFileSync('src/components/HudDetailsPanel.tsx', 'utf8');
ok('source uses agreeing families heading',
  src.includes("countedVerbAr(families.length, 'الأسرة', 'الأسرتان', 'الأسر')"));
ok('no fixed families heading left',
  !src.includes('`السجل المدني — الأسر (${familiesCountAr(families.length)})`'));

let state = createFreshGameState(Date.UTC(2026, 11, 21, 12), 7,
  createSeededRng(7));
for (let i = 0; i < 60; i++) {
  state = gameReducer(state, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(state.gold) && state.population > 0,
  `gold=${state.gold} pop=${state.population}`);

console.log(fail === 0 ? `v32035 OK ${pass}/${pass}` : `v32035 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
