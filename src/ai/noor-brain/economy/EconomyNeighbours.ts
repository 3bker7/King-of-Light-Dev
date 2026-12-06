// EconomyNeighbours.ts - the kingdoms next door: what they want, when they come, and what they remember. NEW FILE.
//
// The home kingdom is not alone. Three neighbours watch it and act on what they see: how scarce grain is, how many
// people it can put in the field, and whether its crown still commands respect. They trade when grain is dear, they
// demand tribute when the crown looks weak, and they raid when they think they can get away with it.
// Nothing here decides anything for the player: a neighbour's move is read off the kingdom's own numbers, and the
// crown's answer (pay, refuse, fight) is the player's. This module only says what the neighbours do and why.
// Every number below is an authored design choice, not a finding about real kingdoms, and each is named here.

export interface Neighbour {
  name: string; distance: number; strength: number; // authored: how strong it is on its own ground
  greed: number; // authored: how much it wants what the home kingdom has
}

export const NEIGHBOURS: Neighbour[] = [
  { name: 'the river kingdom upstream', distance: 0.4, strength: 0.9, greed: 0.6 },
  { name: 'the hill people to the east', distance: 0.7, strength: 1.2, greed: 0.8 },
  { name: 'the desert raiders to the south', distance: 1.0, strength: 0.6, greed: 1.0 },
];

export interface NeighbourMemory {
  /** how bold each neighbour has become, one entry per neighbour: a raid that went unpunished makes the next one likelier */
  boldness: number[];
  /** the last year each neighbour was paid, so tribute buys quiet for a while and then stops buying it */
  lastPaid: number[];
  /** the last year each neighbour raided: a raid takes what it came for, so it is in no hurry to come back */
  lastRaided: number[];
  /** what the home kingdom has done to them, so they remember it the way the people remember their crown */
  grievances: number[];
}

export function newNeighbourMemory(): NeighbourMemory {
  return { boldness: NEIGHBOURS.map(() => 0.3), lastPaid: NEIGHBOURS.map(() => -999),
    lastRaided: NEIGHBOURS.map(() => -999), grievances: NEIGHBOURS.map(() => 0) };
}

/** Authored: below this many people a kingdom is a hamlet, and a hamlet is not worth an army's walk. */
export const NEIGHBOUR_MIN_PEOPLE = 500;

export interface NeighbourRead {
  year: number; price: number; people: number; standing: number; treasury: number; granary: number;
}

export interface NeighbourMove {
  neighbour: string; act: 'trade' | 'tribute' | 'raid' | 'nothing'; why: string; pressure: number;
}

export interface NeighbourYear {
  moves: NeighbourMove[]; warCost: number; tributeDemanded: number; boldnessAfter: number[]; lastRaidedAfter: number[];
  lastPaidAfter: number[];
}

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

/**
 * One year of neighbours. They read the kingdom and decide; they do not touch it. What the crown does about their
 * moves is the player's business, and the cost of a raid is returned as a war cost for the politics layer to read.
 */
export function neighbourYear(read: NeighbourRead, mem: NeighbourMemory): NeighbourYear {
  const moves: NeighbourMove[] = [];
  // a village of five is not worth the walk: nothing a neighbour would send men for exists yet
  if (read.people < NEIGHBOUR_MIN_PEOPLE) {
    return { moves: NEIGHBOURS.map((n) => ({ neighbour: n.name, act: 'nothing' as const, why: 'too small to be worth the walk', pressure: 0 })),
      warCost: 0, tributeDemanded: 0, boldnessAfter: mem.boldness.slice(), lastRaidedAfter: mem.lastRaided.slice(),
      lastPaidAfter: mem.lastPaid.slice() };
  }
  // what invites trouble: a crown that has lost its people, and a kingdom with something worth taking. A hungry
  // kingdom is not a prize - the second version of this had it backwards, counting a thin granary as a reason to
  // raid, so nobody ever raided a rich, hated crown and everybody ignored a starving one.
  const scarcity = clamp01((read.price - 0.5) / 0.5);
  const wealth = clamp01(read.granary / Math.max(1, read.people * 0.2));
  const weak = clamp01(1 - read.standing);
  const army = clamp01(read.people / 40000); // authored: forty thousand people is what a crown can field and still farm
  const defence = clamp01(0.5 * army + 0.5 * read.standing);
  let warCost = 0, tributeDemanded = 0;
  const boldnessAfter = mem.boldness.slice();
  const lastRaidedAfter = mem.lastRaided.slice();
  const lastPaidAfter = mem.lastPaid.slice();
  NEIGHBOURS.forEach((n, i) => {
    const paidRecently = read.year - mem.lastPaid[i] < 15 ? 0.5 : 1; // authored: tribute buys about fifteen years
    // a raid takes what it came for: the same neighbour is in no hurry to come back for eight years
    const sated = read.year - mem.lastRaided[i] < 8;
    // one demand is not repeated every year: a neighbour that has just asked waits five years before asking again
    const askedRecently = read.year - mem.lastPaid[i] < 5;
    // One strong cause is enough, and defence subtracts rather than multiplying everything down. The first version
    // multiplied four small factors and never reached its own threshold in 300 years; the second still multiplied,
    // and a crown with no standing at all was still never raided. A neighbour weighs what it wants against what it
    // would meet, and either side can carry the decision.
    const cause = 0.50 * weak + 0.50 * wealth;
    const pressure = clamp01(n.greed * cause - 0.40 * defence + 0.20 * mem.boldness[i] - 0.30 * (1 - paidRecently));
    let act: NeighbourMove['act'] = 'nothing';
    let why = 'nothing worth the walk';
    if (sated) { act = 'nothing'; why = 'it came recently and has what it took'; }
    else if (pressure > 0.45) { act = 'raid'; why = 'the crown looks weak and there is grain to take'; }
    else if (pressure > 0.30 && !askedRecently) { act = 'tribute'; why = 'it wants paying to stay away'; }
    else if (scarcity > 0.4) { act = 'trade'; why = 'grain is dear here, so it brings grain to sell'; }
    if (act === 'raid') {
      // an unpunished raid makes the next one likelier, and the raid costs the crown standing and men
      boldnessAfter[i] = clamp01(mem.boldness[i] + 0.15);
      lastRaidedAfter[i] = read.year;
      warCost = Math.max(warCost, 0.5 * pressure);
    } else {
      boldnessAfter[i] = clamp01(mem.boldness[i] - 0.05);
    }
    if (act === 'tribute') { tributeDemanded += 0.5 * pressure; lastPaidAfter[i] = read.year; }
    moves.push({ neighbour: n.name, act, why, pressure });
  });
  return { moves, warCost, tributeDemanded, boldnessAfter, lastRaidedAfter, lastPaidAfter };
}

