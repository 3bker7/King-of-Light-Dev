import { HOUSE_CAPACITY } from './constants';
import { getHousedHouseholdHeadIds } from './aging';
import {
  ageYears,
  createPoliceRecord,
  getNextHouseholdId,
  getOwnedHouseUnits,
} from './citizens';
import { addCitizenMemory } from './personality';
import { workingCitizenIds } from './workerCounts';
import {
  citizensCountAr, countedVerbAr, familiesCountAr, fromThemAr,
  individualsCountAr,
  monthsCountAr, monthsObjectCountAr,
  placesCountAr,
  recordsCountAr, requestsCountAr, stoppedHousesCountAr,
  workingHousesCountAr,
} from './countNounAr';
import { computeStaffing, makeSlotKey } from './production';
import type { Citizen, Cube, OfficeFax, PoliceRecord } from './types';

// V3.600: a degraded (stopped) house grants nobody new and is no
// free capacity — the same law as the degraded hotel (V3.557) and
// housing capacity (V3.593). Residents already home keep their home.
function standingHouseUnits(cubes: Cube[]) {
  const degradedIds = new Set(cubes.filter((c) => c.degraded).map((c) => c.id));
  return getOwnedHouseUnits(cubes).filter((u) => !degradedIds.has(u.cubeId));
}

// V3.749: a dependent counts as married only with a living spouse
// (V3.743 law) — a stale spouseId no longer excludes him from his
// parents' household size or leaves him behind on a grant.
// V3.759: a self spouseId is no marriage either (V3.753 law) — his
// own id in the living set no longer excludes him.
function hasLivingSpouse(c: Citizen, citizens: Citizen[]): boolean {
  return c.spouseId !== null && c.spouseId !== c.id && citizens.some((x) => x.id === c.spouseId);
}


// V3.1318: a hotel with no crew serves nobody — lodging grants,
// resident counts and stale-lodging cleanup all read staffed hotel
// units only, same law as the degraded hotel (V3.557).
function staffedHotelUnits(cubes: Cube[], citizens: Citizen[]): Map<number, number> {
  const staffedSlots = citizens.length > 0
    ? computeStaffing(cubes, citizens.length, citizens).staffedSlots
    : new Set<string>();
  const units = new Map<number, number>();
  for (const cube of cubes) {
    if (cube.owner !== 'player' || cube.degraded) continue;
    let count = 0;
    if (cube.themeId === 'hotel' && staffedSlots.has(makeSlotKey(cube.id, 0))) count++;
    if (cube.secondThemeId === 'hotel' && staffedSlots.has(makeSlotKey(cube.id, 1))) count++;
    if (count) units.set(cube.id, count);
  }
  return units;
}

export interface HousingQueueItem {
  applicantId: number;
  spouseId: number | null;
  applicantName: string;
  spouseName: string | null;
  requestMonth: number;
  waitingMonths: number;
  employed: boolean;
  married: boolean;
  children: number;
  priority: number;
  /** V3.267: applicant + spouse + dependent children who must fit
   *  together in one real house allocation. */
  householdSize: number;
  /** V3.267: plain player-facing reason this family is still waiting,
   *  measured from real house units/occupants when cubes are supplied. */
  waitingReasonAr: string;
}

