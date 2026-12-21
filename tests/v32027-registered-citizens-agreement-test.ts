// V3.2027 — the citizen-food registered line printed a fixed
// plural label «المواطنون المسجلون: 1 مواطن» and «2 مواطنان»
// and «11 مواطنًا» on the citizen card / HUD details face.
// The label now agrees with the count via countedVerbAr
// (singular 1/11, dual 2, plural 3-10), matching the counted
// headers of V3.2013-V3.2023. Display only; no food score,
// need, citizen logic or frozen-economy number moves.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { citizenFoodNeedVarietyEffectView } from '../src/game/needs';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Citizen, GameState } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 2027, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v32027-registered-citizens-agreement-test.ts'"));

const base = createFreshGameState(Date.UTC(2026, 11, 21, 12), 7,
  createSeededRng(7));
const lineAt = (n: number): string => {
  const citizens = Array.from({ length: n }, (_, i) => ({
    ...base.citizens[0], id: i + 1, householdId: i + 1,
  })) as Citizen[];
  const state = { ...base, citizens, population: n } as GameState;
  const view = citizenFoodNeedVarietyEffectView(state);
  return view.linesAr.find((l) => l.includes('مسجل')) ?? '';
};

const cases: Array<[number, string]> = [
  [1, 'المواطن المسجل: 1 مواطن'],
  [2, 'المواطنان المسجلان: 2 مواطنان'],
  [4, 'المواطنون المسجلون: 4 مواطنين'],
  [11, 'المواطن المسجل: 11 مواطنًا'],
];
for (const [n, expected] of cases) {
  ok(`registered line at ${n}`, lineAt(n) === expected, lineAt(n));
  ok(`registered line under 12 words at ${n}`,
    words(lineAt(n)) < 12, lineAt(n));
}

const src = readFileSync('src/game/needs.ts', 'utf8');
ok('no fixed plural label in source',
  !src.includes('`المواطنون المسجلون: ${citizensCountAr(citizens.length)}`'));

let state = createFreshGameState(Date.UTC(2026, 11, 21, 12), 7,
  createSeededRng(7));
for (let i = 0; i < 60; i++) {
  state = gameReducer(state, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(state.gold) && state.population > 0,
  `gold=${state.gold} pop=${state.population}`);

console.log(fail === 0 ? `v32027 OK ${pass}/${pass}` : `v32027 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
