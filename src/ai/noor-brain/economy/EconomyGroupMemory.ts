/**
 * A GROUP'S ACCOUNT, NOT ITS MOOD.
 *
 * The kingdom already reads where each group stands this year: how many households it has, whether they are short of
 * what they need, how much say they seem to have. What it does not keep is the account: how many years running these
 * people have paid, how much of it they paid, what came back, what was promised and whether it was kept, and how long
 * they have gone without. Twenty years of heavy payment is not one year of it, and a concession does not erase the
 * years before it landed.
 *
 * This module is the account book. It decides nothing: the caller names the groups, records each year's payment and
 * receipt, says whether the group was short that year, and records concessions and promises. The module keeps the
 * running totals, the runs, the ages and the gaps, and can say whether two groups whose present looks the same have
 * the same record.
 *
 * DESIGN CHOICES, NOT MEASURED RESULTS:
 *   - The caller's `deprived` flag is the only thing that counts a year as deprived. This module carries no poverty
 *     line of its own; a group cannot be called deprived here because its income crossed a number this file invented.
 *   - "Years since the last concession" is counted in years on record after it, not calendar years, so a gap in the
 *     record is not mistaken for a long peace.
 *   - A promise with no settlement is open. It is never counted as kept or broken by default.
 */

/** One group's year, as the caller reads it. The module keeps no view of its own about any of these numbers. */
export interface GroupYearRecord {
  year: number;
  /** households in the group that year */
  households: number;
  /** coin the group paid the crown that year */
  paid: number;
  /** coin the crown paid the group that year: relief, wages, anything that came back */
  received: number;
  /** the caller's reading: was the group short of what it needed this year */
  deprived: boolean;
  /** 0..1, how much say the group believes it has, as the caller reads it. Left to the caller because the model has
   *  no reading of belief and this module will not invent one. */
  influence: number;
}

/** A thing the crown gave up or gave away, and the year it landed. */
export interface Concession { year: number; kind: string; size: number }

/** Something the crown said it would do. Open until it is settled, and open is its own answer. */
export interface Promise { year: number; kind: string; settledYear?: number; kept?: boolean }

export interface GroupAccount {
  /** the caller's name for the group; this module does not name groups */
  group: string;
  /** one entry per observed year, oldest first */
  years: GroupYearRecord[];
  concessions?: Concession[];
  promises?: Promise[];
}

export interface GroupMemoryReading {
  group: string;
  years: number;
  householdsNow: number;
  /** coin paid over the whole record */
  paid: number;
  /** coin received over the whole record */
  received: number;
  /** paid less received: what the group is down over the record */
  net: number;
  /** what the group paid in its last recorded year, per household then */
  paidPerHouseholdNow: number;
  /** years the caller recorded as deprived */
  deprivationYears: number;
  /** the longest unbroken run of deprived years on the record */
  longestRunDeprived: number;
  /** the unbroken run of deprived years ending at the last recorded year */
  currentRunDeprived: number;
  concessions: number;
  lastConcessionYear: number | null;
  /** years on record after the last concession, not calendar years */
  yearsSinceLastConcession: number | null;
  promisesMade: number;
  promisesKept: number;
  promisesBroken: number;
  promisesOpen: number;
  influenceNow: number;
  /** how far the believed influence has moved across the record */
  influenceChange: number;
  influenceLowest: number;
}

/** What a group's present looks like, with no history in it. */
export interface GroupPresent {
  households: number;
  paidThisYear: number;
  receivedThisYear: number;
  deprivedThisYear: boolean;
  influence: number;
}

