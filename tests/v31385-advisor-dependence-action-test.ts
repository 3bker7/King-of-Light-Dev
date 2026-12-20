// V3.1385 — the monthly advisor summary's dependence line is
// high severity when one beneficial owner holds most dependence
// («نقطة ارتكاز واحدة خطرة») but carried no action, against
// احمد's order that advice takes us to the place. The line now
// focuses the top owner's own intermediary cube; a contract-only
// single point prepares building an alternative shop, the very
// remedy its own text names («البديل: مورد بمالك آخر»).
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createInitialPrices } from '../src/game/constants';
import { computeAdvisorBriefing } from '../src/game/advisor';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1385, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31385-advisor-dependence-action-test.ts'"));

const s: any = createFreshGameState(1_700_000_000_000, 4242);

const monthly = (over: any = {}) =>
  computeAdvisorBriefing({
    month: 3, arrears: 0, bankLoans: [], inflationIndex: 100,
    lastMonthStats: { unmetFood: 0 },
    citizens: s.citizens, totalMonths: 24,
    peoplesBank: s.peoplesBank, cubes: s.cubes,
    prices: createInitialPrices(), gold: 1000,
    palaceGold: 0, palaceSilver: 0, treasurySilver: 0,
    citizenWealth: 0, population: s.population, satisfaction: 85,
    warehouse: s.warehouse, pendingArrivals: 0, playerLevel: 2,
    provinces: [], provinceEvents: [],
    ...over,
  } as never).lines;

const dep = (lines: any[]) =>
  lines.find((l: any) =>
    l.textAr.includes('نقطة ارتكاز واحدة') ||
    l.textAr.includes('الاعتماد على غيرك'));

// One owner holds every intermediary: high line focuses his place.
const single = s.cubes.map((c: any, i: number) => i < 3
  ? { ...c, privateOwnerId: 7, themeId: 'shop', secondThemeId: null, degraded: false }
  : { ...c, privateOwnerId: null });
const singleLine: any = dep(monthly({ cubes: single }));
ok('single point named', !!singleLine &&
  singleLine.textAr.includes('نقطة ارتكاز واحدة خطرة'),
  JSON.stringify(monthly({ cubes: single }).map((l: any) => l.textAr)));
ok('single point high', singleLine?.severity === 'high',
  singleLine?.severity);
ok('single point focuses owner place',
  singleLine?.action?.type === 'focus_cube' &&
    single.slice(0, 3).some((c: any) => c.id === singleLine.action.cubeId),
  JSON.stringify(singleLine?.action));

// Top owner in second halves only: still his place, not the
// minority owner's first-half shop.
const secondHalf = s.cubes.map((c: any, i: number) =>
  i < 2
    ? { ...c, privateOwnerId: 7, themeId: null, secondThemeId: 'clothing_shop', degraded: false }
    : i === 2
      ? { ...c, privateOwnerId: 8, themeId: 'shop', secondThemeId: null, degraded: false }
      : { ...c, privateOwnerId: null });
const secondLine: any = dep(monthly({ cubes: secondHalf }));
ok('second-half single point focuses top owner',
  secondLine?.action?.type === 'focus_cube' &&
    secondHalf.slice(0, 2).some((c: any) => c.id === secondLine.action.cubeId),
  JSON.stringify(secondLine?.action));

// Contract-only single point: no intermediary cube to focus, so
// the line prepares the alternative shop its text names.
const noPrivate = s.cubes.map((c: any) => ({ ...c, privateOwnerId: null }));
const contractLine: any = dep(monthly({
  cubes: noPrivate,
  supplyContracts: [{
    status: 'promised', quantity: 10, deliveredQuantity: 0,
    counterpartyCitizenId: 7,
  }],
}));
ok('contract single point named high',
  contractLine?.severity === 'high' &&
    contractLine.textAr.includes('نقطة ارتكاز واحدة خطرة'),
  JSON.stringify(contractLine));
ok('contract single point prepares alternative shop',
  contractLine?.action?.type === 'arm_theme' &&
    contractLine.action.themeId === 'shop',
  JSON.stringify(contractLine?.action));

// Contract-heavy owner outweighs a minority shop owner: never
// focus the wrong man's place.
const mixedLine: any = dep(monthly({
  cubes: s.cubes.map((c: any, i: number) => i === 0
    ? { ...c, privateOwnerId: 7, themeId: 'shop', secondThemeId: null, degraded: false }
    : { ...c, privateOwnerId: null }),
  supplyContracts: [0, 1].map(() => ({
    status: 'promised', quantity: 100, deliveredQuantity: 0,
    counterpartyCitizenId: 99,
  })),
}));
ok('contract-heavy single point prepares alternative shop',
  mixedLine?.action?.type === 'arm_theme' &&
    mixedLine.action.themeId === 'shop',
  JSON.stringify(mixedLine?.action));

// Diverse owners: info line stays buttonless, no false alarm.
const diverse = s.cubes.map((c: any, i: number) => i < 3
  ? { ...c, privateOwnerId: 7 + i, themeId: 'shop', secondThemeId: null, degraded: false }
  : { ...c, privateOwnerId: null });
const diverseLine: any = dep(monthly({ cubes: diverse }));
ok('diverse dependence info no action',
  diverseLine?.severity === 'info' && diverseLine?.action?.type === 'none',
  JSON.stringify(diverseLine));

// No intermediaries at all: honest unpublished info, buttonless.
const emptyLine: any = dep(monthly({ cubes: noPrivate }));
ok('empty dependence info no action',
  emptyLine?.severity === 'info' && emptyLine?.action?.type === 'none',
  JSON.stringify(emptyLine));

for (const line of [singleLine, secondLine, contractLine]) {
  if (!line) continue;
  for (const part of line.textAr.split('\n')) {
    ok('dependence line under 12 words',
      part.split(/\s+/).filter(Boolean).length < 12, part);
  }
}

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);

console.log(`\n==== V31385 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