export function getHousingQueue(
  citizens: Citizen[],
  totalMonths: number,
  cubes?: Cube[]
): HousingQueueItem[] {
  const byId = new Map<number, Citizen>();
  for (const c of citizens) byId.set(c.id, c);

  // V3.347: the employed priority bonus reads the one employment
  // source whenever cubes are known — a stale job record
  // (demolished/repurposed seat, wrong slot/theme, private
  // employer gone) no longer earns +25 or the «يعمل» label.
  // V3.616: that source is workingCitizenIds (standing workplace
  // only) — a seat in a degraded stopped building produces
  // nothing and is paid no wage, so it earns no bonus either,
  // like V3.611-V3.615. Without cubes the seat cannot be
  // validated, so the bare record is all that can be read; every
  // real consumer (view, allocation, arrival camp) passes cubes.
  const registeredIds = cubes
    ? workingCitizenIds(cubes, citizens, totalMonths)
    : null;
  const headIds = getHousedHouseholdHeadIds(citizens, totalMonths, cubes);
  const visitedIds = new Set<number>();
  const queue: HousingQueueItem[] = [];

  for (const c of citizens) {
    if (visitedIds.has(c.id)) continue;
    if (headIds.has(c.id)) continue;

    const spouse =
      c.spouseId !== null ? byId.get(c.spouseId) ?? null : null;
    // V3.763: a self spouseId is no marriage (V3.753 law) — the
    // reciprocal check passed against himself, queueing a single
    // applicant as married to himself at household size 2.
    const validSpouse =
      spouse && spouse.id !== c.id && spouse.spouseId === c.id && !headIds.has(spouse.id)
        ? spouse
        : null;

    // Determine if this citizen (or their spouse) has an active housing request
    const cReq = c.housingRequestMonth;
    const sReq = validSpouse ? validSpouse.housingRequestMonth : null;
    if (cReq === null && sReq === null) continue;

    // Primary applicant is lower id between spouses (or the single citizen)
    const primary =
      validSpouse && validSpouse.id < c.id ? validSpouse : c;
    const partner =
      validSpouse ? (primary.id === c.id ? validSpouse : c) : null;

    visitedIds.add(primary.id);
    if (partner) visitedIds.add(partner.id);

    if (ageYears(primary, totalMonths) < 15 && (!partner || ageYears(partner, totalMonths) < 15)) {
      continue;
    }

    const requestMonth =
      cReq !== null && sReq !== null
        ? Math.min(cReq, sReq)
        : (cReq ?? sReq ?? totalMonths);

    const waitingMonths = Math.max(0, totalMonths - requestMonth);
    const employed = registeredIds
      ? registeredIds.has(primary.id) ||
        (partner !== null && registeredIds.has(partner.id))
      : primary.jobCubeId !== null ||
        (partner !== null && partner.jobCubeId !== null);
    const married = partner !== null;

    // Count actual dependent children of primary/partner (never siblings in parents' house)
    let children = 0;
    for (const other of citizens) {
      if (other.id === primary.id || (partner && other.id === partner.id)) continue;
      if (
        other.parentIds &&
        (other.parentIds[0] === primary.id ||
          other.parentIds[1] === primary.id ||
          (partner &&
            (other.parentIds[0] === partner.id ||
              other.parentIds[1] === partner.id))) &&
        !headIds.has(other.id) &&
        !hasLivingSpouse(other, citizens)
      ) {
        children += 1;
      }
    }

    // Element 4.3 exact priority formula
    const priority =
      waitingMonths * 10 +
      (employed ? 25 : 0) +
      (married ? 20 : 0) +
      children * 5;

    queue.push({
      applicantId: primary.id,
      spouseId: partner ? partner.id : null,
      applicantName: primary.name,
      spouseName: partner ? partner.name : null,
      requestMonth,
      waitingMonths,
      employed,
      married,
      children,
      priority,
      householdSize: 1 + (partner ? 1 : 0) + children,
      waitingReasonAr: '',
    });
  }

  // FIX 2 (complaints bundle): anti-starvation tiering. The raw formula
  // (waiting×10 + employed 25 + married 20 + children×5) has a FIXED
  // gap between two applicants who both keep waiting (both gain
  // +10/month), so a single unemployed applicant stays last forever
  // behind a married employed one. Anyone waiting >= 6 months now
  // outranks everyone waiting less — inside a tier the formula still
  // decides. (Raising the waiting coefficient alone cannot close the
  // gap: it grows for both sides together.)
  queue.sort((a, b) => {
    const aTier = a.waitingMonths >= 6 ? 0 : 1;
    const bTier = b.waitingMonths >= 6 ? 0 : 1;
    if (aTier !== bTier) return aTier - bTier;
    if (b.priority !== a.priority) return b.priority - a.priority;
    if (a.requestMonth !== b.requestMonth) return a.requestMonth - b.requestMonth;
    return a.applicantId - b.applicantId;
  });

  // V3.267: name why each family waits from the same real capacity
  // the grant loop uses (house units × HOUSE_CAPACITY, counted per
  // land unit). Without cubes we can only state the fitting rule;
  // with cubes we distinguish no house, no fitting free space, and
  // earlier fitting requests ahead. V3.354: an earlier family that
  // fits nowhere is skipped only for a place it cannot use; its
  // request month, priority and place for a suitable place remain.
  const unitsByCube = new Map<number, number>();
  if (cubes) {
    for (const unit of standingHouseUnits(cubes)) {
      unitsByCube.set(unit.cubeId, (unitsByCube.get(unit.cubeId) ?? 0) + 1);
    }
  }
  const personsByCube = new Map<number, number>();
  for (const c of citizens) {
    if (c.homeCubeId !== null) {
      personsByCube.set(c.homeCubeId, (personsByCube.get(c.homeCubeId) ?? 0) + 1);
    }
  }
  let largestFree = 0;
  for (const [cubeId, units] of unitsByCube.entries()) {
    const free = units * HOUSE_CAPACITY - (personsByCube.get(cubeId) ?? 0);
    if (free > largestFree) largestFree = free;
  }
  // V3.1805: household size and house capacity named with
  // individualsCountAr, never bare counts.
  queue.forEach((item, idx) => {
    if (!cubes) {
      item.waitingReasonAr =
        `مستنيين بيت يكفي الأسرة (${individualsCountAr(item.householdSize)}؛ البيت يسع ${individualsCountAr(HOUSE_CAPACITY)})`;
    } else if (unitsByCube.size === 0) {
      item.waitingReasonAr =
        `مفيش بيت مبني يكفي الأسرة (${individualsCountAr(item.householdSize)}؛ البيت يسع ${individualsCountAr(HOUSE_CAPACITY)})`;
    } else if (largestFree < item.householdSize) {
      item.waitingReasonAr =
        `مفيش مكان فاضي يكفي الأسرة كلها؛ دورهم وأولويتهم محفوظين`;
    } else if (queue.slice(0, idx).some((earlier) => earlier.householdSize <= largestFree)) {
      item.waitingReasonAr =
        `طلبات قبلهم في الدور؛ التخصيص بالترتيب`;
    } else if (idx > 0) {
      item.waitingReasonAr =
        `مكان مناسب؛ هيتخطاهم مؤقتًا، محفوظين لمكان يناسبهم`;
    } else {
      item.waitingReasonAr =
        `مكان مناسب؛ التخصيص بدور المكتب (${individualsCountAr(item.householdSize)})`;
    }
  });

  return queue;
}

