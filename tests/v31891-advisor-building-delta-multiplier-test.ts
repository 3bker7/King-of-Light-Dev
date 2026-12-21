// V3.1891 — advisor daily building-delta lines glued a bare
// multiplier to the counted noun («أضفت بيت إلى المملكة
// ×2 مبنيان» / «أُزيل بيت من المملكة ×3 مبانٍ») while the
// visit building summary names it plainly («بيت 2 مبنيان»,
// V3.1871). Drop the multiplier; same counted form. Display
// only; no reward or frozen-economy number changed.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import {
  computeDailyBriefing,
  type DailyBriefingInput,
} from '../src/game/advisor';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (line: string) => line.split(/\s+/).filter(Boolean).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1891, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31891-advisor-building-delta-multiplier-test.ts'"));

const s = createFreshGameState(1767225600000, 11, createSeededRng(11));

function input(
  housesNow: number,
  housesBefore: number
): DailyBriefingInput {
  const cubes = s.cubes.map((c) => ({ ...c }));
  // Neutralise every theme, then plant exactly housesNow houses.
  for (const c of cubes) {
    c.themeId = null;
    c.secondThemeId = null;
  }
  let planted = 0;
  for (const c of cubes) {
    if (planted >= housesNow) break;
    c.owner = 'player';
    c.themeId = 'house';
    planted++;
  }
  return {
    day: 2,
    snapshot: {
      day: 2,
      gold: Math.floor(s.gold),
      population: s.population,
      built: { house: housesBefore },
    },
    cubes,
    citizens: s.citizens,
    warehouse: s.warehouse,
    prices: s.prices,
    gold: s.gold,
    population: s.population,
    satisfaction: s.satisfaction,
    hungerFlag: false,
    taxPolicy: s.taxPolicy,
    citizenWealth: s.citizenWealth,
    ledger: [],
    marketStory: [],
    births: 0,
    arrivals: 0,
    emigrated: 0,
    villagesJoined: [],
    wagePaidGold: 0,
    wageDueGold: 0,
    wageWorkers: 0,
    monthPayrollPaid: 0,
    monthPayrollWorkers: 0,
    arrears: 0,
    bankLoans: [],
    inflationIndex: 100,
    pendingArrivals: 0,
    totalMonths: 1,
    chains: s.chains,
    peoplesBank: s.peoplesBank,
    palaceGold: s.palaceOfPeople.gold,
    lastMonthStats: s.lastMonthStats,
  } as DailyBriefingInput;
}

const lines = (now: number, before: number) =>
  computeDailyBriefing(input(now, before)).events.map((e) => e.textAr);

const added2 = lines(2, 0);
ok('added two houses named plainly',
  added2.includes('أضفت إلى المملكة: بيت 2 مبنيان'), added2.join(' | '));
const added3 = lines(3, 0);
ok('added three houses named plainly',
  added3.includes('أضفت إلى المملكة: بيت 3 مبانٍ'), added3.join(' | '));
const added11 = lines(11, 0);
ok('added eleven houses named plainly',
  added11.includes('أضفت إلى المملكة: بيت 11 مبنى'), added11.join(' | '));
const removed2 = lines(0, 2);
ok('removed two houses named plainly',
  removed2.includes('أُزيل من المملكة: بيت 2 مبنيان'), removed2.join(' | '));
const removed3 = lines(0, 3);
ok('removed three houses named plainly',
  removed3.includes('أُزيل من المملكة: بيت 3 مبانٍ'), removed3.join(' | '));
ok('no bare multiplier on delta lines',
  [...added2, ...added3, ...added11, ...removed2, ...removed3]
    .every((l) => !l.includes('×')),
  [...added2, ...removed2].join(' | '));
ok('delta lines under 12 words',
  [...added2, ...added3, ...added11, ...removed2, ...removed3]
    .filter((l) => l.includes('المملكة:'))
    .every((l) => words(l) < 12));

// Source scan: the multiplier form is gone from both branches.
const advisor = readFileSync('src/game/advisor.ts', 'utf8');
ok('source has no multiplier delta',
  !advisor.includes('×${buildingsCountAr'), 'multiplier delta remains');

// 60 ticks stay sound.
let t = createFreshGameState(1767225600000, 11, createSeededRng(11));
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `gold=${t.gold} pop=${t.population}`);

console.log(fail === 0 ? `v31891 OK ${pass}/${pass}` : `v31891 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
