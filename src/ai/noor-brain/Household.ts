/**
 * Household.ts - a household with a head, a roof and a shared purse. NEW FILE.
 *
 * Until now a wedding formed two records that both said "married". This layer makes the thing a wedding forms: one household, with a head,
 * a roof in one of the six villages, and a purse that the members' livelihoods feed and the mouths and the roof draw on. The child
 * decision (Life.mayHaveChild, owner's rule: a child is a decision weighed on what a man can carry) now sits on this household and reads
 * its purse, not a flag.
 *
 * The purse is a LEDGER OF CLAIMS. Nothing here moves gold: every credit and debit is a line, the purse is exactly the sum of its lines
 * (checked in the test), and anything that must leave the household (a bridewealth instalment) is emitted as a transfer the game's own
 * `transferGold` would carry out. Money conserved, moved only through transferGold.
 *
 * Research behind the shape: a household is the unit that pools income and decides how many mouths it can feed, so its purse and not the
 * individual's income governs the number of children (Becker, "A Treatise on the Family", 1981; Ajzen, "The theory of planned behavior",
 * 1991, for the step being taken when the man believes he can carry it). Keeping a reserve against a bad year is the ordinary behaviour of
 * households in an agrarian economy (Scott, "The Moral Economy of the Peasant", 1976: the safety-first rule).
 *
 * Design choices, not measured results: ROOF_SILVER, RESERVE_MONTHS, the 30% of a surplus set against the bridewealth, and that headship
 * passes to the widow.
 */
import type { Mind } from './Dialogue';
import { eraHash, eraRng } from './Era';
import { MOUTH_SILVER, fitOfTrade, livelihoodOf, type LifeRecord, type VillageId } from './Life';

export const ROOF_SILVER = 6; // a roof's keep a month (CHOICE)
export const RESERVE_MONTHS = 6; // a household will not take a child unless its purse holds this many months of its costs (CHOICE)

export interface Line { year: number; amount: number; why: string }
export interface Transfer { year: number; from: number; to: string; amount: number; why: string }

export interface Household {
  id: number;
  head: number;
  wife: number | null;
  children: number[];
  village: VillageId;
  formed: number;
  /** claims in silver: the sum of the ledger, never set directly */
  ledger: Line[];
  /** the bridewealth still owed to her house, a claim */
  owes: number;
  transfers: Transfer[];
}

export const purseOf = (h: Household): number => h.ledger.reduce((s, l) => s + l.amount, 0);
export const mouthsOf = (h: Household): number => 1 + (h.wife !== null ? 1 : 0) + h.children.length;
/** what the household costs a month: each mouth and the roof */
export const monthlyCost = (h: Household): number => MOUTH_SILVER * mouthsOf(h) + ROOF_SILVER;

export function formHousehold(id: number, husband: LifeRecord, wife: LifeRecord, village: VillageId, year: number, bridewealth: number): Household {
  return { id, head: husband.id, wife: wife.id, children: [], village, formed: year, ledger: [], owes: bridewealth, transfers: [] };
}

/**
 * One year of the household's books. The head's livelihood (a month's, times twelve) is credited, the mouths and the roof are debited, and
 * a share of any surplus is set against what is owed to her house and emitted as a transfer. Nothing is drawn.
 */
export function householdYear(h: Household, head: LifeRecord, year: number): { surplus: number } {
  const income = livelihoodOf(head) * 12;
  const cost = monthlyCost(h) * 12;
  h.ledger.push({ year, amount: income, why: 'the head\'s trade' });
  h.ledger.push({ year, amount: -cost, why: `${mouthsOf(h)} mouths and the roof` });
  const surplus = income - cost;
  if (h.owes > 0 && surplus > 0) {
    const pay = Math.min(h.owes, Math.round(surplus * 0.3));
    if (pay > 0) {
      h.owes -= pay;
      h.ledger.push({ year, amount: -pay, why: 'bridewealth instalment' });
      h.transfers.push({ year, from: h.head, to: 'her house', amount: pay, why: 'bridewealth instalment' });
    }
  }
  return { surplus };
}

export interface ChildCall { take: boolean; why: string; reserve: number; headroom: number }

/**
 * The child decision, on the household. Gates in order: there is a wife; the years; his strength; his trade is carried where the roof is;
 * what the trade brings covers another mouth with room to spare; and the purse holds a reserve (RESERVE_MONTHS of the costs with the new
 * mouth). Past the gates the chance rises with the room he has; the draw is his and not the world's.
 */
export function mayHaveChildIn(h: Household, head: LifeRecord, hm: Mind, year: number): ChildCall {
  const income = livelihoodOf(head);
  const costWith = MOUTH_SILVER * (mouthsOf(h) + 1) + ROOF_SILVER;
  const headroom = income / Math.max(1, costWith);
  const reserve = purseOf(h) / Math.max(1, costWith * RESERVE_MONTHS);
  const call = (take: boolean, why: string): ChildCall => ({ take, why, reserve, headroom });
  if (h.wife === null) return call(false, 'no wife in the house');
  if (hm.age < 17 || hm.age > 48) return call(false, 'past the years he would take the step');
  if (head.strength < 0.5) return call(false, 'his strength is going and he cannot promise the years');
  if (fitOfTrade(h.village, head.trade) < 0.6) return call(false, 'his trade is thin where the roof is');
  if (headroom < 1.3) return call(false, `his trade brings ${income} and another mouth would bring the house to ${costWith}`);
  if (reserve < 1) return call(false, `the purse holds ${Math.round(purseOf(h))} and ${RESERVE_MONTHS} months of the new costs is ${costWith * RESERVE_MONTHS}`);
  const take = eraRng(eraHash(head.id, year, 311))() < Math.min(0.85, (headroom - 1.3) * 0.9);
  return call(take, take ? 'the house could carry another mouth and he took the step' : 'the house could carry another, and this year he did not');
}
