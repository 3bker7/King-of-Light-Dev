/**
 * ONE DOOR FOR EVERY PERSON WHO ENTERS OR LEAVES A KINGDOM.
 *
 * The model could always say how many people it had; it could not say why the number changed, and it could not prove
 * that migration moved people rather than manufacturing them. This module is the book that answers both: every birth,
 * death, arrival and departure is written here with its cause, and the year's population is checked against the book.
 *
 * DESIGN CHOICES, NOT MEASURED RESULTS: the ledger has no thresholds. It reads and reports; it never changes a number.
 * Wiring it into a run is a separate step, and the run with the ledger attached must equal the run without it, entry
 * for entry, or the wiring is wrong.
 */

export type PopulationEntryKind = 'birth' | 'death' | 'immigration' | 'emigration';

export interface PopulationEntry {
  year: number;
  /** The person's own id, stable across households and kingdoms. */
  personId: number;
  kind: PopulationEntryKind;
  householdId: number;
  /** The kingdom the entry happened in: the origin for an emigration, the destination for an immigration. */
  kingdomId: string;
  /** Why it happened, in the model's own words. Never empty: an unexplained entry is a defect. */
  reason: string;
}

export interface YearBook {
  kingdomId: string;
  year: number;
  startPopulation: number;
  endPopulation: number;
  births: number;
  deaths: number;
  immigration: number;
  emigration: number;
  entries: PopulationEntry[];
}

export interface LedgerCheck {
  ok: boolean;
  /** start + births - deaths + immigration - emigration, the population the book says should be standing. */
  expected: number;
  actual: number;
  problems: string[];
}

/** Close a year: count the entries and check the count against the population the run actually reports. */
export function closeYear(
  kingdomId: string,
  year: number,
  startPopulation: number,
  endPopulation: number,
  entries: PopulationEntry[],
): YearBook {
  const count = (k: PopulationEntryKind) => entries.filter((e) => e.kind === k).length;
  return {
    kingdomId,
    year,
    startPopulation,
    endPopulation,
    births: count('birth'),
    deaths: count('death'),
    immigration: count('immigration'),
    emigration: count('emigration'),
    entries,
  };
}

export function checkYear(book: YearBook): LedgerCheck {
  const problems: string[] = [];
  const expected = book.startPopulation + book.births - book.deaths + book.immigration - book.emigration;
  if (expected !== book.endPopulation) {
    problems.push(
      `population does not close: start ${book.startPopulation} + births ${book.births} - deaths ${book.deaths} ` +
        `+ in ${book.immigration} - out ${book.emigration} = ${expected}, but the run reports ${book.endPopulation}`,
    );
  }
  for (const e of book.entries) {
    if (!e.reason || !e.reason.trim()) problems.push(`entry with no reason: ${e.kind} ${e.personId} in ${e.year}`);
    if (e.kingdomId !== book.kingdomId) problems.push(`entry for another kingdom: ${e.kingdomId} in ${book.kingdomId}`);
    if (e.year !== book.year) problems.push(`entry for another year: ${e.year} in ${book.year}`);
  }
  const seen = new Map<number, PopulationEntryKind[]>();
  for (const e of book.entries) {
    const k = seen.get(e.personId) ?? [];
    k.push(e.kind);
    seen.set(e.personId, k);
  }
  for (const [personId, kinds] of seen) {
    const births = kinds.filter((k) => k === 'birth').length;
    const deaths = kinds.filter((k) => k === 'death').length;
    if (births > 1) problems.push(`person ${personId} born twice in ${book.year}`);
    if (deaths > 1) problems.push(`person ${personId} died twice in ${book.year}`);
    if (births === 1 && deaths === 1) problems.push(`person ${personId} born and died in the same year`);
  }
  return { ok: problems.length === 0, expected, actual: book.endPopulation, problems };
}

/** The regional rule: migration moves people between kingdoms, so the books of a region must sum to zero movement. */
export function checkRegion(books: YearBook[]): { ok: boolean; problems: string[] } {
  const problems: string[] = [];
  const arrived = books.reduce((s, b) => s + b.immigration, 0);
  const left = books.reduce((s, b) => s + b.emigration, 0);
  if (arrived !== left) {
    problems.push(`region does not conserve people: ${arrived} arrived, ${left} left`);
  }
  const departures = new Map<number, string>();
  for (const b of books) {
    for (const e of b.entries) {
      if (e.kind === 'emigration') departures.set(e.personId, b.kingdomId);
    }
  }
  for (const b of books) {
    for (const e of b.entries) {
      if (e.kind !== 'immigration') continue;
      const from = departures.get(e.personId);
      if (from === undefined) problems.push(`person ${e.personId} arrived in ${b.kingdomId} without leaving anywhere`);
      else if (from === b.kingdomId) problems.push(`person ${e.personId} arrived in the kingdom they left`);
    }
  }
  return { ok: problems.length === 0, problems };
}
