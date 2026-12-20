// V3.1414 — a grand market needs three workers. With one or
// two already seated and paid (partial crew, V3.422), the
// advisor first step called it «المحل بلا عامل», and the
// satisfaction food/daily-life reasons called it «السوق الكبير
// بلا عامل» — denying the workers who are there. Every face
// now counts the short crew and names the grand market itself;
// nobody seated keeps the workerless line, a full crew works,
// and maintenance wording still wins.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { advisorShopState, deriveFirstStep } from '../src/game/advisor';
import { satisfactionReasons } from '../src/game/hudDetails';
import { computeStaffing, makeSlotKey } from '../src/game/production';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1414, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31414-grand-market-short-crew-test.ts'"));

const s: any = createFreshGameState(1_700_000_000_000, 4242);
const emptyCubes = s.cubes.map((c: any) => ({
  ...c, themeId: null, secondThemeId: null,
  privateOwnerId: null, degraded: false,
}));
const playerIdx = emptyCubes
  .map((c: any, i: number) => c.owner === 'player' ? i : -1)
  .filter((i: number) => i >= 0);
const [houseIdx, wellIdx, farmIdx, marketIdx] = playerIdx;

const citizens = (count: number, eligible = true) =>
  s.citizens.slice(0, count).map((c: any) => ({
    ...c, cvFiled: eligible, jobCubeId: null, jobSlot: null,
    jobThemeId: null, employerId: null,
    homeCubeId: emptyCubes[houseIdx].id, illness: null,
  }));

const cubesFor = (second: boolean, degraded = false) =>
  emptyCubes.map((c: any, i: number) => {
    if (i === houseIdx) return { ...c, themeId: 'house' };
    if (i === wellIdx) return { ...c, themeId: 'well' };
    if (i === farmIdx) return { ...c, themeId: 'farm' };
    if (i === marketIdx) return {
      ...c,
      themeId: second ? null : 'grand_market',
      secondThemeId: second ? 'grand_market' : null,
      degraded,
    };
    return c;
  });

const stateFor = (cubes: any[], people: any[]) => ({
  ...s, cubes, citizens: people, population: people.length,
  gold: 1000, arrears: 0,
  warehouse: { ...s.warehouse, water: 100000, crops: 100000, bread: 0 },
  chains: { ...s.chains, stores: {} },
  needs: { ...s.needs, food: 40, entertainment: 30 },
  hungerFlag: true,
});

