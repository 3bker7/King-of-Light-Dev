/**
 * WHO MOVED, AND WHO STAYED WHERE THEY WERE BORN.
 *
 * The kingdom reads a household's class every year from its income against one essentials basket. That reading is a
 * photograph: it says where a household is, never whether it got there, or whether its children will be somewhere else.
 * The question the outside pass asked - how many children end up in a different class from their parents - cannot be
 * answered from a photograph, and in this model it cannot be answered at all, because nothing links a child to a
 * parent: a child is simply a member of the household it lives in.
 *
 * This module reads tracks instead: one household (or one person) followed across years, with its class and its wealth
 * each year, and optionally the id of the household it came out of. From tracks it answers:
 *
 *   - the transition matrix: where the households that were in each class at the start stood at the end;
 *   - the shares that stayed, rose and fell;
 *   - how much of the wealth ordering survives: the share of households still in the same fifth of the wealth
 *     distribution after the window;
 *   - and, where the caller can supply a parent link, the share of children in a different class from the parent they
 *     came out of. The model supplies no such link today; the reading is here so that it can be answered the day one
 *     exists.
 *
 * DESIGN CHOICES, NOT MEASURED RESULTS: the module has no threshold of its own. A window is two years the caller
 * names, "up" is a move to a higher class label and "down" a move to a lower one, and the wealth fifths are cut from
 * the households present at the start of the window, which is the only population both ends of the comparison share.
 */

export type ClassLabel = 'poor' | 'ordinary' | 'middle' | 'rich';

export const CLASSES: ClassLabel[] = ['poor', 'ordinary', 'middle', 'rich'];

export interface TrackYear {
  year: number;
  cls: ClassLabel;
  wealth: number;
}

export interface Track {
  id: number;
  /** one entry per observed year; order does not matter, a year missing means the track was not observed then */
  years: TrackYear[];
  /** the id of the household this one came out of, when the caller knows it */
  parentId?: number;
}

export interface ClassTransition {
  pairs: number;
  same: number;
  changed: number;
  changedShare: number;
  upward: number;
  downward: number;
  /** rows are the class at the start of the window, columns the class at the end */
  matrix: Record<ClassLabel, Record<ClassLabel, number>>;
  /** for each class at the start: how many were there, how many stayed, and the share that stayed */
  stayed: Record<ClassLabel, { from: number; stayed: number; stayShare: number }>;
}

const emptyMatrix = (): Record<ClassLabel, Record<ClassLabel, number>> => {
  const m = {} as Record<ClassLabel, Record<ClassLabel, number>>;
  for (const a of CLASSES) { m[a] = {} as Record<ClassLabel, number>; for (const b of CLASSES) m[a][b] = 0; }
  return m;
};

const at = (t: Track, year: number): TrackYear | undefined => t.years.find((y) => y.year === year);

/** Where the households of each class at `fromYear` stood at `toYear`. Only households observed in both are counted. */
export function classTransition(tracks: Track[], fromYear: number, toYear: number): ClassTransition {
  const matrix = emptyMatrix();
  let pairs = 0, same = 0, upward = 0, downward = 0;
  const from = {} as Record<ClassLabel, number>;
  for (const c of CLASSES) from[c] = 0;
  for (const t of tracks) {
    const a = at(t, fromYear);
    const b = at(t, toYear);
    if (!a || !b) continue;
    pairs++;
    from[a.cls]++;
    matrix[a.cls][b.cls]++;
    if (a.cls === b.cls) same++;
    else if (CLASSES.indexOf(b.cls) > CLASSES.indexOf(a.cls)) upward++;
    else downward++;
  }
  const stayed = {} as Record<ClassLabel, { from: number; stayed: number; stayShare: number }>;
  for (const c of CLASSES) stayed[c] = { from: from[c], stayed: matrix[c][c], stayShare: from[c] > 0 ? matrix[c][c] / from[c] : 0 };
  return {
    pairs, same, changed: pairs - same, changedShare: pairs > 0 ? (pairs - same) / pairs : 0, upward, downward, matrix, stayed,
  };
}

export interface QuintilePersistence {
  pairs: number;
  /** the share still in the same fifth of the wealth distribution */
  sameShare: number;
  /** the share in a higher fifth than they started in */
  upShare: number;
  /** the share in a lower fifth */
  downShare: number;
  /** rows are the fifth at the start, columns the fifth at the end */
  matrix: number[][];
}