export interface HousingCapacityView {
  houseUnits: number;
  capacity: number;
  housed: number;
  homeless: number;
  hotelResidents: number;
  withoutAnyRoof: number;
  freePlaces: number;
  largestFree: number;
  overCapacity: number;
  staleHomeRecords: number;
  degradedHouseUnits: number;
  queue: HousingQueueItem[];
  waitingPeople: number;
  longestWaitMonths: number;
  linesAr: string[];
}

/**
 * V3.314: one honest housing view — house, capacity and waiting
 * exactly as the housing office grants them. Capacity is counted
 * per land unit (two house units on one land unit hold
 * 2 × HOUSE_CAPACITY together; a citizen is recorded on the land,
 * not on one named unit), several households may share while the
 * total fits, and the queue is ordered: a family that fits
 * nowhere keeps its turn and priority for a suitable place, while
 * a later family that fits an otherwise unusable free place is
 * housed instead of leaving it empty (V3.354). Limits declared:
 * homeless people and queue requests are different counts, a
 * degraded house grants nobody new and is no free capacity
 * (V3.600; residents already home keep it), and the hotel
 * is not permanent housing.
 */
export function housingCapacityView(
  citizens: Citizen[],
  cubes: Cube[],
  totalMonths: number
): HousingCapacityView {
  const units = getOwnedHouseUnits(cubes);
  const unitsByCube = new Map<number, number>();
  for (const unit of units) {
    unitsByCube.set(unit.cubeId, (unitsByCube.get(unit.cubeId) ?? 0) + 1);
  }
  const standingUnits = standingHouseUnits(cubes);
  const standingUnitsByCube = new Map<number, number>();
  for (const unit of standingUnits) {
    standingUnitsByCube.set(unit.cubeId, (standingUnitsByCube.get(unit.cubeId) ?? 0) + 1);
  }
  const cubeById = new Map(cubes.map((cube) => [cube.id, cube]));
  const staffedHotels = staffedHotelUnits(cubes, citizens);
  const degradedHouseUnits = units.filter(
    (unit) => cubeById.get(unit.cubeId)?.degraded
  ).length;

  const personsByCube = new Map<number, number>();
  let housed = 0;
  let homeless = 0;
  let hotelResidents = 0;
  let staleHomeRecords = 0;
  for (const citizen of citizens) {
    // V3.731: classify by standing shelter (V3.704 law), not the
    // raw home record — a tenant V3.722 lodged keeps a stale home
    // id on a farm/foreign plot and was counted neither homeless
    // nor a hotel resident, so the panel undercounted its own
    // «نازل بالفندق» tenant. The stale record is still declared.
    if (citizen.homeCubeId !== null && unitsByCube.has(citizen.homeCubeId)) {
      housed += 1;
      personsByCube.set(
        citizen.homeCubeId,
        (personsByCube.get(citizen.homeCubeId) ?? 0) + 1
      );
    } else {
      homeless += 1;
      if (citizen.homeCubeId !== null) staleHomeRecords += 1;
      const hotel = citizen.hotelCubeId != null
        ? cubeById.get(citizen.hotelCubeId)
        : undefined;
      // V3.557: a degraded hotel is stopped — its residents are not roofed.
      if (hotel?.owner === 'player' && staffedHotels.has(hotel.id)) {
        hotelResidents += 1;
      }
    }
  }

  let freePlaces = 0;
  let largestFree = 0;
  let overCapacity = 0;
  for (const [cubeId, count] of unitsByCube.entries()) {
    const persons = personsByCube.get(cubeId) ?? 0;
    // Over-capacity is measured against the physical house (births
    // in place); free places only exist in a standing house.
    const physicalFree = count * HOUSE_CAPACITY - persons;
    if (physicalFree < 0) overCapacity += -physicalFree;
    const standing = standingUnitsByCube.get(cubeId) ?? 0;
    const free = standing * HOUSE_CAPACITY - persons;
    if (standing > 0 && free > 0) {
      freePlaces += free;
      if (free > largestFree) largestFree = free;
    }
  }

  const queue = getHousingQueue(citizens, totalMonths, cubes);
  const waitingPeople = queue.reduce(
    (sum, item) => sum + item.householdSize,
    0
  );
  const longestWaitMonths = queue.reduce(
    (max, item) => Math.max(max, item.waitingMonths),
    0
  );
  const capacity = standingUnits.length * HOUSE_CAPACITY;

  const linesAr = [
    units.length === 0
      ? 'البيت والسعة: مفيش بيت مبني، فالسعة صفر.'
      : standingUnits.length === 0
        ? `عندك ${stoppedHousesCountAr(units.length)}، السعة الشغالة صفر`
        : `${workingHousesCountAr(standingUnits.length)}، كل بيت يسع ${citizensCountAr(HOUSE_CAPACITY)}، السعة ${citizensCountAr(capacity)}`,
    ...(units.length === 0
      ? [`البيت الواحد يسع ${citizensCountAr(HOUSE_CAPACITY)} دائمًا.`]
      : [`ساكن ${citizensCountAr(housed)} · فاضي ${placesCountAr(freePlaces)} · أكبر فراغ بقطعة ${placesCountAr(largestFree)}`]),
    'الفندق سكن مؤقت لخمسة، يؤويهم فعلًا.',
    'السعة على قطعة الأرض كلها، مش بيت بعينه.',
    `لو فيها بيتين تسع ${citizensCountAr(2 * HOUSE_CAPACITY)} معًا.`,
    'كذا أسرة ممكن تسكن معًا، مش أسرة لكل بيت.',
    queue.length === 0
      ? 'الانتظار: مفيش طلب سكن في الدور دلوقتي.'
      : `${countedVerbAr(queue.length, 'طلب الدور', 'طلبا الدور', 'طلبات الدور')} ${requestsCountAr(queue.length)} · ${countedVerbAr(waitingPeople, 'المنتقل', 'المنتقلان', 'المنتقلون')} ${citizensCountAr(waitingPeople)} · أطول انتظار ${monthsCountAr(longestWaitMonths)}`,
    ...(queue.length === 0 ? [] : [`أول طلب: ${queue[0].waitingReasonAr}`]),
    'اللي مستني ٦ شهور أو أكتر ييجي قبل الأقل.',
    'الأولوية: انتظار وشغل وزواج وعدد أبناء.',
    'التخصيص يومي وعند البناء، بالترتيب.',
    'دورها وأولويتها يفضلوا محفوظين لمكان يناسبها.',
    'الأصغر تسكنه بدل ما يفضل فاضي.',
    'مفيش معاد مضمون للسكن.',
    `بلا بيت دائم ${citizensCountAr(homeless)}، ${homeless === 0 ? 'منهم' : fromThemAr(homeless)} ${citizensCountAr(hotelResidents)} في فندق`,
    `و${citizensCountAr(homeless - hotelResidents)} بلا أي سقف، مش عدد الطلبات.`,
    'الطفل ينتظر مع أسرته بلا طلب لوحده.',
    'ساكن مع أهله يطلب استقلالًا من سن ١٥.',
    'الزوجين لهم طلب واحد.',
  ];
  if (overCapacity > 0) {
    linesAr.push(
      `فوق السعة ${citizensCountAr(overCapacity)}؛ مش بتتطرد عشان طفل.`
    );
  }
  if (staleHomeRecords > 0) {
    linesAr.push(
      `قيد سكن قديم: ${recordsCountAr(staleHomeRecords)}، مش ${countedVerbAr(staleHomeRecords, 'محسوب ساكن', 'محسوبان ساكنان', 'محسوبين ساكنين')}.`
    );
  }
  if (degradedHouseUnits > 0) {
    linesAr.push(
      `${stoppedHousesCountAr(degradedHouseUnits)} صيانة، مش بيستقبل سكان جداد`
    );
  }

  return {
    houseUnits: units.length,
    capacity,
    housed,
    homeless,
    hotelResidents,
    withoutAnyRoof: homeless - hotelResidents,
    freePlaces,
    largestFree,
    overCapacity,
    staleHomeRecords,
    degradedHouseUnits,
    queue,
    waitingPeople,
    longestWaitMonths,
    linesAr,
  };
}

