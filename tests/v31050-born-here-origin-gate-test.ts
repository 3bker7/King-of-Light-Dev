// V3.1052 — born_here origin gate (احمد origin law, V3.350):
// «من مواليد مملكتنا» only from the real birth event in THIS
// kingdom. A visa/local arrival, a forged save record, a future or
// mismatched birth month, or an arrival day on the same record must
// never read as born here; unknown stays «من الإمبراطورية» with no
// invented country/king/coordinates, and a recorded origin is never
// rewritten retroactively (no clamping a future month into truth).
import { createFreshGameState } from '../src/game/gameState';
import {
  reconcileCitizens,
  sanitizeCitizensOnHydrate,
} from '../src/game/citizens';
import {
  applyVisaArrivalsLocally,
  sanitizeCitizenSnapshot,
} from '../src/game/visas';
import {
  citizenOriginCounts,
  citizenOriginOf,
  citizenOriginView,
  recordedOriginLineAr,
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

const ver = Number(/^V3\.(\d+)$/.exec(GAME_VERSION)?.[1] ?? 0);
check('version at least V3.1052', ver >= 1052, GAME_VERSION);

const fresh = createFreshGameState(Date.UTC(2026, 11, 19, 12));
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
    arrivedDay: null,
    ...over,
  };
}

// 1. Real birth here still records born_here, card + registry agree.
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
  'birth: newborn born_here at his own birth month, no arrival day',
  birth.birthsCount === 1 &&
    newborn.origin?.kind === 'born_here' &&
    newborn.origin.birthMonth === TM &&
    newborn.birthMonth === TM &&
    !newborn.arrivedDay,
  JSON.stringify(newborn.origin)
);
check(
  'card: newborn reads من مواليد مملكتنا',
  citizenOriginView(newborn).linesAr[0] === 'من مواليد مملكتنا.'
);
// Born-here record survives reconcile + reload unchanged (no rewrite).
const reborn = reconcileCitizens({
  citizens: birth.citizens, population: 3, nextCitizenId: 100,
  totalMonths: TM + 5, citizenWealth: 0, policeRecords: [], rng: lcg(3),
});
const hydratedBirth = sanitizeCitizensOnHydrate(
  JSON.parse(JSON.stringify(birth.citizens)) as Citizen[],
  TM + 5, fresh.cubes, 3, 0, []
);
check(
  'born_here survives reconcile and reload byte-identical',
  JSON.stringify(reborn.citizens.find((c) => c.id === newborn.id)?.origin) ===
    JSON.stringify({ kind: 'born_here', birthMonth: TM }) &&
    JSON.stringify(
      hydratedBirth.citizens.find((c) => c.id === newborn.id)?.origin
    ) === JSON.stringify({ kind: 'born_here', birthMonth: TM })
);

// 2. Visa arrival can NEVER land born_here — neither through the
//    public snapshot path nor directly through the reconcile funnel.
const visaForged = applyVisaArrivalsLocally({ ...fresh, day: 500 }, [
  {
    name: 'وافد مولود زور', gender: 'm', ageMonths: 30,
    attributes: template.attrs, wealth: 0,
    origin: { kind: 'born_here', birthMonth: TM - 30 },
  },
]);
const visaForgedCitizen = visaForged.nextState.citizens.find(
  (c) => c.name === 'وافد مولود زور'
)!;
check(
  'visa snapshot born_here lands empire, arrival unbroken',
  visaForged.addedCount === 1 &&
    visaForgedCitizen.origin?.kind === 'empire_unknown' &&
    citizenOriginView(visaForgedCitizen).linesAr[0] === 'من الإمبراطورية.',
  JSON.stringify(visaForgedCitizen.origin)
);
const funnel = reconcileCitizens({
  citizens: [], population: 1, nextCitizenId: 10, totalMonths: TM,
  citizenWealth: 0, policeRecords: [], currentDay: 500,
  visaArrivals: [{
    name: 'وافد قمع', gender: 'm', ageMonths: 30,
    attributes: template.attrs, wealth: 0, lastVisaMonth: TM,
    origin: { kind: 'born_here', birthMonth: TM - 30 },
  }],
});
check(
  'reconcile funnel: visa born_here rejected to empire',
  funnel.citizens[0]?.origin?.kind === 'empire_unknown' &&
    funnel.citizens[0]?.arrivedDay === 500,
  JSON.stringify(funnel.citizens[0]?.origin)
);
check(
  'snapshot gate drops born_here entirely',
  sanitizeCitizenSnapshot({
    name: 'x', origin: { kind: 'born_here', birthMonth: 1 },
  }).origin === undefined
);