/** How much of the wealth ordering survives the window: the share of households still in their own fifth. */
export function quintilePersistence(tracks: Track[], fromYear: number, toYear: number, fifths = 5): QuintilePersistence {
  const both = tracks
    .map((t) => ({ a: at(t, fromYear), b: at(t, toYear) }))
    .filter((p): p is { a: TrackYear; b: TrackYear } => p.a !== undefined && p.b !== undefined);
  const pairs = both.length;
  const matrix = Array.from({ length: fifths }, () => new Array(fifths).fill(0));
  if (pairs === 0) return { pairs: 0, sameShare: 0, upShare: 0, downShare: 0, matrix };
  // the cut is made on the wealth each household held at the start: the population both ends share
  const sorted = both.map((p) => p.a.wealth).slice().sort((x, y) => x - y);
  const cut = (w: number) => {
    let k = 0;
    while (k < fifths - 1 && w > sorted[Math.floor(((k + 1) * pairs) / fifths)]) k++;
    return k;
  };
  let same = 0, up = 0, down = 0;
  for (const p of both) {
    const a = cut(p.a.wealth);
    const b = cut(p.b.wealth);
    matrix[a][b]++;
    if (a === b) same++;
    else if (b > a) up++;
    else down++;
  }
  return { pairs, sameShare: same / pairs, upShare: up / pairs, downShare: down / pairs, matrix };
}

export interface GenerationalMobility {
  /** children whose parent link could be resolved and whose class was observed */
  pairs: number;
  /** children in a different class from their parent */
  changed: number;
  changedShare: number;
  upward: number;
  downward: number;
  /** for each parent class: how many children, how many in a different class */
  byParentClass: Record<ClassLabel, { children: number; changed: number; changedShare: number }>;
}

/**
 * How many children ended up in a different class from the household they came out of. A child's class is read at its
 * last observed year and the parent's at the child's first: the household the child was born into, not the one it
 * became. A track with no parent link, or a link to an id that is not in the list, is not counted.
 */
export function generationalMobility(tracks: Track[]): GenerationalMobility {
  const byId = new Map<number, Track>();
  for (const t of tracks) byId.set(t.id, t);
  const byParentClass = {} as Record<ClassLabel, { children: number; changed: number; changedShare: number }>;
  for (const c of CLASSES) byParentClass[c] = { children: 0, changed: 0, changedShare: 0 };
  let pairs = 0, changed = 0, upward = 0, downward = 0;
  for (const t of tracks) {
    if (t.parentId === undefined || t.years.length === 0) continue;
    const parent = byId.get(t.parentId);
    if (!parent) continue;
    const first = t.years.reduce((a, b) => (b.year < a.year ? b : a));
    const last = t.years.reduce((a, b) => (b.year > a.year ? b : a));
    const parentNow = at(parent, first.year);
    if (!parentNow) continue;
    pairs++;
    byParentClass[parentNow.cls].children++;
    if (parentNow.cls !== last.cls) {
      changed++;
      byParentClass[parentNow.cls].changed++;
      if (CLASSES.indexOf(last.cls) > CLASSES.indexOf(parentNow.cls)) upward++;
      else downward++;
    }
  }
  for (const c of CLASSES) {
    const b = byParentClass[c];
    b.changedShare = b.children > 0 ? b.changed / b.children : 0;
  }
  return { pairs, changed, changedShare: pairs > 0 ? changed / pairs : 0, upward, downward, byParentClass };
}

/** The reading in plain lines. */
export function describeMobility(t: ClassTransition, q?: QuintilePersistence, g?: GenerationalMobility): string[] {
  const lines: string[] = [];
  const pct = (x: number) => `${(100 * x).toFixed(1)}%`;
  lines.push(`${t.pairs} households seen at both ends: ${pct(t.changedShare)} changed class, ${t.upward} up, ${t.downward} down`);
  for (const c of CLASSES) {
    if (t.stayed[c].from === 0) continue;
    lines.push(`  ${c}: ${t.stayed[c].from} then, ${t.stayed[c].stayed} stayed (${pct(t.stayed[c].stayShare)})`);
  }
  if (q) lines.push(`  wealth fifths: ${pct(q.sameShare)} stayed in their fifth, ${pct(q.upShare)} up, ${pct(q.downShare)} down`);
  if (g) lines.push(`  children against parents: ${g.pairs} pairs, ${pct(g.changedShare)} in a different class`);
  return lines;
}
