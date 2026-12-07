// Noor Al-Shaab — Complaints bundle (2026-12-05): failing-first probes.
// Run: bun sandbox-tests/complaints-fixes-test.ts
//
// Failing-first: every check below MUST fail on b83eda7 and pass after
// the complaints fixes (FIX 1 panel truth, FIX 2 housing grants +
// aging companion, FIX 3 complaint freshness, FIX 4 learning-flag
// wiring, ITEM A collateral picker + purchase-price registry).
// FIX 5 (daily matching) lives in complaints-daily-matching-test.ts
// (separate file: its module does not exist on the base).
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { computeProvinces, getProvinceHousedShare } from '../src/game/provinces';
import { getHousingQueue, runHousingOffice } from '../src/game/housingOffice';
import { runAgingAndMilestones } from '../src/game/aging';
import { formatConversationBook } from '../src/game/conversations';
import { buildingMarketValue } from '../src/game/construction';
import * as bank from '../src/game/bank';
const { isEligibleCollateralCube } = bank;
// getCollateralCubeValue is added by ITEM A; namespace access keeps this
// file loadable (failing, not crashing) on the pre-fix base.
const getCollateralCubeValue =
  (bank as unknown as Record<string, unknown>).getCollateralCubeValue as
    | ((cubes: Cube[], cube: Cube, prices?: Record<string, number>) => number)
    | undefined;
import { getCubePurchasePrice, sanitizeCubesOnHydrate } from '../src/game/production';
import type { Citizen, Cube, GameState } from '../src/game/types';

let pass = 0;
let fail = 0;
function check(name: string, cond: boolean, detail = '') {
  if (cond) {
    pass++;
    console.log(`PASS  ${name}`);
  } else {
    fail++;
    console.log(`FAIL  ${name} ${detail}`);
  }
}

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
const NOW = 1_700_000_000_000;
function fresh(): GameState {
  return createFreshGameState(NOW, 4242, lcg(777));
}
function cloneCitizens(cs: Citizen[]): Citizen[] {
  return cs.map((c) => ({
    ...c,
    attrs: { ...c.attrs },
    memories: Array.isArray(c.memories) ? [...c.memories] : [],
    parentIds: c.parentIds
      ? ([c.parentIds[0], c.parentIds[1]] as [number, number])
      : null,
  }));
}
function cloneCubes(cs: Cube[]): Cube[] {
  return cs.map((c) => ({ ...c }));
}
/** Synthetic citizen cloned from a template, with overrides. */
function synth(template: Citizen, over: Partial<Citizen>): Citizen {
  return {
    ...cloneCitizens([template])[0],
    ...over,
    attrs: { ...template.attrs },
    memories: [],
    parentIds: over.parentIds !== undefined ? over.parentIds : null,
  };
}

// ---------------------------------------------------------------- FIX 1
{
  const s = fresh();
  // Seeded fresh kingdom: 8 citizens, 2 homeless (household 3), 6 housed.
  const provs = computeProvinces(s);
  const totalPop = provs.reduce((a, p) => a + p.population, 0);
  check(
    'FIX1: sum of province populations == citizens.length (homeless counted)',
    totalPop === s.citizens.length,
    `sum=${totalPop} citizens=${s.citizens.length}`
  );
  const palace = provs[0];
  check('FIX1: palace province reports homelessCount 2', palace.homelessCount === 2, `got=${(palace as any).homelessCount}`);
  check('FIX1: palace province reports waitingHouseholds 1', palace.waitingHouseholds === 1, `got=${(palace as any).waitingHouseholds}`);
  check('FIX1: employedCitizens is a real registry count (0, no jobs yet)', palace.employedCitizens === 0, `got=${(palace as any).employedCitizens}`);
  // Guards-as-citizens migration (fix round 2026-12-07): genesis now
  // carries the palace's two real guard posts, unfilled until the
  // first labor matching — vacantSeats counts them honestly (was 0
  // when the palace declared workers: 0).
  check('FIX1: vacantSeats is 2 (the two unfilled palace guard posts)', palace.vacantSeats === 2, `got=${(palace as any).vacantSeats}`);
  const share = getProvinceHousedShare(palace, s.cubes, s.citizens);
  check('FIX1: housed share counts the homeless in the denominator', share.total === 8 && share.housed === 6, `housed=${share.housed} total=${share.total}`);
  check('FIX1: housed ratio is 0.75, not the old 100%', Math.abs(share.ratio - 0.75) < 1e-9, `ratio=${share.ratio}`);
}