// 3. Documented visa arrival still keeps country/king/coords exact.
const documented: CitizenOrigin = {
  kind: 'documented', countryNameAr: 'مملكة النيل',
  kingNameAr: 'الملك سامر', wx: 12, wy: -7, kingdomUid: 'uid-abc',
  enteredDay: null, entryMethod: 'visa',
};
const visaDoc = applyVisaArrivalsLocally({ ...fresh, day: 500 }, [
  {
    name: 'وافد موثق', gender: 'm', ageMonths: 30,
    attributes: template.attrs, wealth: 10, origin: documented,
  },
]);
const visaDocCitizen = visaDoc.nextState.citizens.find(
  (c) => c.name === 'وافد موثق'
)!;
check(
  'visa documented origin preserved with real entry day',
  visaDocCitizen.origin?.kind === 'documented' &&
    visaDocCitizen.origin.countryNameAr === 'مملكة النيل' &&
    visaDocCitizen.origin.kingNameAr === 'الملك سامر' &&
    visaDocCitizen.origin.wx === 12 &&
    visaDocCitizen.origin.wy === -7 &&
    visaDocCitizen.origin.enteredDay === 500,
  JSON.stringify(visaDocCitizen.origin)
);

// 4. Forged/contradictory born_here on a save record: empire on
//    hydrate, on the card, and in registry counts — never clamped
//    into a plausible month, never invented country.
const forgedRecords = [
  // arrival day + born_here: an arrival is not a birth here
  citizen({
    id: 601, birthMonth: TM - 30, arrivedDay: 400,
    origin: { kind: 'born_here', birthMonth: TM - 30 },
  }),
  // origin month disagrees with the citizen's own birth month
  citizen({
    id: 602, birthMonth: TM - 30,
    origin: { kind: 'born_here', birthMonth: TM },
  }),
  // future birth month
  citizen({
    id: 603, birthMonth: TM - 20,
    origin: { kind: 'born_here', birthMonth: TM + 50 },
  }),
  // fractional / negative / absent
  citizen({
    id: 604, birthMonth: TM - 20,
    origin: { kind: 'born_here', birthMonth: 1.9 } as CitizenOrigin,
  }),
  citizen({ id: 605, birthMonth: TM - 20 }),
];
delete (forgedRecords[4] as Partial<Citizen>).origin;
const hydratedForged = sanitizeCitizensOnHydrate(
  JSON.parse(JSON.stringify(forgedRecords)) as Citizen[],
  TM, fresh.cubes, forgedRecords.length, 0, []
);
check(
  'hydrate: forged born_here variants all land empire',
  hydratedForged.citizens.length === forgedRecords.length &&
    hydratedForged.citizens.every(
      (c) => c.origin?.kind === 'empire_unknown'
    ),
  JSON.stringify(hydratedForged.citizens.map((c) => c.origin))
);
check(
  'card+counts: forged born_here reads من الإمبراطورية, counted empire',
  forgedRecords.every(
    (c) => citizenOriginView(c).linesAr[0] === 'من الإمبراطورية.'
  ) &&
    citizenOriginCounts(forgedRecords).bornHere === 0 &&
    citizenOriginCounts(forgedRecords).empire === forgedRecords.length
);
check(
  'sanitizer: future born_here rejected, not clamped into truth',
  sanitizeCitizenOrigin(
    { kind: 'born_here', birthMonth: TM + 50 }, { maxMonth: TM }
  ).kind === 'empire_unknown' &&
    sanitizeCitizenOrigin(
      { kind: 'born_here', birthMonth: 1.9 }, { maxMonth: TM }
    ).kind === 'empire_unknown'
);
const registry = civilRegistryView({
  ...fresh, citizens: forgedRecords, population: forgedRecords.length,
});
check(
  'registry: zero born-here among forged, categories sum to living',
  registry.originBornHere === 0 &&
    registry.originEmpire === forgedRecords.length &&
    registry.originBornHere + registry.originDocumented +
      registry.originEmpire === registry.living
);