export interface HousingOfficeResult {
  citizens: Citizen[];
  policeRecords: PoliceRecord[];
  officeFaxes: OfficeFax[];
  housingGranted: number;
  hotelGranted: number;
  faxesSent: number;
}

const MAX_STORED_FAXES = 30;

// Element 4.2, 4.3 & 4.4: Sequential live-capacity grants + at most 1 housing fax per month
export function runHousingOffice(
  citizens: Citizen[],
  cubes: Cube[],
  totalMonths: number,
  policeRecords: PoliceRecord[],
  officeFaxes: OfficeFax[]
): HousingOfficeResult {
  const next: Citizen[] = citizens.map((c) => ({
    ...c,
    attrs: { ...c.attrs },
    memories: Array.isArray(c.memories) ? [...c.memories] : [],
    parentIds: c.parentIds
      ? ([c.parentIds[0], c.parentIds[1]] as [number, number])
      : null,
  }));
  const nextRecords: PoliceRecord[] = [...policeRecords];
  const nextFaxes: OfficeFax[] = [...officeFaxes];

  // Clear stale housing requests on anyone who is already a housed household head
  const initialHeadIds = getHousedHouseholdHeadIds(next, totalMonths, cubes);
  for (const c of next) {
    if (initialHeadIds.has(c.id) && c.housingRequestMonth !== null) {
      c.housingRequestMonth = null;
    }
  }

  // Per-cube house building slots (1 or 2)
  const houseSlotsByCube = new Map<number, number>();
  const houseCubeIds: number[] = [];
  for (const unit of standingHouseUnits(cubes)) {
    const prev = houseSlotsByCube.get(unit.cubeId) ?? 0;
    houseSlotsByCube.set(unit.cubeId, prev + 1);
    if (prev === 0) houseCubeIds.push(unit.cubeId);
  }
  houseCubeIds.sort((a, b) => a - b);

  // FIX 2 (complaints bundle): grants are sized in PERSONS, not
  // households. A house unit holds HOUSE_CAPACITY (5) people, so
  // several small households can share one unit — the old rule capped
  // at one household per unit and left 4 of 5 beds empty. Capacity is
  // counted per cube (citizens carry no slot assignment): a cube with
  // U house units holds U × 5 persons. The household size is the same
  // party the grant loop moves (applicant + spouse + dependent
  // children, i.e. 1 + spouse?1:0 + queue children).
  const findFreeHouseCube = (householdSize: number): number | null => {
    const personsByCube = new Map<number, number>();
    for (const c of next) {
      if (c.homeCubeId !== null) {
        personsByCube.set(
          c.homeCubeId,
          (personsByCube.get(c.homeCubeId) ?? 0) + 1
        );
      }
    }
    // V3.354 best fit: use the tightest free place that holds this
    // household, preserving a larger free place for a larger family
    // ahead in the queue whenever one exists.
    let bestCubeId: number | null = null;
    let bestFree = Number.POSITIVE_INFINITY;
    for (const cubeId of houseCubeIds) {
      const units = houseSlotsByCube.get(cubeId) ?? 0;
      const persons = personsByCube.get(cubeId) ?? 0;
      const free = units * HOUSE_CAPACITY - persons;
      if (householdSize <= free && free < bestFree) {
        bestCubeId = cubeId;
        bestFree = free;
      }
    }
    return bestCubeId;
  };

  // V3.410: stale hotel lodging never survives its hotel.
  // V3.730: only a standing house ends lodging (V3.704 law) — a
  // stale home id on a farm/foreign plot is roofless, so the
  // tenant V3.722 lodged is not evicted and re-lodged every pass.
  const staffedHotels = staffedHotelUnits(cubes, next);
  for (const c of next) {
    if (c.hotelCubeId == null) continue;
    const hc = cubes[c.hotelCubeId];
    const home = c.homeCubeId != null
      ? cubes.find((x) => x.id === c.homeCubeId) : undefined;
    const housed = home?.owner === 'player' &&
      (home.themeId === 'house' || home.secondThemeId === 'house');
    if (!hc || !staffedHotels.has(hc.id) || housed) c.hotelCubeId = null;
  }
  let nextHouseholdId = getNextHouseholdId(next);
  let housingGranted = 0;
  let hotelGranted = 0;

  // Process sequentially against LIVE capacity & LIVE queue
  while (true) {
    const queue = getHousingQueue(next, totalMonths, cubes);
    if (queue.length === 0) break;

    // V3.354: grant in queue order to the first household that fits
    // a real free place. A household that fits nowhere is skipped
    // only for places it cannot use — its request month is never
    // touched, so its waiting time, priority and turn for the next
    // suitable place are preserved in full, while a smaller later
    // household is housed instead of the place staying empty.
    let top: HousingQueueItem | null = null;
    let freeCubeId: number | null = null;
    for (const item of queue) {
      const size = 1 + (item.spouseId !== null ? 1 : 0) + item.children;
      const cubeId = findFreeHouseCube(size);
      if (cubeId !== null) {
        top = item;
        freeCubeId = cubeId;
        break;
      }
    }
    if (top === null || freeCubeId === null) break;

    const applicant = next.find((c) => c.id === top.applicantId);
    if (!applicant) break;
    const spouse =
      top.spouseId !== null
        ? next.find((c) => c.id === top.spouseId) ?? null
        : null;

    const newHhId = nextHouseholdId++;
    const liveHeadIds = getHousedHouseholdHeadIds(next, totalMonths, cubes);

    // Move applicant, spouse, and their dependent unmarried non-head children
    applicant.householdId = newHhId;
    applicant.homeCubeId = freeCubeId;
    applicant.hotelCubeId = null;
    applicant.housingRequestMonth = null;

    if (spouse) {
      spouse.householdId = newHhId;
      spouse.homeCubeId = freeCubeId;
      spouse.hotelCubeId = null;
      spouse.housingRequestMonth = null;
    }

    for (const other of next) {
      if (other.id === applicant.id || (spouse && other.id === spouse.id)) continue;
      if (liveHeadIds.has(other.id) || hasLivingSpouse(other, next)) continue;
      if (
        other.parentIds &&
        (other.parentIds[0] === applicant.id ||
          other.parentIds[1] === applicant.id ||
          (spouse &&
            (other.parentIds[0] === spouse.id ||
              other.parentIds[1] === spouse.id)))
      ) {
        other.householdId = newHhId;
        other.homeCubeId = freeCubeId;
        other.hotelCubeId = null;
      }
    }

    // V5 Prompt 5 Element 2: Record 'got_housing' memory on granted citizen (and spouse if married couple)
    const housingMem = {
      month: totalMonths,
      kind: 'got_housing' as const,
      cubeId: freeCubeId,
      amount: null,
    };
    const appIdx = next.findIndex((c) => c.id === applicant.id);
    if (appIdx >= 0) next[appIdx] = addCitizenMemory(next[appIdx], housingMem);
    if (spouse) {
      const spIdx = next.findIndex((c) => c.id === spouse.id);
      if (spIdx >= 0) next[spIdx] = addCitizenMemory(next[spIdx], housingMem);
    }

    housingGranted += 1;
    const label = spouse
      ? `تخصيص مسكن لأسرة ${applicant.name} و${spouse.name}`
      : `تخصيص مسكن للمواطن ${applicant.name}`;
    const ids = spouse ? [applicant.id, spouse.id] : [applicant.id];
    nextRecords.push(createPoliceRecord(totalMonths, 'housing', label, ids));
  }

  // V3.410 owner: building a hotel must empty tents too. Remaining
  // queue families take temporary hotel lodging (5 per hotel unit),
  // keep their permanent-house request and queue place, and leave
  // the camp. A later house grant above clears hotelCubeId.
  {
    // V3.557/V3.1318: a degraded or unstaffed hotel lodges nobody new.
    const hotelUnitsByCube = staffedHotelUnits(cubes, next);
    while (hotelUnitsByCube.size > 0) {
      const queue = getHousingQueue(next, totalMonths, cubes)
        .filter((item) => {
          const a = next.find((c) => c.id === item.applicantId);
          if (!a) return false;
          // V3.722: lodging eligibility reads standing shelter
          // (V3.704 law), not raw homeCubeId — a stale home id on
          // a farm/foreign plot is roofless and the hotel must
          // lodge him; a standing house (any slot, degraded keeps
          // residents) or standing hotel already shelters.
          const home = a.homeCubeId != null
            ? cubes.find((c) => c.id === a.homeCubeId) : undefined;
          if (
            home?.owner === 'player' &&
            (home.themeId === 'house' || home.secondThemeId === 'house')
          ) return false;
          const hotel = a.hotelCubeId != null
            ? cubes.find((c) => c.id === a.hotelCubeId) : undefined;
          if (
            hotel?.owner === 'player' && !hotel.degraded &&
            (hotel.themeId === 'hotel' || hotel.secondThemeId === 'hotel')
          ) return false;
          return true;
        });
      let placed = false;
      for (const item of queue) {
        const size = 1 + (item.spouseId !== null ? 1 : 0) + item.children;
        let bestCubeId: number | null = null; let bestFree = Infinity;
        for (const [cubeId, units] of hotelUnitsByCube.entries()) {
          const occupied = next.filter((c) => c.hotelCubeId === cubeId).length;
          const free = units * HOUSE_CAPACITY - occupied;
          if (size <= free && free < bestFree) { bestCubeId = cubeId; bestFree = free; }
        }
        if (bestCubeId === null) continue;
        const applicant = next.find((c) => c.id === item.applicantId)!;
        const spouse = item.spouseId !== null ? next.find((c) => c.id === item.spouseId) ?? null : null;
        const headIds = getHousedHouseholdHeadIds(next, totalMonths, cubes);
        applicant.hotelCubeId = bestCubeId; applicant.inCamp = false;
        if (spouse) { spouse.hotelCubeId = bestCubeId; spouse.inCamp = false; }
        for (const other of next) {
          if (other.id === applicant.id || (spouse && other.id === spouse.id)) continue;
          if (headIds.has(other.id) || hasLivingSpouse(other, next)) continue;
          if (other.parentIds && (other.parentIds[0] === applicant.id || other.parentIds[1] === applicant.id ||
            (spouse && (other.parentIds[0] === spouse.id || other.parentIds[1] === spouse.id)))) {
            other.hotelCubeId = bestCubeId; other.inCamp = false;
          }
        }
        hotelGranted += 1; placed = true; break;
      }
      if (!placed) break;
    }
  }

  // Element 4.4: Palace Fax — at most one housing fax per month
  let faxesSent = 0;
  const remainingQueue = getHousingQueue(next, totalMonths, cubes);
  if (remainingQueue.length > 0) {
    const maxWaiting = remainingQueue.reduce(
      (m, q) => Math.max(m, q.waitingMonths),
      0
    );
    const alreadySentThisMonth = nextFaxes.some(
      (f) => f.office === 'housing' && f.month === totalMonths
    );
    if (
      !alreadySentThisMonth &&
      (remainingQueue.length >= 3 || maxWaiting >= 2)
    ) {
      const n = remainingQueue.length;
      const m = Math.max(1, maxWaiting);
      nextFaxes.push({
        id: `fax-housing-${totalMonths}`,
        month: totalMonths,
        office: 'housing',
        textAr: `إسكان: ${familiesCountAr(n)} ${countedVerbAr(n, 'تنتظر', 'تنتظران', 'تنتظر')} ${monthsObjectCountAr(m)}`,
        actionThemeId: 'house',
        status: 'unread',
      });
      faxesSent = 1;
    }
  }

  const trimmedFaxes =
    nextFaxes.length > MAX_STORED_FAXES
      ? nextFaxes.slice(nextFaxes.length - MAX_STORED_FAXES)
      : nextFaxes;

  return {
    citizens: next,
    policeRecords: nextRecords,
    officeFaxes: trimmedFaxes,
    housingGranted,
    hotelGranted,
    faxesSent,
  };
}