/** The whole account, read once. */
export function groupMemory(account: GroupAccount): GroupMemoryReading {
  const years = account.years;
  const concessions = account.concessions ?? [];
  const promises = account.promises ?? [];
  let paid = 0;
  let received = 0;
  let deprivationYears = 0;
  let longestRun = 0;
  let run = 0;
  let influenceLowest = Number.POSITIVE_INFINITY;
  for (const y of years) {
    paid += y.paid;
    received += y.received;
    if (y.deprived) { deprivationYears++; run++; if (run > longestRun) longestRun = run; } else run = 0;
    if (y.influence < influenceLowest) influenceLowest = y.influence;
  }
  let currentRun = 0;
  for (let i = years.length - 1; i >= 0 && years[i].deprived; i--) currentRun++;

  let lastConcessionYear: number | null = null;
  let lastConcessionIndex = -1;
  for (const c of concessions) {
    const idx = years.findIndex((y) => y.year === c.year);
    // a concession dated to a year this record does not cover cannot be aged against it
    if (idx < 0) continue;
    if (idx >= lastConcessionIndex) { lastConcessionIndex = idx; lastConcessionYear = c.year; }
  }
  const yearsSinceLastConcession = lastConcessionIndex >= 0 ? years.length - 1 - lastConcessionIndex : null;

  let promisesKept = 0, promisesBroken = 0, promisesOpen = 0;
  for (const p of promises) {
    if (p.settledYear === undefined) promisesOpen++;
    else if (p.kept === true) promisesKept++;
    else if (p.kept === false) promisesBroken++;
    else promisesOpen++;
  }

  const last = years.length ? years[years.length - 1] : null;
  const first = years.length ? years[0] : null;
  return {
    group: account.group,
    years: years.length,
    householdsNow: last ? last.households : 0,
    paid,
    received,
    net: paid - received,
    paidPerHouseholdNow: last && last.households > 0 ? last.paid / last.households : 0,
    deprivationYears,
    longestRunDeprived: longestRun,
    currentRunDeprived: currentRun,
    concessions: concessions.length,
    lastConcessionYear,
    yearsSinceLastConcession,
    promisesMade: promises.length,
    promisesKept,
    promisesBroken,
    promisesOpen,
    influenceNow: last ? last.influence : 0,
    influenceChange: last && first ? last.influence - first.influence : 0,
    influenceLowest: Number.isFinite(influenceLowest) ? influenceLowest : 0,
  };
}

/** A group's present: this year only, no record behind it. */
export function presentOf(account: GroupAccount): GroupPresent {
  const last = account.years.length ? account.years[account.years.length - 1] : null;
  return {
    households: last ? last.households : 0,
    paidThisYear: last ? last.paid : 0,
    receivedThisYear: last ? last.received : 0,
    deprivedThisYear: last ? last.deprived : false,
    influence: last ? last.influence : 0,
  };
}

/** Do two groups look the same today? The test the record has to pass. */
export function samePresent(a: GroupAccount, b: GroupAccount, tolerance = 1e-9): boolean {
  const pa = presentOf(a), pb = presentOf(b);
  return pa.households === pb.households
    && Math.abs(pa.paidThisYear - pb.paidThisYear) <= tolerance * Math.max(1, Math.abs(pa.paidThisYear))
    && Math.abs(pa.receivedThisYear - pb.receivedThisYear) <= tolerance * Math.max(1, Math.abs(pa.receivedThisYear))
    && pa.deprivedThisYear === pb.deprivedThisYear
    && Math.abs(pa.influence - pb.influence) <= tolerance * Math.max(1, Math.abs(pa.influence));
}

export interface RecordDifference {
  /** what the two records do not agree on, named, with both sides */
  fields: { field: keyof GroupMemoryReading; a: number | string | null; b: number | string | null }[];
}

/** Where two groups whose present looks the same are not the same at all. */
export function recordDifference(a: GroupMemoryReading, b: GroupMemoryReading): RecordDifference {
  const fields: RecordDifference['fields'] = [];
  const numeric: (keyof GroupMemoryReading)[] = [
    'years', 'householdsNow', 'paid', 'received', 'net', 'paidPerHouseholdNow', 'deprivationYears',
    'longestRunDeprived', 'currentRunDeprived', 'concessions', 'lastConcessionYear', 'yearsSinceLastConcession',
    'promisesMade', 'promisesKept', 'promisesBroken', 'promisesOpen', 'influenceNow', 'influenceChange',
    'influenceLowest',
  ];
  for (const f of numeric) {
    const va = a[f] as number | null;
    const vb = b[f] as number | null;
    if (va !== vb) fields.push({ field: f, a: va, b: vb });
  }
  return { fields };
}

/** The account in plain lines, for a person reading it. */
export function describeGroupMemory(r: GroupMemoryReading): string[] {
  const lines: string[] = [];
  const money = (x: number) => x.toFixed(2);
  lines.push(`${r.group}: ${r.householdsNow} households, paid ${money(r.paid)} over ${r.years} years, received ${money(r.received)}`);
  if (r.years > 0) {
    lines.push(`  deprived in ${r.deprivationYears} of ${r.years} years, longest run ${r.longestRunDeprived}, running now ${r.currentRunDeprived}`);
  }
  if (r.concessions > 0) {
    lines.push(`  ${r.concessions} concession(s), the last in year ${r.lastConcessionYear}, ${r.yearsSinceLastConcession} years of record since`);
  } else {
    lines.push('  no concession on the record');
  }
  if (r.promisesMade > 0) {
    lines.push(`  promises: ${r.promisesKept} kept, ${r.promisesBroken} broken, ${r.promisesOpen} still open`);
  }
  lines.push(`  influence now ${r.influenceNow.toFixed(2)}, lowest ${r.influenceLowest.toFixed(2)}, moved ${r.influenceChange >= 0 ? '+' : ''}${r.influenceChange.toFixed(2)} over the record`);
  return lines;
}