// 5. Frozen records (death/departure): real born_here keeps its line;
//    a mismatched forged one reads empire, record not rewritten.
const realBorn = citizen({
  id: 701, birthMonth: TM - 20,
  origin: { kind: 'born_here', birthMonth: TM - 20 },
});
const deadReal = freezeDeceasedRecord({
  citizenId: 701, name: 'مولود هنا', gender: 'm', birthMonth: TM - 20,
  deathMonth: TM, ageAtDeath: 20, cause: 'old_age',
  lastJobThemeId: null, homeCubeId: null, spouseId: null,
  parentIds: [], childrenCount: 0, monthsWorked: 0,
  estateAmount: 0, wasMarried: false,
  origin: { kind: 'born_here', birthMonth: TM - 20 },
});
const deadForged = freezeDeceasedRecord({
  citizenId: 702, name: 'مزور', gender: 'm', birthMonth: TM - 20,
  deathMonth: TM, ageAtDeath: 20, cause: 'old_age',
  lastJobThemeId: null, homeCubeId: null, spouseId: null,
  parentIds: [], childrenCount: 0, monthsWorked: 0,
  estateAmount: 0, wasMarried: false,
  origin: { kind: 'born_here', birthMonth: TM },
});
const eternal = sanitizeEternalRecordOnHydrate(
  JSON.parse(JSON.stringify([deadReal, deadForged]))
);
check(
  'eternal record: real born_here kept, forged collapses to empire',
  eternal.find((r) => r.citizenId === 701)?.origin?.kind === 'born_here' &&
    eternal.find((r) => r.citizenId === 702)?.origin?.kind ===
      'empire_unknown' &&
    recordedOriginLineAr(
      eternal.find((r) => r.citizenId === 701)?.origin, TM - 20
    ) === 'أصله: من مواليد مملكتنا' &&
    recordedOriginLineAr(
      { kind: 'born_here', birthMonth: TM }, TM - 20
    ) === 'أصله: من الإمبراطورية',
  JSON.stringify(eternal.map((r) => r.origin))
);
const departureReal = buildDepartureRecord(realBorn, [realBorn], TM, 'visa');
const departureForged = buildDepartureRecord(
  forgedRecords[1], [forgedRecords[1]], TM, 'visa'
);
const departures = sanitizeDepartureRecordOnHydrate(
  JSON.parse(JSON.stringify([departureReal, departureForged]))
);
check(
  'departure record: real born_here kept, forged collapses to empire',
  departures.find((r) => r.citizenId === 701)?.origin?.kind ===
      'born_here' &&
    departures.find((r) => r.citizenId === 602)?.origin?.kind ===
      'empire_unknown',
  JSON.stringify(departures.map((r) => r.origin))
);
check(
  'citizenOriginOf cross-checks birth month and arrival day',
  citizenOriginOf(realBorn).kind === 'born_here' &&
    citizenOriginOf(forgedRecords[0]).kind === 'empire_unknown' &&
    citizenOriginOf(forgedRecords[1]).kind === 'empire_unknown'
);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
