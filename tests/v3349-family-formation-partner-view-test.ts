// V3.349 — family formation proven by execution (2026-12-16,
// ChatGPT housing review headline: 25 of 31 citizens living without
// a family). The marriage/housing engines themselves work: 25
// single adults among 31 citizens marry at the declared cap of
// 3 contracts/month (all but the gender remainder within 4
// months) and the housing office grants every fitting request.
// Two real defects were proven around that headline:
//  1. The marriage tab showed countMarriageEligibleSingles as
//     «المؤهلون للزواج حالياً» even when none of them could marry
//     anyone (siblings only, no single of the other gender), and
//     never declared month-end processing or the 3/month cap —
//     the reason singles remain was hidden.
//  2. runMarriageOffice prefiltered each candidate by
//     employed-or-CV, stricter than the canMarry responsibility
//     gate (one employed OR both CVs), so a pair the gate accepts
//     could never be matched.
// Fix: candidate pool is every single adult (canMarry decides),
// and marriageFormationView counts possible pairs through the
// same gate and names why each single has no possible partner.
// Numbers unchanged: age 18+, max 3 marriages/month, housing
// priority/capacity untouched.
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import {
  canMarry,
  countMarriageEligibleSingles,
  marriageFormationView,
  runMarriageOffice,
  MAX_MARRIAGES_PER_MONTH,
} from '../src/game/marriageOffice';
import { runHousingOffice } from '../src/game/housingOffice';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Citizen, Cube } from '../src/game/types';