// ---------------------------------------------------------------- FIX 2
{
  const s = fresh();
  const template = s.citizens[0];
  // One house unit (cube 131, second slot removed) = 5 persons.
  const cubes = cloneCubes(s.cubes);
  cubes[131].secondThemeId = null;
  // 3 single households + 1 couple household = 5 persons, all homeless applicants.
  const applicants: Citizen[] = [
    synth(template, { id: 101, name: 'أعزب أ', householdId: 101, homeCubeId: null, spouseId: null, birthMonth: -30, cvFiled: true, housingRequestMonth: 0 }),
    synth(template, { id: 102, name: 'أعزب ب', householdId: 102, homeCubeId: null, spouseId: null, birthMonth: -30, cvFiled: true, housingRequestMonth: 0 }),
    synth(template, { id: 103, name: 'أعزب ج', householdId: 103, homeCubeId: null, spouseId: null, birthMonth: -30, cvFiled: true, housingRequestMonth: 0 }),
    synth(template, { id: 104, name: 'زوج', householdId: 104, homeCubeId: null, spouseId: 105, birthMonth: -30, cvFiled: true, housingRequestMonth: 0 }),
    synth(template, { id: 105, name: 'زوجة', householdId: 104, homeCubeId: null, spouseId: 104, birthMonth: -30, cvFiled: true, housingRequestMonth: null }),
  ];
  const res = runHousingOffice(applicants, cubes, 0, [], []);
  const housedOn131 = res.citizens.filter((c) => c.homeCubeId === 131).length;
  check('FIX2: 5 persons in 4 households fit one 5-person house unit', res.housingGranted === 4 && housedOn131 === 5, `granted=${res.housingGranted} housedPersons=${housedOn131}`);
  check('FIX2: no household granted above the 5-person unit capacity', housedOn131 <= 5, `housedPersons=${housedOn131}`);

  // Aging companion: the multi-household grant must survive the next aging pass.
  const aged = runAgingAndMilestones(res.citizens, cubes, 0);
  const kept = aged.citizens.filter((c) => c.homeCubeId === 131).length;
  check('FIX2/aging: aging does NOT evict households granted within person-capacity', kept === 5, `kept=${kept}`);

  // Starvation tiering: single unemployed waiting 6mo (priority 60) vs a
  // married employed father of 4 arriving today (priority 65).
  const waiter = synth(template, { id: 201, name: 'منتظر', householdId: 201, homeCubeId: null, spouseId: null, birthMonth: -30, cvFiled: true, housingRequestMonth: 0 });
  const father = synth(template, { id: 202, name: 'أب', householdId: 202, homeCubeId: null, spouseId: 203, birthMonth: -30, cvFiled: true, jobCubeId: 117, jobThemeId: 'farm', housingRequestMonth: 6 });
  const mother = synth(template, { id: 203, name: 'أم', householdId: 202, homeCubeId: null, spouseId: 202, birthMonth: -30, cvFiled: true, housingRequestMonth: null });
  const kids = [204, 205, 206, 207].map((id) =>
    synth(template, { id, name: `طفل${id}`, householdId: 202, homeCubeId: null, spouseId: null, birthMonth: -5, cvFiled: false, housingRequestMonth: null, parentIds: [202, 203] as [number, number] })
  );
  const queue = getHousingQueue([waiter, father, mother, ...kids], 6);
  check(
    'FIX2: 6-month waiter outranks a fresh high-priority arrival (anti-starvation tier)',
    queue.length >= 2 && queue[0].applicantId === 201,
    `order=${queue.map((q) => q.applicantId).join(',')}`
  );
}

// ---------------------------------------------------------------- FIX 3
{
  const s = fresh();
  const self = cloneCitizens([s.citizens[6]])[0]; // منصور: homeless, unemployed at genesis
  const other = cloneCitizens([s.citizens[0]])[0];
  // Employed now, still homeless; his month-0 work complaint must read resolved.
  self.jobCubeId = 117;
  self.jobThemeId = 'farm';
  self.jobSlot = 0;
  self.homeCubeId = null;
  self.conversationLog = [
    {
      id: 'conv-work-0',
      month: 0,
      participantIds: [self.id, other.id] as [number, number],
      topic: 'work',
      lines: [{ speakerId: self.id, textAr: 'مفيش شغل خالص الشهر ده' }],
      affinityDelta: 0,
      placeThemeId: null,
    },
    {
      id: 'conv-home-0',
      month: 0,
      participantIds: [self.id, other.id] as [number, number],
      topic: 'vacancy_home',
      lines: [{ speakerId: self.id, textAr: 'محتاج بيت أسكن فيه' }],
      affinityDelta: 0,
      placeThemeId: null,
    },
    {
      id: 'conv-need-0',
      month: 0,
      participantIds: [self.id, other.id] as [number, number],
      topic: 'need',
      lines: [{ speakerId: self.id, textAr: 'عايز شغل وبيت، مفيش شغل ولا سكن' }],
      affinityDelta: 0,
      placeThemeId: null,
    },
  ];
  const book = formatConversationBook(self, [self, other]);
  const byId = new Map(book.map((e) => [e.id, e]));
  check('FIX3: entry carries its topic kind', byId.get('conv-work-0')?.topic === 'work', `got=${(byId.get('conv-work-0') as any)?.topic}`);
  check('FIX3: resolved work complaint is badged resolved once employed', byId.get('conv-work-0')?.resolved === true, `got=${(byId.get('conv-work-0') as any)?.resolved}`);
  check('FIX3: still-homeless housing complaint stays unresolved', byId.get('conv-home-0')?.resolved === false, `got=${(byId.get('conv-home-0') as any)?.resolved}`);
  check('FIX3: need entry naming both work+home stays unresolved while homeless', byId.get('conv-need-0')?.resolved === false, `got=${(byId.get('conv-need-0') as any)?.resolved}`);
  // The same need entry, once housed too, resolves.
  self.homeCubeId = 131;
  const book2 = formatConversationBook(self, [self, other]);
  const need2 = book2.find((e) => e.id === 'conv-need-0');
  check('FIX3: need entry resolves once both named conditions clear', need2?.resolved === true, `got=${(need2 as any)?.resolved}`);
}

