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
  /** what the home kingdom has done to them, so they remember it the way the people remember their crown */
  grievances: number[];
}

export function newNeighbourMemory(): NeighbourMemory {
  return { boldness: NEIGHBOURS.map(() => 0.3), lastPaid: NEIGHBOURS.map(() => -999), grievances: NEIGHBOURS.map(() => 0) };
}

export interface NeighbourRead {
  year: number; price: number; people: number; standing: number; treasury: number; granary: number;
}

export interface NeighbourMove {
  neighbour: string; act: 'trade' | 'tribute' | 'raid' | 'nothing'; why: string; pressure: number;
}

export interface NeighbourYear {
  moves: NeighbourMove[]; warCost: number; tributeDemanded: number; boldnessAfter: number[];
}

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

/**
 * One year of neighbours. They read the kingdom and decide; they do not touch it. What the crown does about their
 * moves is the player's business, and the cost of a raid is returned as a war cost for the politics layer to read.
 */
export function neighbourYear(read: NeighbourRead, mem: NeighbourMemory): NeighbourYear {
  const moves: NeighbourMove[] = [];
  // how weak the crown looks: dear grain, a thin granary, and low standing all invite trouble
  const scarcity = clamp01((read.price - 0.5) / 0.5);
  const thin = clamp01(1 - read.granary / Math.max(1, read.people * 0.2));
  const weak = clamp01(1 - read.standing);
  const army = clamp01(read.people / 40000); // authored: forty thousand people is what a crown can field and still farm
  const defence = clamp01(0.5 * army + 0.5 * read.standing);
  let warCost = 0, tributeDemanded = 0;
  const boldnessAfter = mem.boldness.slice();
  NEIGHBOURS.forEach((n, i) => {
    const paidRecently = read.year - mem.lastPaid[i] < 15 ? 0.5 : 1; // authored: tribute buys about fifteen years
    // One strong cause is enough. The first version multiplied four small factors together and the product was
    // almost always near zero: in 300 years on both worlds no neighbour ever raided or demanded tribute, because
    // dear grain and a thin granary never happened at the same time as a weak crown. A weighted sum lets any one of
    // them carry the decision on its own, which is how a real neighbour behaves: one good reason is enough.
    const cause = clamp01(0.45 * weak + 0.30 * scarcity + 0.25 * thin);
    const pressure = clamp01(n.greed * cause * (1 - 0.4 * defence) * (0.5 + 0.5 * mem.boldness[i]) * paidRecently);
    let act: NeighbourMove['act'] = 'nothing';
    let why = 'nothing worth the walk';
    if (pressure > 0.45) { act = 'raid'; why = 'the kingdom looks weak and the grain is dear'; }
    else if (pressure > 0.30) { act = 'tribute'; why = 'it wants paying to stay away'; }
    else if (scarcity > 0.4) { act = 'trade'; why = 'grain is dear here, so it brings grain to sell'; }
    if (act === 'raid') {
      // an unpunished raid makes the next one likelier, and the raid costs the crown standing and men
      boldnessAfter[i] = clamp01(mem.boldness[i] + 0.15);
      warCost = Math.max(warCost, 0.5 * pressure);
    } else {
      boldnessAfter[i] = clamp01(mem.boldness[i] - 0.05);
    }
    if (act === 'tribute') tributeDemanded += 0.5 * pressure;
    moves.push({ neighbour: n.name, act, why, pressure });
  });
  return { moves, warCost, tributeDemanded, boldnessAfter };
}
