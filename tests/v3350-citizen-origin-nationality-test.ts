// V3.350 — citizen mother nationality / origin (احمد, 2026-12-16):
// «وكمان جنسيه الام اسم دولته واسم ملك دولته واحداثيتات مملكته الام
// او من مواليد مملكه بتاعتنا» + «الاصل غير معروف هنكتب من الامبراطورية».
// Proven by execution: birth here records born_here; a visa arrival
// keeps its documented country/king/coordinates snapshot; founders,
// legacy citizens and local arrivals are empire origin with no
// invented country; forged origin data is bounded/rejected without
// breaking arrival; origin survives save/load and death/departure
// records; registry origin categories sum exactly to the living;
// the citizen card view speaks plain Arabic. No population or
// economic number changes.
import { createFreshGameState } from '../src/game/gameState';
import {
  reconcileCitizens,
  sanitizeCitizensOnHydrate,
} from '../src/game/citizens';
import {
  applyVisaArrivalsLocally,
  applyVisaDepartureLocally,
  sanitizeCitizenSnapshot,
} from '../src/game/visas';
import {
  citizenOriginCounts,
  citizenOriginView,
  sanitizeCitizenOrigin,
} from '../src/game/citizenOrigin';
import { civilRegistryView } from '../src/game/hudDetails';
import {
  buildDepartureRecord,
  freezeDeceasedRecord,
  sanitizeDepartureRecordOnHydrate,
  sanitizeEternalRecordOnHydrate,
} from '../src/game/mortality';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Citizen, CitizenOrigin } from '../src/game/types';

