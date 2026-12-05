# The politics simulation: one design, after merging our ideas with the outside analysis

This is the third step Ahmed asked for: our ideas, then the outside analysis's, then the merge. It says what we keep from
ours, what we take from theirs, what we reject and why, and it ends with the mechanism list that will be built and the
measurement that settles each one.

## What the merge changes, in one paragraph

Our five ideas were mechanisms: currents, opinion, channels, neighbours, and the arithmetic of trust. The outside analysis
was right that they add up to five mechanisms and not yet to a political system, because none of them remembers anything.
A grievance that is forgotten by next year cannot produce a thousand-year history; it produces a thousand separate years.
So the merge is not more mechanisms, it is **memory with a place to live**: legitimacy, elite loyalty, institutional
resistance, succession credibility, and a durable record of what was done to whom. Those five carry the consequences of a
reign past the reign, which is the whole difference between a history and a repeating year.

## What we keep from our own ideas, unchanged

1. **Currents form from material position.** Kept as written, because it needs no new number: land, class, hunger and
   schooling already exist and already differ between households.
2. **Opinion is measured, never dialled.** Kept, with one addition from the merge: opinion feeds legitimacy rather than
   acting on anything directly.
3. **Four channels with thresholds.** Kept, and now ordered by what each costs the crown: voice, riot, flight, quiet exit.
4. **Neighbours as characters with a memory.** Kept, with the memory made explicit rather than implied.
5. **Trust as arithmetic rather than sentiment.** Kept: decay to the middle, a betrayal costs more than gifts buy, frequency
   beats size.

## What we take from the outside analysis, and how it becomes a mechanism

1. **Legitimacy as its own quantity.** One number for the crown, moved by whether the year went well for the people
   (opinion), by whether the crown kept its own law (property rights, favouritism), and by the outcome of a war. Legitimacy
   is what makes a ruler's position a fact rather than a label: below a threshold, the succession weights shift toward a
   usurper, and the channels available to the people widen.
2. **Elite loyalty.** A small set of the powerful - the great houses, the big landholders, the court - whose loyalty is its
   own number, moved by how the crown treats property, by favouritism, and by whether their own fortunes rose. A crown with
   the people but not the elite falls differently from one with the elite but not the people; the model should be able to
   tell those apart.
3. **Institutional resistance.** Institutions the crown cannot simply overrule: the law, the tax custom, the guild, the
   school. Each makes a ruler's decision costlier the more it breaks precedent, which is how a reign constrains its
   successors without a script.
4. **Succession credibility.** Whether the heir is believed. A credible succession makes a bad year survivable; an
   incredible one makes a good year dangerous.
5. **A durable record of political events.** Not a chronicle for the reader, a table the model reads: what was done, to
   whom, in what year, and how it was answered. Every grievance and every kindness is a row, and the neighbours, the elite
   and the people each remember their own.

## What we reject, and why

- **A political system that acts on prices, wages or the harvest.** The outside analysis suggested no such thing, but it is
  the easy road and we are not taking it. Every effect goes through a seam that already exists, or it does not go.
- **A chronicle that describes history without constraining it.** If a record never changes a decision, it is decoration.
  Every row we keep must be read by at least one mechanism.
- **Numbers chosen to make a curve look like a real history.** Each authored number below is named, and the measurement that
  would settle it is written next to it.

## The mechanism list to build, with the number each one authors

| mechanism | authored number, named | what settles it |
|---|---|---|
| currents | how strongly schooling and hunger weight a household's leaning | do the currents' shares move when the economy moves, and return when it returns? |
| opinion | the weights of income-against-need, hunger, tax, favouritism, war losses | does opinion fall with hunger and a lost war, and recover within a reign? |
| legitimacy | the threshold below which succession turns dangerous | does a materially successful but illegitimate ruler actually lose the throne? |
| elite loyalty | how much favouritism buys, and how much a broken property right costs | does a crown with the people and not the elite fall differently from the reverse? |
| institutional resistance | the cost of breaking precedent, per institution | does a reformer's work outlive him, or die with him? |
| succession credibility | what makes an heir believed | does an incredible succession turn a good year into a crisis? |
| channels | the hunger and schooling thresholds for voice, riot, flight, quiet exit | which fires first as a kingdom worsens, and does the crown's answer change the next one? |
| neighbours | three to five characters with strength and temperament | does a war leave a scar that outlives the reign that started it? |
| trust | decay, betrayal cost, kindness frequency | does one betrayal outweigh ten gifts, and does a friend last centuries while another is lost forever? |
| the record | what counts as a grievance, and for how long | does a betrayal in year 200 still move a decision in year 600? |

## How it will be built, in Ahmed's order

1. The simulation first, as a standalone module that runs a thousand years on the kingdom the model already produces, so
   the politics can be measured before it is wired into anything.
2. The code after the simulation has shown what it does, not before.
3. The code run against the measurements above, with the failures kept in the document.
4. Only then wired into the model, so the king is advised by a politics that has been measured, and pushed.
