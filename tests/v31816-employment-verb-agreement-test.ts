// V3.1816 — employment faces kept a bare employed count and a
// fixed plural verb («1 من 3 بالغين بيشتغلوا», «2 عاملان
// بيشتغلوا», «2 مواطنان شغلهم واقف… مش بيشتغلوا ولا بيقبضوا»),
// while 1 takes the singular verb, 2 the dual and 11-99 the
// singular again (countedVerbAr, V3.1812). Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { civilRegistryView, satisfactionReasons } from '../src/game/hudDetails';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Citizen, Cube, GameState } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1816, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31816-employment-verb-agreement-test.ts'"));

const fresh = createFreshGameState(1_700_000_000_000, 4242);
const TM = 100;
const cube = (over: Partial<Cube>): Cube => ({
  ...fresh.cubes[0], owner: 'player', themeId: null,
  secondThemeId: null, privateOwnerId: null, degraded: false, ...over,
});
const citizen = (over: Partial<Citizen>): Citizen => ({
  ...fresh.citizens[0], birthMonth: TM - 30, jobCubeId: null,
  jobSlot: null, jobThemeId: null, employerId: null,
  spouseId: null, illness: null, ...over,
});

// `employed` adults seated on standing farms (crew 2 each) plus
// `idle` unseated adults; satisfaction reason names both counts.
const stateWith = (employed: number, idle: number, degraded = false) => {
  const farms = Math.max(1, Math.ceil(employed / 2));
  const cubes: Cube[] = Array.from({ length: farms }, (_, i) =>
    cube({ id: 10 + i, themeId: 'farm', degraded }));
  const citizens: Citizen[] = [
    ...Array.from({ length: employed }, (_, i) => citizen({
      id: 100 + i, jobCubeId: 10 + Math.floor(i / 2),
      jobSlot: 0, jobThemeId: 'farm',
    })),
    ...Array.from({ length: idle }, (_, i) => citizen({ id: 200 + i })),
  ];
  return {
    ...fresh, totalMonths: TM, cubes, citizens,
    population: citizens.length, arrears: 0,
  } as GameState;
};
const reason = (employed: number, idle: number) =>
  satisfactionReasons(stateWith(employed, idle))
    .find((r) => r.id === 'employment')?.reasonAr ?? '';

for (const [employed, idle, phrase] of [
  [0, 3, '0 مواطن من 3 بالغين بيشتغلوا.'],
  [1, 2, '1 مواطن من 3 بالغين بيشتغل.'],
  [2, 1, '2 مواطنان من 3 بالغين بيشتغلان.'],
  [3, 0, '3 مواطنين من 3 بالغين بيشتغلوا.'],
  [11, 0, '11 مواطنًا من 11 بالغًا بيشتغل.'],
] as const) {
  ok(`satisfaction verb agrees ${employed}`,
    reason(employed, idle) === phrase, reason(employed, idle));
  ok(`satisfaction line under 12 words ${employed}`,
    words(reason(employed, idle)) < 12, reason(employed, idle));
}

// Civil registry العمل line: workers, unemployed and stopped
// possessive/verbs agree with their counts.
const registry = (employed: number, idle: number, degraded = false) =>
  civilRegistryView(stateWith(employed, idle, degraded))
    .linesAr.join('\n');
ok('registry one worker singular',
  registry(1, 2).includes('العمل: 1 عامل بيشتغل فعلًا'), registry(1, 2));
ok('registry two workers dual',
  registry(2, 1).includes('العمل: 2 عاملان بيشتغلان فعلًا'), registry(2, 1));
ok('registry eleven workers singular verb',
  registry(11, 0).includes('العمل: 11 عاملًا بيشتغل فعلًا'), registry(11, 0));
ok('registry two unemployed dual',
  registry(1, 2).includes('2 عاطلان من سن الشغل'), registry(1, 2));
ok('registry unemployed verb dual',
  /مش\s+بيشتغلان\./.test(registry(1, 2)), registry(1, 2));
ok('registry eleven unemployed singular verb',
  /مش\s+بيشتغل\./.test(registry(0, 11)), registry(0, 11));
ok('registry two stopped dual possessive and verbs',
  registry(2, 0, true).includes(
    '2 مواطنان شغلهما واقف صيانة، مش بيشتغلان ولا بيقبضان.'),
  registry(2, 0, true));
ok('registry one stopped singular possessive and verbs',
  registry(1, 0, true).includes(
    '1 مواطن شغله واقف صيانة، مش بيشتغل ولا بيقبض.'),
  registry(1, 0, true));
for (const text of [registry(1, 2), registry(11, 0), registry(2, 0, true)]) {
  for (const part of text.split('\n')) {
    ok('registry line under 12 words', words(part) < 12, part);
  }
}

const src = readFileSync('src/game/hudDetails.ts', 'utf8');
ok('no bare employed count', !src.includes('${employed} من'));
ok('no fixed plural working verb',
  !src.includes('بيشتغلوا فعلًا') && !src.includes('شغلهم واقف'));

let sim = createFreshGameState(1_700_000_000_000, 4242, undefined, true, undefined, true);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as never);
ok('60 ticks sound',
  Number.isFinite(sim.gold) && sim.population > 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