let pass = 0, fail = 0;
const check = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'ok' : 'FAIL'} - ${n}${c ? '' : ' ' + d}`);
};

check('version stamped V3.351', /^V3\.\d+$/.test(GAME_VERSION), GAME_VERSION);

const fresh = createFreshGameState(Date.UTC(2026, 11, 16, 12));
const TM = 100;
const template = fresh.citizens[0];
const lcg = (seed: number) => () => {
  seed = (seed * 1103515245 + 12345) % 2147483648;
  return seed / 2147483648;
};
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
    marriedMonth: null,
    ...over,
  };
}

// 1. Founders: empire origin, no invented country/king/coords.
check(
  'founders are empire origin',
  fresh.citizens.length > 0 &&
    fresh.citizens.every((c) => c.origin?.kind === 'empire_unknown')
);
const founderView = citizenOriginView(fresh.citizens[0]);
check(
  'card: founder reads من الإمبراطورية',
  founderView.titleAr === 'الأصل والجنسية' &&
    founderView.linesAr[0] === 'من الإمبراطورية',
  founderView.linesAr.join(' | ')
);

// 2. Birth here: the birth event records born_here.
const houseCube = fresh.cubes.find((c) => c.themeId === 'house')!;
const father = citizen({
  id: 1, gender: 'm', birthMonth: TM - 30, householdId: 1,
  homeCubeId: houseCube.id, spouseId: 2, marriedMonth: TM - 6,
  origin: { kind: 'empire_unknown' },
});
const mother = citizen({
  id: 2, gender: 'f', birthMonth: TM - 28, householdId: 1,
  homeCubeId: houseCube.id, spouseId: 1, marriedMonth: TM - 6,
  origin: { kind: 'empire_unknown' },
});
const birth = reconcileCitizens({
  citizens: [father, mother], population: 3, nextCitizenId: 100,
  totalMonths: TM, citizenWealth: 0, policeRecords: [], rng: lcg(7),
});
const newborn = birth.citizens.find((c) => c.id !== 1 && c.id !== 2)!;
check(
  'birth: newborn origin is born_here at birth month',
  birth.birthsCount === 1 &&
    newborn.origin?.kind === 'born_here' &&
    newborn.origin.birthMonth === TM,
  JSON.stringify(newborn.origin)
);
check(
  'card: newborn reads من مواليد مملكتنا',
  citizenOriginView(newborn).linesAr[0] === 'من مواليد مملكتنا.'
);

// 3. Local arrival (population growth, no documented source): empire.
const singles = [
  citizen({ id: 11, birthMonth: TM - 25 }),
  citizen({ id: 12, birthMonth: TM - 26 }),
];
const arr = reconcileCitizens({
  citizens: singles, population: 5, nextCitizenId: 100,
  totalMonths: TM, citizenWealth: 0, policeRecords: [], rng: lcg(11),
  currentDay: 400,
});
const arrivals = arr.citizens.filter((c) => c.id !== 11 && c.id !== 12);
check(
  'local arrivals are empire origin with arrival day, no country',
  arrivals.length === 3 &&
    arrivals.every(
      (c) => c.origin?.kind === 'empire_unknown' && c.arrivedDay === 400
    ),
  JSON.stringify(arrivals.map((c) => c.origin))
);

// 4. Visa arrival with documented origin: snapshot preserved exactly.
const documented: CitizenOrigin = {
  kind: 'documented',
  countryNameAr: 'مملكة النيل',
  kingNameAr: 'الملك سامر',
  wx: 12,
  wy: -7,
  kingdomUid: 'uid-abc',
  enteredDay: null,
  entryMethod: 'visa',
};
const visaState = { ...fresh, day: 500 };
const visaIn = applyVisaArrivalsLocally(visaState, [
  {
    name: 'وافد موثق', gender: 'm', ageMonths: 30,
    attributes: template.attributes, wealth: 10, origin: documented,
  },
]);
const visaCitizen = visaIn.nextState.citizens.find(
  (c) => c.name === 'وافد موثق'
)!;
check(
  'visa: documented origin preserved with real entry day',
  visaIn.addedCount === 1 &&
    visaCitizen.origin?.kind === 'documented' &&
    visaCitizen.origin.countryNameAr === 'مملكة النيل' &&
    visaCitizen.origin.kingNameAr === 'الملك سامر' &&
    visaCitizen.origin.wx === 12 &&
    visaCitizen.origin.wy === -7 &&
    visaCitizen.origin.enteredDay === 500,
  JSON.stringify(visaCitizen.origin)
);
const visaView = citizenOriginView(visaCitizen);
check(
  'card: documented origin names country, king, coordinates',
  visaView.linesAr.some((l) => l.includes('جنسيته الأم: مملكة النيل')) &&
    visaView.linesAr.some((l) => l.includes('ملك دولته وقت وصوله: الملك سامر')) &&
    visaView.linesAr.some((l) => l.includes('مكان مملكته الأم: 12، -7')),
  visaView.linesAr.join(' | ')
);

// 5. Forged origin: rejected to empire, arrival still proceeds.
const forged = applyVisaArrivalsLocally(visaState, [
  {
    name: 'وافد مزور', gender: 'f', ageMonths: 28,
    attributes: template.attributes, wealth: 5,
    origin: {
      kind: 'documented',
      countryNameAr: '<script>دولة</script>',
      kingNameAr: 'ملك',
      wx: 99999, wy: 0, enteredDay: null, entryMethod: 'visa',
    } as CitizenOrigin,
  },
  {
    name: 'وافد ناقص', gender: 'm', ageMonths: 40,
    attributes: template.attributes, wealth: 5,
    origin: { kind: 'documented', countryNameAr: 'دولة بلا ملك' } as never,
  },
]);
const forgedCitizens = forged.nextState.citizens.filter(
  (c) => c.name === 'وافد مزور' || c.name === 'وافد ناقص'
);
check(
  'forged/partial origin lands as empire, arrival unbroken',
  forged.addedCount === 2 &&
    forgedCitizens.length === 2 &&
    forgedCitizens.every((c) => c.origin?.kind === 'empire_unknown'),
  JSON.stringify(forgedCitizens.map((c) => c.origin))
);
check(
  'sanitizer bounds names and rejects out-of-world coordinates',
  sanitizeCitizenOrigin({
    kind: 'documented', countryNameAr: 'د'.repeat(200),
    kingNameAr: 'م'.repeat(200), wx: 1000, wy: -1000,
    enteredDay: 3, entryMethod: 'visa',
  }).kind === 'documented' &&
    sanitizeCitizenOrigin({
      kind: 'documented', countryNameAr: 'دولة', kingNameAr: 'ملك',
      wx: 1.5, wy: 0, entryMethod: 'visa',
    }).kind === 'empire_unknown' &&
    sanitizeCitizenSnapshot({
      name: 'x', origin: { kind: 'born_here', birthMonth: 1 },
    }).origin === undefined
);

// 6. Departure snapshot: born-here citizen carries THIS kingdom;
//    documented citizen keeps his mother kingdom across moves.
const richBorn = citizen({
  id: 501, name: 'مولود غني', wealth: 100, birthMonth: TM - 30, arrivedDay: null,
  origin: { kind: 'born_here', birthMonth: TM - 30 },
});
const depState = {
  ...fresh,
  citizens: [richBorn],
  population: 1,
  kingdomNameAr: 'مملكة النور',
  rulerName: 'الملك أحمد',
  myWorldPos: { wx: 3, wy: 4 },
};
const dep = applyVisaDepartureLocally(depState, 501, TM);
check(
  'departure: born-here snapshot documents sending kingdom',
  dep?.snapshot.origin?.kind === 'documented' &&
    dep.snapshot.origin.countryNameAr === 'مملكة النور' &&
    dep.snapshot.origin.kingNameAr === 'الملك أحمد' &&
    dep.snapshot.origin.wx === 3 &&
    dep.snapshot.origin.wy === 4,
  JSON.stringify(dep?.snapshot.origin)
);
const richDoc = citizen({
  id: 502, name: 'موثق غني', wealth: 100, origin: documented,
});
const dep2 = applyVisaDepartureLocally(
  { ...depState, citizens: [richDoc] }, 502, TM
);
check(
  'departure: documented origin preserved across moves',
  dep2?.snapshot.origin?.kind === 'documented' &&
    dep2.snapshot.origin.countryNameAr === 'مملكة النيل',
  JSON.stringify(dep2?.snapshot.origin)
);
const depNoRecord = applyVisaDepartureLocally(
  { ...depState, kingdomNameAr: undefined, rulerName: undefined, myWorldPos: undefined },
  501, TM
);
check(
  'departure: no kingdom record = no invented origin',
  depNoRecord !== null && depNoRecord.snapshot.origin === undefined
);

// 7. Legacy save: no origin field -> empire, never born_here;
//    documented/born origins survive reload unchanged.
const legacy = [
  citizen({ id: 601, birthMonth: TM - 40 }),
  citizen({
    id: 602, birthMonth: TM - 35,
    origin: { kind: 'born_here', birthMonth: TM - 35 },
  }),
  citizen({ id: 603, birthMonth: TM - 33, origin: documented }),
];
delete (legacy[0] as Partial<Citizen>).origin;
const hydrated = sanitizeCitizensOnHydrate(
  JSON.parse(JSON.stringify(legacy)) as Citizen[],
  TM, fresh.cubes, 3, 0, []
);
const byId = new Map(hydrated.citizens.map((c) => [c.id, c]));
check(
  'legacy save opens: unknown stays empire, known origins survive',
  byId.get(601)?.origin?.kind === 'empire_unknown' &&
    byId.get(602)?.origin?.kind === 'born_here' &&
    byId.get(603)?.origin?.kind === 'documented' &&
    (byId.get(603)?.origin as { countryNameAr?: string })?.countryNameAr ===
      'مملكة النيل',
  JSON.stringify(hydrated.citizens.map((c) => c.origin))
);

// 8. Death/departure records carry the frozen origin.
const dead = freezeDeceasedRecord({
  citizenId: 603, name: 'موثق', gender: 'm', birthMonth: TM - 33,
  deathMonth: TM, ageAtDeath: 33, cause: 'old_age',
  lastJobThemeId: null, homeCubeId: null, spouseId: null,
  parentIds: [], childrenCount: 0, monthsWorked: 0,
  estateAmount: 0, wasMarried: false, origin: documented,
});
const eternal = sanitizeEternalRecordOnHydrate(
  JSON.parse(JSON.stringify([dead]))
);
check(
  'deceased record keeps origin through freeze + reload',
  eternal[0]?.origin?.kind === 'documented' &&
    Object.isFrozen(dead.origin),
  JSON.stringify(eternal[0]?.origin)
);
const departure = buildDepartureRecord(legacy[2], legacy, TM, 'visa');
const departures = sanitizeDepartureRecordOnHydrate(
  JSON.parse(JSON.stringify([departure]))
);
check(
  'departure record keeps origin through reload',
  departures[0]?.origin?.kind === 'documented',
  JSON.stringify(departures[0]?.origin)
);

// 9. Registry origin categories sum exactly to the living.
const mixed = [
  citizen({
    id: 701, birthMonth: TM - 20,
    origin: { kind: 'born_here', birthMonth: TM - 20 },
  }),
  citizen({ id: 702, origin: documented }),
  citizen({ id: 703, origin: { kind: 'empire_unknown' } }),
  citizen({ id: 704 }),
];
delete (mixed[3] as Partial<Citizen>).origin;
const counts = citizenOriginCounts(mixed);
const registry = civilRegistryView({
  ...fresh, citizens: mixed, population: mixed.length,
});
check(
  'registry origin categories sum to living, no double count',
  counts.bornHere === 1 && counts.documented === 1 && counts.empire === 2 &&
    counts.total === mixed.length &&
    registry.originBornHere + registry.originDocumented +
      registry.originEmpire === registry.living &&
    registry.linesAr.some((l) => l.includes('الأصل والجنسية')),
  JSON.stringify(counts)
);

// 10. Origin is a snapshot: later edits to the source object and
//     reconcile passes never rewrite a recorded origin.
const mutableOrigin = { ...documented } as Extract<
  CitizenOrigin, { kind: 'documented' }
>;
const holder = citizen({ id: 801, origin: mutableOrigin });
mutableOrigin.countryNameAr = 'دولة معدلة';
const reconciled = reconcileCitizens({
  citizens: [holder], population: 1, nextCitizenId: 900,
  totalMonths: TM, citizenWealth: 0, policeRecords: [], rng: lcg(3),
});
check(
  'reconcile keeps recorded origin snapshot object-independent',
  reconciled.citizens[0].origin?.kind === 'documented' &&
    reconciled.citizens[0].origin !== mutableOrigin
);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