// ---------------------------------------------------------------------------------------------------------------
// What a raid actually costs. The model does not kill anyone: the game owns death, and one death model is the rule.
// So a raid takes the year's grain and the crown's gold, and the men it costs are counted by the game when the player
// answers it. Tribute is gold out of the treasury, and it buys quiet for the years the neighbour remembers.
import { Economy } from './Economy';

interface Seam { k: { year: number; w: { n: number; treasury: number }; cur: Record<string, unknown> } }
const seam = (eco: Economy): Seam => eco as unknown as Seam;

/** Authored: a raid takes this share of the year's grain, and this share of what the treasury holds. */
export const RAID = { grain_share: 0.06, gold_share: 0.10, tribute_share: 0.05 };

export interface Toll { year: number; grainTaken: number; goldTaken: number; kind: 'raid' | 'tribute' }

/** Take what a raid or a tribute takes, out of the year's food account and out of the treasury. */
export function takeToll(eco: Economy, kind: 'raid' | 'tribute'): Toll {
  const s = seam(eco);
  const supply = Number(s.k.cur.food_supply ?? 0);
  const grainTaken = kind === 'raid' && supply > 0 ? supply * RAID.grain_share : 0;
  if (grainTaken > 0) s.k.cur.food_supply = supply - grainTaken;
  const share = kind === 'raid' ? RAID.gold_share : RAID.tribute_share;
  const goldTaken = Math.min(Math.max(0, s.k.w.treasury) * share, Math.max(0, s.k.w.treasury));
  s.k.w.treasury -= goldTaken;
  return { year: s.k.year, grainTaken, goldTaken, kind };
}

/**
 * A raid takes ground, not the year's grain. The year's food account is rebuilt from the harvest every year, so grain
 * taken after the year closes is simply overwritten - measured: a six per cent grain take changed not one number.
 * Ground is durable: what a raider takes is a share of each household's plot, and the kingdom is smaller for it in
 * every year that follows. Authored: a raid takes this share of every plot.
 */
export const RAID_LAND = { share: 0.02 };

export function takeLand(eco: Economy): number {
  const s = eco as unknown as { k: { w: { land: Float64Array; n: number } } };
  const land = s.k.w.land;
  let taken = 0;
  for (let i = 0; i < land.length; i++) {
    const before = land[i];
    if (!(before > 0)) continue;
    const cut = before * RAID_LAND.share;
    land[i] = before - cut;
    taken += cut;
  }
  return taken;
}

// ---------------------------------------------------------------------------------------------------------------
// Where the ground a raider takes actually goes. The first version simply removed it from the kingdom, which is the
// outside pass's complaint: aggression should transfer, not vanish. So a raid now takes from the small plots and puts
// what it takes into the largest ones - the great houses that can deal with a raider keep their ground and gain their
// neighbours'. Authored: this share of every small plot moves to the great houses.
export const RAID_TRANSFER = { share_of_small_plots: 0.05, great_plot: 20.0 };

export function takeLandToGreatHouses(eco: Economy): { taken: number; given: number } {
  const s = eco as unknown as { k: { w: { n: number; land: Float64Array } } };
  const land = s.k.w.land;
  const plots: number[] = [];
  for (let i = 0; i < s.k.w.n; i++) if (land[i] > 0) plots.push(land[i]);
  if (!plots.length) return { taken: 0, given: 0 };
  plots.sort((a, b) => a - b);
  const median = plots[Math.floor(plots.length / 2)];
  let taken = 0;
  const smallIdx: number[] = [], bigIdx: number[] = [];
  for (let i = 0; i < s.k.w.n; i++) {
    if (!(land[i] > 0)) continue;
    if (land[i] < median) { const cut = land[i] * RAID_TRANSFER.share_of_small_plots; land[i] -= cut; taken += cut; smallIdx.push(i); }
    else if (land[i] >= RAID_TRANSFER.great_plot) bigIdx.push(i);
  }
  let given = 0;
  if (bigIdx.length && taken > 0) {
    let bigTotal = 0;
    for (const i of bigIdx) bigTotal += land[i];
    for (const i of bigIdx) { const add = taken * (land[i] / bigTotal); land[i] += add; given += add; }
  }
  return { taken, given };
}