// Farm takes its full crew of two first (staffing priority), so
// 3 citizens leave 1 seated at the market and 4 leave 2.
for (const second of [false, true]) {
  const half = second ? 'second' : 'first';
  for (const seated of [1, 2]) {
    const cubes = cubesFor(second);
    const people = citizens(2 + seated);
    const staffing = computeStaffing(cubes, people.length, people);
    ok(`market partial crew seated ${seated} (${half} half)`,
      staffing.partialSlots?.get(
        makeSlotKey(cubes[marketIdx].id, second ? 1 : 0)) === seated);

    const shop: any = advisorShopState(
      cubes, people, people.length, {});
    ok(`shop state counts short crew ${seated} (${half} half)`,
      shop.partialCrew === seated && shop.neededCrew === 3 &&
        shop.idleNameAr === 'السوق الكبير',
      JSON.stringify(shop));

    const state = stateFor(cubes, people);
    const step: any = deriveFirstStep(state, 2);
    ok(`first step is shop ${seated} (${half} half)`,
      step.id === 'shop', JSON.stringify(step));
    ok(`first step counts short crew ${seated} (${half} half)`,
      step.reasonAr.includes(`طاقمه ناقص: ${seated === 1 ? '1 عامل' : '2 عاملان'} من 3 عمال`),
      step.reasonAr);
    ok(`first step names grand market ${seated} (${half} half)`,
      step.reasonAr.includes('السوق الكبير') &&
        step.buttonAr.includes('السوق الكبير'),
      `${step.reasonAr} / ${step.buttonAr}`);
    ok(`first step never workerless ${seated} (${half} half)`,
      !step.reasonAr.includes('بلا عامل'), step.reasonAr);
    ok(`first step opens market ${seated} (${half} half)`,
      step.action?.type === 'focus_cube' &&
        step.action.cubeId === cubes[marketIdx].id,
      JSON.stringify(step.action));

    const reasons = satisfactionReasons(state);
    for (const id of ['food', 'entertainment']) {
      const reason: any = reasons.find((r: any) => r.id === id);
      ok(`${id} counts short crew ${seated} (${half} half)`,
        (reason?.adviceAr ?? '').includes(
          `طاقمه ناقص: ${seated === 1 ? '1 عامل' : '2 عاملان'} من 3 عمال`),
        reason?.adviceAr ?? '');
      ok(`${id} never workerless ${seated} (${half} half)`,
        !(reason?.adviceAr ?? '').includes('بلا عامل'),
        reason?.adviceAr ?? '');
      ok(`${id} opens market ${seated} (${half} half)`,
        reason?.fix?.kind === 'cube' &&
          reason.fix.cubeId === cubes[marketIdx].id,
        JSON.stringify(reason?.fix));
    }

    for (const text of [step.titleAr, step.reasonAr, step.buttonAr,
      ...reasons
        .filter((r: any) => r.id === 'food' || r.id === 'entertainment')
        .map((r: any) => r.adviceAr ?? '')]) {
      for (const part of text.split('\n')) {
        ok(`line under 12 words (${half} half)`,
          part.split(/\s+/).filter(Boolean).length < 12, part);
      }
      ok(`no English on face (${half} half)`, !/[A-Za-z]/.test(text), text);
    }
  }
}

// Nobody eligible beyond the farm crew: workerless wording stays.
{
  const cubes = cubesFor(false);
  const people = [
    ...citizens(2),
    ...citizens(1, false).map((c: any) => ({ ...c, id: 999001 })),
  ];
  const shop: any = advisorShopState(cubes, people, people.length, {});
  ok('nobody seated counts zero', shop.partialCrew === 0,
    JSON.stringify(shop));
  const step: any = deriveFirstStep(stateFor(cubes, people), 2);
  ok('nobody seated keeps workerless step',
    step.reasonAr.includes('السوق الكبير بلا عامل'), step.reasonAr);
}

// Full crew of three: the market works and is not idle-named.
{
  const cubes = cubesFor(true);
  const people = citizens(5);
  const shop: any = advisorShopState(cubes, people, people.length, {});
  ok('full crew working', shop.working === true, JSON.stringify(shop));
  const reasons = satisfactionReasons(stateFor(cubes, people));
  const food: any = reasons.find((r: any) => r.id === 'food');
  ok('full crew food never short crew',
    !(food?.adviceAr ?? '').includes('طاقمه ناقص') &&
      !(food?.adviceAr ?? '').includes('بلا عامل'),
    food?.adviceAr ?? '');
}

// Maintenance-stopped market: maintenance wording still wins.
{
  const cubes = cubesFor(true, true);
  const people = citizens(3);
  const step: any = deriveFirstStep(stateFor(cubes, people), 2);
  ok('stopped market named maintenance',
    step.reasonAr.includes('السوق الكبير واقف صيانة') &&
      !step.reasonAr.includes('طاقمه ناقص'),
    step.reasonAr);
  const reasons = satisfactionReasons(stateFor(cubes, people));
  const food: any = reasons.find((r: any) => r.id === 'food');
  ok('stopped market food maintenance',
    (food?.adviceAr ?? '').includes('السوق الكبير واقف صيانة') &&
      !(food?.adviceAr ?? '').includes('طاقمه ناقص'),
    food?.adviceAr ?? '');
}

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);

console.log(`\n==== V31414 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
