// EconomyAdvisorPolitics.ts - what the crown's standing and the neighbours say to the man on the throne. NEW FILE.
//
// The same advice sheet the rest of the model speaks in: a headline, the pressures that are actually binding with the
// number that shows each one, and the options with what each would cost. Nothing here decides anything. Every option
// is something the player may choose, and every number is one the model produced this year.
import { Economy } from './Economy';
import type { Advice, Pressure, Option } from './EconomyAdvisor';
import { remember, type PoliticsState, type PoliticsYear } from './EconomyPolitics';
import type { NeighbourYear } from './EconomyNeighbours';

interface Seam { k: { year: number; w: { n: number; treasury: number; p_food: number } } }
const seam = (eco: Economy): Seam => eco as unknown as Seam;

/** Authored: below this much gold a cost is not a choice, and the option is not offered. */
export const MIN_TREASURY_TO_OFFER = 50;

/** One advice sheet from the politics layer and the neighbours. */
export function politicsAdvice(eco: Economy, polit: PoliticsYear, state: PoliticsState, neigh: NeighbourYear | null): Advice {
  const s = seam(eco);
  const pressures: Pressure[] = [];
  const options: Option[] = [];
  const standing = polit.legitimacy;
  const riotsRemembered = Math.min(1, remember(state.record, polit.year, 'riot'));
  const raiders = neigh ? neigh.moves.filter((m) => m.act === 'raid') : [];
  const askers = neigh ? neigh.moves.filter((m) => m.act === 'tribute') : [];
  const traders = neigh ? neigh.moves.filter((m) => m.act === 'trade') : [];

  pressures.push({ what: "the crown's standing with its people", value: standing,
    reading: standing < 0.45 ? 'low enough that the people stop believing the crown will protect them'
      : standing < 0.62 ? 'below the line where the people act on what they think'
        : 'high enough that the people still bring their grievances to the crown' });
  pressures.push({ what: 'the share of adults going hungry', value: polit.hunger,
    reading: polit.hunger > 0.03 ? 'above the level where a hungry year turns into a riot' : 'below the level where hunger turns into action' });
  if (riotsRemembered > 0.05) {
    pressures.push({ what: 'what the people still remember of past unrest', value: riotsRemembered,
      reading: `the riots of the last thirty years still weigh ${(riotsRemembered * 100).toFixed(0)} per cent of what they did when they happened` });
  }
  if (raiders.length) pressures.push({ what: 'a neighbour on the march', value: raiders.length,
    reading: `${raiders.map((r) => r.neighbour).join(', ')} ${raiders.length > 1 ? 'are' : 'is'} raiding: ${raiders[0].why}` });
  if (askers.length) pressures.push({ what: 'tribute demanded', value: neigh ? neigh.tributeDemanded : 0,
    reading: `${askers.map((a) => a.neighbour).join(', ')} wants paying to stay away` });
  if (traders.length) pressures.push({ what: 'grain offered by neighbours', value: traders.length,
    reading: 'grain is dear here, so the neighbours are bringing theirs to sell' });

  if (askers.length && s.k.w.treasury >= MIN_TREASURY_TO_OFFER) {
    const gold = Math.max(0, s.k.w.treasury) * 0.05;
    options.push({ what: 'pay the tribute', why: 'it buys about fifteen years of quiet from that neighbour',
      cost: `${gold.toFixed(0)} out of a treasury of ${s.k.w.treasury.toFixed(0)}` });
    options.push({ what: 'refuse the tribute', why: 'a refusal is remembered: an unpunished raid makes the next one likelier',
      cost: 'the raid it invites, which takes a tenth of the treasury' });
  }
  if (polit.hunger > 0.03) {
    options.push({ what: "open the crown's grain at a low price", why: 'hunger above three per cent is what turns a hard year into a riot',
      cost: 'the treasury pays the difference between the low price and the market price' });
  }
  if (standing < 0.62) {
    options.push({ what: 'lower the tax for a year', why: 'the people judge the crown by what it leaves them, and this crown is below the line where they act',
      cost: 'a smaller treasury next year, and less to buy grain with in a bad harvest' });
  }
  if (riotsRemembered > 0.05) {
    options.push({ what: 'hold a public account of the bad years', why: 'the record outlives the harvest, so it has to be answered rather than waited out',
      cost: 'the crown admits a failure, which costs standing now and may buy it back later' });
  }
  if (polit.currents.townsmen > 0.02 && standing >= 0.62) {
    options.push({ what: 'hear the townsmen', why: 'they are numerous enough to speak and still believe the crown listens',
      cost: 'their demands, which the crown may have to meet' });
  }
  if (raiders.length) {
    options.push({ what: 'ride out against the raiders', why: 'an answered raid takes their boldness down instead of up',
      cost: 'men and grain, and the game counts the dead, not the model' });
  }

  if (polit.challenge) {
    pressures.push({ what: 'the powerful against the crown', value: polit.elitePower,
      reading: `the largest tenth of households hold ${(polit.elitePower * 100).toFixed(0)} per cent of the ground and their loyalty is ${polit.elite.toFixed(2)}, which is a conspiracy and not a mood` });
    const gold = Math.max(0, s.k.w.treasury) * 0.25;
    if (s.k.w.treasury >= MIN_TREASURY_TO_OFFER) options.push({ what: 'buy the powerful back', why: 'their loyalty fell because the crown taxed them; gold and a share of the ground are what they want',
      cost: `a quarter of the treasury, ${gold.toFixed(0)} of ${s.k.w.treasury.toFixed(0)}, and the crown is weaker for it` });
    options.push({ what: 'break them', why: 'a conspiracy answered by force ends, and the ground it held comes back to the crown',
      cost: 'men, and the game counts the dead; a failed answer leaves them stronger and angrier' });
    options.push({ what: 'set one against the others', why: 'powerful men who distrust each other do not act together',
      cost: 'favour shown to one house is a grievance to the rest, and favour is what lowered their loyalty to begin with' });
    options.push({ what: "lower the kingdom's tax rate", why: 'the tax is the cause, not the mood: the powerful turned because the crown takes too much of what they earn',
      cost: "less in the treasury every year that follows, and the king's own greed still multiplies whatever rate the crown sets" });
    options.push({ what: 'concede and rule through them', why: 'a crown that cannot beat its magnates can still reign over them',
      cost: 'the crown keeps its name and loses the power to tax them' });
  }
  const headline = polit.challenge ? 'The powerful have turned against the crown and are strong enough to act.'
    : raiders.length ? 'A neighbour is on the march and the crown must answer.'
    : polit.channel === 'riot' ? 'The people are rioting: they are hungry and the crown has lost their belief.'
      : polit.channel === 'quiet' ? 'The people are hungry and grumbling, and the crown is not believed enough to be asked.'
        : polit.channel === 'voice' ? 'The townsmen are speaking to the crown rather than acting against it.'
          : standing < 0.55 ? "The crown has lost its people's belief and nothing has broken out yet."
            : 'The kingdom is quiet: the people are fed and the crown is believed.';
  return { year: polit.year, people: s.k.w.n, headline, pressures, options, firms: {} };
}
