/**
 * Deep state: the richer per-person record, and the readers that make every
 * field earn its place.
 *
 * NEW FILE. The rule from the owner: every field must have a consumer. This
 * file does two things. It extends a Mind (Dialogue.ts) with the fields the
 * thinking, investing and inferring layers need, and it provides the adapter
 * that feeds each layer from those fields. FIELD_CONSUMERS lists, per field,
 * which function reads it. tests/noor-brain-wave2-test.ts opens the source
 * files and checks that each named reader really mentions its field, so a field
 * nobody reads fails the self-check.
 */
import { newMind, TOPICS, dim, type Mind, type Topic } from './Dialogue';
import { newBelief, thinkChance, observeOutcome, experienceMean, type Belief } from './Thinking';
import type { Member } from './Deliberation';
import type { Investor, InvestId } from './Investment';
import { shownShare } from './Inference';

export interface Deep extends Mind {
  /** belief that a bad outcome comes (bad harvests, bad rulings), a Beta count */
  belief: Belief;
  /** monthly outcomes lived through, 0 good .. 1 bad, oldest first */
  lived: number[];
  monthlyExpenses: number;
  /** liquid money beyond what the month needs */
  surplus: number;
  /** ids of the neighbours this person can see */
  neighbours: number[];
  /** what neighbours chose last season, share per option */
  neighbourChoices: Partial<Record<InvestId, number>>;
  /** last topic the person was surprised by, for thinkChance */
  lastSurprise: number;
}

export function newDeep(id: number, seed: number, over: Partial<Deep> = {}): Deep {
  const m = newMind(id, seed, over);
  return { ...m, belief: newBelief(0.3, m.age), lived: [], monthlyExpenses: 1, surplus: 0, neighbours: [], neighbourChoices: {}, lastSurprise: 0, ...over };
}

/**
 * One month lived (0 good .. 1 bad). Surprise is how far the month is from
 * what experience led the person to expect (recent weighs more); the belief
 * takes the evidence with the count form, so the tenth bad month moves it less.
 */
export function learnMonth(d: Deep, outcome: number): void {
  const expected = experienceMean(d.lived);
  d.lastSurprise = d.lived.length === 0 ? 0.5 : Math.min(1, Math.abs(outcome - expected));
  d.lived.push(outcome);
  d.belief = observeOutcome(d.belief, outcome > 0.5);
}

/** deliberation reader: puts a person into a room on a topic */
export function memberOf(d: Deep, topic: Topic): Member {
  return { id: d.id, opinion0: d.opinion0[topic], stubbornness: d.stubbornness, standing: d.standing };
}

/** thinking reader */
export function thinksNow(d: Deep, stakes: number): number {
  return thinkChance({ stakes, surprise: d.lastSurprise, slack: Math.min(1, d.surplus / Math.max(1e-9, d.monthlyExpenses * 3)), needForClosure: dim(d, 'uncertaintyAvoidance') });
}

/** investment reader */
export function investorOf(d: Deep): Investor {
  return {
    id: d.id, surplus: d.surplus, bufferMonths: d.surplus / Math.max(1e-9, d.monthlyExpenses), monthlyExpenses: d.monthlyExpenses,
    badBelief: d.belief.bad / (d.belief.bad + d.belief.good), trustRuler: Math.max(0, Math.min(1, ((d.trustIn[0] ?? 0) + 1) / 2)),
    thinks: thinksNow(d, Math.min(1, d.surplus / Math.max(1e-9, d.monthlyExpenses * 6))), neighbours: d.neighbourChoices,
  };
}

/** inference reader: what a neighbour can see of this person */
export function displayOf(d: Deep): { wealth: number; statusDrive: number; shown: number } {
  return { wealth: d.wealth, statusDrive: d.statusDrive, shown: d.wealth * shownShare(d.statusDrive) };
}

/** a person's own priors in the room: used by the household vote */
export function roomOf(ds: readonly Deep[], topic: Topic): Member[] { return ds.map((d) => memberOf(d, topic)); }

export const ALL_TOPICS = TOPICS;

/**
 * field -> readers. Each reader is [file, function name, text the file must contain].
 * The self-check reads the files and requires that text.
 */
