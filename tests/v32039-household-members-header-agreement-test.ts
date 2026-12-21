// V3.2039 — citizen-food household-members header printed fixed
// plural «أفراد أسرته: 1 فرد» / «2 فردان» / «11 فردًا», while
// counted headers agree via countedVerbAr (V3.2013–V3.2038).
// Display only; no food need or frozen-economy number moves.
import { readFileSync } from 'node:fs';
import { countedVerbAr, individualsCountAr } from '../src/game/countNounAr';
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

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 2039, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32039-household-members-header-agreement-test.ts'"));

const header = (n: number) =>
  `${countedVerbAr(n, 'فرد أسرته', 'فردا أسرته', 'أفراد أسرته')}: ${individualsCountAr(n)}`;
ok('header forms 1/2/3/11',
  header(1) === 'فرد أسرته: 1 فرد'
  && header(2) === 'فردا أسرته: 2 فردان'
  && header(3) === 'أفراد أسرته: 3 أفراد'
  && header(11) === 'فرد أسرته: 11 فردًا',
  [1, 2, 3, 11].map(header).join(' | '));

const T = Date.UTC(2026, 11, 21, 12);
const MONTH = 100;
const base = createFreshGameState(T, 11, createSeededRng(11));

// n real citizens sharing one household, so the member count is
// the household's true size, never a forged record.
const viewFor = (members: number) => {
  const citizens: Citizen[] = [];
  for (let i = 0; i < members; i++) {
    citizens.push({
      ...base.citizens[0],
      id: i + 1, householdId: 1,
      birthMonth: MONTH - 30,
      jobCubeId: null, jobSlot: 0, jobThemeId: null,
      needHistory7: [], foodPantry: {},
    } as Citizen);
  }
  const state = {
    ...base, citizens,
    population: citizens.length, totalMonths: MONTH, hungerFlag: false,
  } as GameState;
  return citizenFoodNeedVarietyEffectView(state, 1);
};

for (const n of [1, 2, 3, 11]) {
  const view = viewFor(n);
  ok(`household header agrees at ${n}`,
    view.linesAr.includes(header(n)),
    JSON.stringify(view.linesAr.filter((l) => l.includes('أسرته:'))));
  ok(`food lines under 12 words at ${n}`,
    view.linesAr.every((l) =>
      l.split(/\s+/).filter(Boolean).length < 12));
}

const src = readFileSync('src/game/needs.ts', 'utf8');
ok('source counts household header',
  src.includes(
    "countedVerbAr(citizenHouseholdMembers, 'فرد أسرته', 'فردا أسرته', 'أفراد أسرته')"));
ok('no fixed plural header left',
  !src.includes('`أفراد أسرته: ${individualsCountAr(citizenHouseholdMembers)}`'));

let sim: any = createFreshGameState(T, 11, createSeededRng(11));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(fail === 0 ? `v32039 OK ${pass}/${pass}` : `v32039 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