// ---------------------------------------------------------------- FIX 4
{
  const on = createFreshGameState(NOW, 4242, lcg(777), true);
  check('FIX4: createFreshGameState(..., true) carries the learning flag', on.citizenLearningEnabled === true, `got=${on.citizenLearningEnabled}`);
  const off = createFreshGameState(NOW, 4242, lcg(777));
  check('FIX4: flag law preserved — absent stays absent, never false', off.citizenLearningEnabled === undefined, `got=${off.citizenLearningEnabled}`);
  const appSrc = readFileSync('src/App.tsx', 'utf8');
  const wired = (appSrc.match(/createFreshGameState\(freshNow, freshNow, undefined, true\)/g) ?? []).length;
  check('FIX4: both live fresh-kingdom paths in App.tsx pass the flag', wired === 2, `wired call sites=${wired}`);
}

// ---------------------------------------------------------------- ITEM A
{
  const s = fresh();
  const cubes = cloneCubes(s.cubes);
  // 2 bare + house + farm + the genesis house cube, all player-owned.
  // (Cube 117 is seeded ROCKY, so it is the natural rocky exclusion.)
  cubes[118].themeId = null;
  cubes[141].themeId = null;
  cubes[119].themeId = 'house';
  cubes[129].themeId = 'farm';
  // Exclusions that must stay closed: rocky (117, seeded), already
  // pledged (143), privately owned (142), palace (130).
  cubes[143].collateralLoanId = 'loan-1';
  cubes[142].privateOwnerId = 5;
  const palaceId = 130;
  const eligible = cubes.filter((c) => isEligibleCollateralCube(cubes, c, palaceId));
  const eligibleIds = eligible.map((c) => c.id).sort((a, b) => a - b);
  check(
    'ITEM-A: built land is eligible collateral (5/5 owned plots incl. house/farm/bakery)',
    eligibleIds.includes(118) && eligibleIds.includes(141) && eligibleIds.includes(119) && eligibleIds.includes(129) && eligibleIds.includes(131),
    `eligible=${eligibleIds.join(',')}`
  );
  check(
    'ITEM-A: rocky / pledged / privately-owned / palace stay ineligible',
    !eligibleIds.includes(117) && !eligibleIds.includes(142) && !eligibleIds.includes(143) && !eligibleIds.includes(130),
    `eligible=${eligibleIds.join(',')}`
  );
  const prices = s.prices;
  const houseVal =
    typeof getCollateralCubeValue === 'function'
      ? getCollateralCubeValue(cubes, cubes[119], prices)
      : -1;
  const expectedHouseVal = getCubePurchasePrice(cubes, cubes[119]) + buildingMarketValue('house', prices);
  check('ITEM-A: built collateral values at land + building market value', houseVal === expectedHouseVal, `got=${houseVal} expected=${expectedHouseVal}`);
  const bareVal =
    typeof getCollateralCubeValue === 'function'
      ? getCollateralCubeValue(cubes, cubes[118], prices)
      : -1;
  check('ITEM-A: bare land collateral values at land price only', bareVal === getCubePurchasePrice(cubes, cubes[118]), `got=${bareVal}`);

  // SUPERSESSION (coordinator ruling, adoption 2026-12-06): the
  // bundle's purchase-price registry checks are NOT part of this
  // probe's equivalent on the merged tree — the registry code was
  // not adopted (dead registry: the bundle's own valuation never
  // read it, and it missed the BUY_CUBES_MULTI path). Collateral
  // acceptance on the merged tree is the remainder probe
  // (crew-collateral-probe, 28 checks).
}

console.log(`\n==== COMPLAINTS-FIXES RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exitCode = 1;