export const FIELD_CONSUMERS: Record<string, [string, string, string][]> = {
  age: [['Thinking.ts', 'newBelief', 'ageYears'], ['DeepState.ts', 'newDeep', 'm.age']],
  traits: [['Dialogue.ts', 'statedStance', 'traits.honesty'], ['Speech.ts', 'voiceOf', 'm.traits.sociability']],
  culture: [['Dialogue.ts', 'dim', 'culture.dims'], ['Speech.ts', 'voiceOf', 'm.culture.voice']],
  standing: [['Deliberation.ts', 'settle', 'standing'], ['Dialogue.ts', 'applyMeaning', 'speaker.standing']],
  stubbornness: [['Deliberation.ts', 'settle', 'stubbornness'], ['Dialogue.ts', 'respond', 'm.stubbornness']],
  statusDrive: [['Inference.ts', 'shownShare', 'statusDrive'], ['DeepState.ts', 'displayOf', 'd.statusDrive']],
  wealth: [['DeepState.ts', 'displayOf', 'd.wealth']],
  trustIn: [['Dialogue.ts', 'trustOf', 'm.trustIn'], ['Speech.ts', 'voiceOf', 'trustOf']],
  grudge: [['Dialogue.ts', 'grievanceOf', 'm.grudge'], ['Speech.ts', 'voiceOf', 'm.grudge']],
  gratitude: [['Dialogue.ts', 'respond', 'm.gratitude']],
  opinion: [['Dialogue.ts', 'statedStance', 'm.opinion'], ['Dialogue.ts', 'applyMeaning', 'listener.opinion']],
  opinion0: [['DeepState.ts', 'memberOf', 'd.opinion0']],
  interest: [['Dialogue.ts', 'respond', 'm.interest'], ['Dialogue.ts', 'applyMeaning', 'listener.interest']],
  female: [['Speech.ts', 'say', 'm.female']],
  moral: [['Dialogue.ts', 'statedStance', 'm.moral'], ['Dialogue.ts', 'respectOf', 'm.moral'], ['Dialogue.ts', 'respond', 'm.moral']],
  boldness: [['Dialogue.ts', 'statedStance', 'm.boldness'], ['Speech.ts', 'voiceOf', 'm.boldness']],
  conduct: [['Dialogue.ts', 'ledgerFor', 'm.conduct'], ['Dialogue.ts', 'tickPromises', 'ledgerFor']],
  fresh: [['Dialogue.ts', 'respectOf', 'm.fresh'], ['Dialogue.ts', 'fadeFeelings', 'm.fresh']],
  closeness: [['Closeness.ts', 'closenessOf', 'm.closeness'], ['Closeness.ts', 'distanceOf', 'm.closeness'], ['Speech.ts', 'voiceOf', 'distanceOf(m, listenerId)']],
  voice: [['Dialogue.ts', 'futilityToward', 'm.voice'], ['Dialogue.ts', 'applyMeaning', 'listener.voice']],
  voiced: [['Dialogue.ts', 'applyMeaning', 'listener.voiced']],
  talked: [['Dialogue.ts', 'respond', 'm.talked'], ['Dialogue.ts', 'applyMeaning', 'speaker.talked']],
  promises: [['Dialogue.ts', 'respond', 'm.promises'], ['Dialogue.ts', 'tickPromises', 'm.promises']],
  bond: [['Dialogue.ts', 'applyMeaning', '.bond[']],
  heard: [['Speech.ts', 'pickOpt', 'm.heard']],
  said: [['Speech.ts', 'pickOpt', 'm.said']],
  belief: [['DeepState.ts', 'investorOf', 'd.belief']],
  lived: [['DeepState.ts', 'learnMonth', 'd.lived']],
  monthlyExpenses: [['DeepState.ts', 'investorOf', 'd.monthlyExpenses']],
  surplus: [['DeepState.ts', 'investorOf', 'd.surplus']],
  neighbours: [['Inference.ts', 'perceivedMeanWealth', 'neigh']],
  neighbourChoices: [['DeepState.ts', 'investorOf', 'd.neighbourChoices']],
  lastSurprise: [['DeepState.ts', 'thinksNow', 'd.lastSurprise']],
};