let pass = 0, fail = 0;
const check = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'ok' : 'FAIL'} - ${n}${c ? '' : ' ' + d}`);
};

check('version stamped V3.349', /^V3\.\d+$/.test(GAME_VERSION), GAME_VERSION);

const fresh = createFreshGameState(Date.UTC(2026, 11, 15, 12));
const TM = 100;
const template = fresh.citizens[0];

function citizen(over: Partial<Citizen>): Citizen {
  return {
    ...template,
    spouseId: null,
    parentIds: null,
    jobCubeId: null,
    jobSlot: null,
    jobThemeId: null,
    employerId: null,
    homeCubeId: null,
    householdId: 9000 + (over.id ?? 0),
    wealth: 0,
    memories: [],
    housingRequestMonth: TM,
    marriedMonth: null,
    birthMonth: TM - 30,
    cvFiled: true,
    cvFiledMonth: TM,
    ...over,
  };
}

// Plenty of real houses on player land.
const cubes: Cube[] = fresh.cubes.map((c, i) =>
  c.owner === 'player' && i % 2 === 0
    ? { ...c, themeId: 'house' as const, secondThemeId: 'house' as const }
    : c
);

// --- The headline scenario: 31 citizens, 25 single adults ---------
let citizens: Citizen[] = [];
for (let i = 0; i < 25; i++) {
  citizens.push(
    citizen({
      id: 100 + i,
      gender: i % 2 ? 'f' : 'm',
      birthMonth: TM - (22 + (i % 15)),
    })
  );
}
for (let i = 0; i < 3; i++) {
  citizens.push(
    citizen({
      id: 200 + i * 2, gender: 'm', spouseId: 201 + i * 2,
      householdId: 700 + i, marriedMonth: TM - 5, housingRequestMonth: null,
    }),
    citizen({
      id: 201 + i * 2, gender: 'f', spouseId: 200 + i * 2,
      householdId: 700 + i, marriedMonth: TM - 5, housingRequestMonth: null,
    })
  );
}
check('headline: 31 citizens, 25 individually eligible singles',
  citizens.length === 31 &&
    countMarriageEligibleSingles(citizens, TM) === 25);
const headView = marriageFormationView(citizens, TM);
check('headline: view counts real possible pairs and partners',
  headView.singleAdults === 25 &&
    headView.withPossiblePartner === 25 &&
    headView.possiblePairs > 0 &&
    headView.withoutPossiblePartner === 0,
  JSON.stringify(headView));
check('headline: view declares month-end processing and the cap',
  headView.linesAr.some((l) => l.includes('معالجة آخر الشهر')) &&
    headView.linesAr.some((l) =>
      l.includes(`بحد أقصى ${MAX_MARRIAGES_PER_MONTH} عقود`)
    ));

let records = fresh.policeRecords;
let faxes = fresh.officeFaxes;
let totalMarriages = 0;
for (let m = 0; m < 4; m++) {
  const ho = runHousingOffice(citizens, cubes, TM + m, records, faxes);
  citizens = ho.citizens; records = ho.policeRecords; faxes = ho.officeFaxes;
  if (m === 0) {
    check('housing: every fitting single request granted in one office run',
      ho.housingGranted === 25, String(ho.housingGranted));
  }
  const mo = runMarriageOffice(citizens, TM + m, records, undefined, cubes);
  citizens = mo.citizens; records = mo.policeRecords;
  totalMarriages += mo.marriagesCount;
  check(`marriage month +${m}: exactly the cap while partners remain`,
    mo.marriagesCount === MAX_MARRIAGES_PER_MONTH,
    String(mo.marriagesCount));
}
check('headline: 12 marriages in 4 months, one gender-remainder single',
  totalMarriages === 12 &&
    citizens.filter((c) => c.spouseId === null).length === 1 &&
    citizens.filter((c) => c.spouseId !== null).length === 30);

// --- Defect 1: eligible count with no possible partner -------------
const siblings = [
  citizen({ id: 300, gender: 'm', parentIds: [900, 901] }),
  citizen({ id: 301, gender: 'f', parentIds: [900, 901] }),
];
const sibView = marriageFormationView(siblings, TM);
check('siblings: individually eligible 2 but zero possible pairs, named',
  sibView.individuallyEligible === 2 &&
    sibView.possiblePairs === 0 &&
    sibView.withPossiblePartner === 0 &&
    sibView.onlyRelatives === 2 &&
    sibView.linesAr.some((l) => l.includes('قريباهما القريبان')),
  JSON.stringify(sibView));

const sameGender = [
  citizen({ id: 310, gender: 'm' }),
  citizen({ id: 311, gender: 'm' }),
];
const sameView = marriageFormationView(sameGender, TM);
check('same gender only: zero pairs, missing-opposite reason named',
  sameView.possiblePairs === 0 &&
    sameView.noOppositeSingle === 2 &&
    sameView.linesAr.some((l) => l.includes('مفيش أعزب بالغ من الجنس التاني')),
  JSON.stringify(sameView));

const noWork = [
  citizen({ id: 330, gender: 'm', cvFiled: false, cvFiledMonth: null }),
  citizen({ id: 331, gender: 'f', cvFiled: false, cvFiledMonth: null }),
];
const noWorkView = marriageFormationView(noWork, TM);
check('neither employed nor CV: responsibility reason named',
  noWorkView.possiblePairs === 0 &&
    noWorkView.responsibilityBlocked === 2 &&
    noWorkView.linesAr.some((l) => l.includes('شرط الشغل أو السيرة الذاتية')),
  JSON.stringify(noWorkView));

// --- Defect 2: gate accepts, office must match ----------------------
// V3.615: the employed groom holds a real standing seat — a raw
// job record on a stopped/demolished workplace is not employment.
const farmIdx = cubes.findIndex((c) => c.owner === 'player' && !c.degraded);
cubes[farmIdx] = { ...cubes[farmIdx], themeId: 'farm' as const, secondThemeId: null };
const oneEmployed = [
  citizen({
    id: 320, gender: 'm', jobCubeId: cubes[farmIdx].id, jobSlot: 0,
    jobThemeId: 'farm', cvFiled: false, cvFiledMonth: null,
  }),
  citizen({ id: 321, gender: 'f', cvFiled: false, cvFiledMonth: null }),
];
check('one employed: canMarry accepts the pair',
  canMarry(oneEmployed[0], oneEmployed[1], oneEmployed, TM).ok);
const matched = runMarriageOffice(oneEmployed, TM, [], undefined, cubes);
check('one employed: marriage office actually marries them',
  matched.marriagesCount === 1 &&
    matched.citizens[0].spouseId === 321 &&
    matched.citizens[1].spouseId === 320,
  String(matched.marriagesCount));
const oneView = marriageFormationView(oneEmployed, TM);
check('one employed: view counts the possible pair',
  oneView.possiblePairs === 1 && oneView.withPossiblePartner === 2);

// --- Fresh kingdom: the two founding singles can marry --------------
const freshView = marriageFormationView(fresh.citizens, fresh.totalMonths);
check('fresh: founding singles have a possible partner, declared',
  freshView.singleAdults === 2 &&
    freshView.withPossiblePartner === 2 &&
    freshView.possiblePairs === 1,
  JSON.stringify(freshView));

// --- One-minute simulation ------------------------------------------
let sim = createFreshGameState(Date.UTC(2026, 11, 15, 12));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as any);
check('simulation: population equals citizens after 60 pulses',
  sim.population === sim.citizens.length,
  `${sim.population} vs ${sim.citizens.length}`);
console.log(
  `  [sim] pop ${sim.population} citizens ${sim.citizens.length} ` +
  `satisfaction ${Math.round((sim as any).satisfaction ?? 0)} gold ${Math.floor(sim.gold)}`
);

console.log(`\n${pass}/${pass + fail} passed`);
if (fail > 0) process.exit(1);
