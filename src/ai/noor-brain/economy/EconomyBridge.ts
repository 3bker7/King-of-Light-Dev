/**
 * EconomyBridge.ts - one man, one id, both sides. NEW FILE.
 *
 * THE RULE, from the owner: a man in the economy is a man in the model, same id. The economy must not hold a private
 * population list that quietly drifts from the game's roster. Two things follow, and this file is both of them:
 *
 *   1. IN. The game hands its people in with their own ids and their own holdings, one record per person, and the
 *      economy starts from exactly those people. `startingPeople` is that shape. It replaces the layer's household
 *      counts, which cannot carry an id: a count of "three adults" has no names in it. The economy's own starting
 *      path still exists and is what parity uses; this one is only for a kingdom that already exists.
 *   2. OUT. Every person the economy carries holds a man id, kept in the engine beside the person, so a death that
 *      compacts the population carries the ids with it and they cannot slide onto the wrong person. The people the
 *      economy creates itself - births and settlers - are born untied (id -1) and reported as `untied`, because only
 *      the game can name a man. The game adopts them and the id is written in. Nothing is invented here.
 *
 * WHY THE ID LIVES IN THE ENGINE AND NOT IN A MAP BESIDE IT. A map keyed by position breaks the first time somebody
 * dies: the layer compacts the population, so position 41 is a different man afterwards, and a map that is not
 * compacted in exactly the same order silently gives one man another man's money. The id array is compacted by the
 * same function that compacts the people, in the same pass, so it cannot drift. `Ties` reads it; it never guesses.
 *
 * DEATH. The owner's decision: one model, and the game owns it. Live mode never kills, so there are no two death
 * models to disagree and nothing here to count. The game reports a death and the economy takes it as a removal
 * (`Economy.kill`), settling that man's purse through the transfer. Parity mode keeps the layer's own killing, because
 * the comparison against the layer needs it. An earlier version of this file counted men the game had retired that the
 * economy still held; that counter is gone, because the disagreement it measured can no longer happen.
 *
 * Research: engine.py's _settle and World.compact (release 93b32bad), as ported in KingdomEconomy.ts and
 * EconomyWorld.ts. The household remapping and the untied convention are design choices, not measured results.
 */

import type { World } from './EconomyWorld';

/** One man as the game hands him in: his own id, his own age, and his own holdings. */
export interface StartingPerson {
  /** the game's citizen id. Unique, non-negative, and the same number the model uses for him. */
  manId: number;
  age: number;
  sex: 'male' | 'female';
  /** the game's household id: people who live and eat together */
  household: number;
  cash?: number;
  land?: number;
  capital?: number;
  urban?: boolean;
  ability?: number;
  skill?: number;
  health?: number;
  thrift?: number;
  risk?: number;
  industry?: number;
}

/** What the economy made of the people it was handed. */
export interface Settlement {
  people: number;
  households: number;
  land: number;
  /** household id the economy assigned to each game household id, in the order the people arrived */
  householdMap: Map<number, number>;
  /** people whose id the game had already used for somebody else: refused, never silently merged */
  refused: number[];
}

/** A man the economy made and nobody has named yet: the game's work list. */
export interface UntiedPerson {
  index: number;
  age: number;
  sex: 'male' | 'female';
  household: number;
  year: number;
}

/** The id book: read the engine's ids, report the untied and the doubled, and hand the work back to the game. */
export class Ties {
  private w: World;

  constructor(w: World) { this.w = w; }

  /** How many people the economy carries. */
  get people(): number { return this.w.n; }

  /** The man id at an economy position, or -1 when nobody has claimed him. */
  manOf(index: number): number { return index >= 0 && index < this.w.n ? this.w.man[index] : -1; }

  /** The economy position of a man, or -1 when the economy does not hold him. Scans; call it per man, not per loop. */
  indexOf(manId: number): number {
    for (let i = 0; i < this.w.n; i++) if (this.w.man[i] === manId) return i;
    return -1;
  }

  /** The people the economy made that no man owns yet. The game owes each of them an id. */
  untied(): UntiedPerson[] {
    const out: UntiedPerson[] = [];
    for (let i = 0; i < this.w.n; i++) {
      if (this.w.man[i] >= 0) continue;
      out.push({
        index: i,
        age: this.w.age[i],
        sex: this.w.sex[i] === 1 ? 'female' : 'male',
        household: this.w.hh[i],
        year: this.w.year,
      });
    }
    return out;
  }

  /** Man ids the economy holds more than once. Should always be empty; the test asserts it. */
  duplicates(): number[] {
    const seen = new Set<number>();
    const twice: number[] = [];
    for (let i = 0; i < this.w.n; i++) {
      const m = this.w.man[i];
      if (m < 0) continue;
      if (seen.has(m)) twice.push(m); else seen.add(m);
    }
    return twice;
  }

  /** One line for a report: how many men are tied, how many are waiting for an id, how many are doubled. */
  report(): { people: number; tied: number; untied: number; doubled: number } {
    let tied = 0;
    for (let i = 0; i < this.w.n; i++) if (this.w.man[i] >= 0) tied++;
    return {
      people: this.w.n,
      tied,
      untied: this.w.n - tied,
      doubled: this.duplicates().length,
    };
  }
}
