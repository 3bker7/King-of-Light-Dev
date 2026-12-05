# The grammar checks: what was taken from the design material, what was refused, and why

The design material's linguistic section (D08) proposes a grammar layer between what a character means and the Arabic that comes out:
a feature record per line, a set of rules, and a set of rejection gates. Its own closing decision is that grammar must be a
constraint-bearing middle step, not a score over word pairs, and that a failed gate stays a failure.

This document records what was built, what was measured, and what was refused on evidence. New file: the grammar module. No existing
file was changed. Nothing is wired into the game's dialogue step yet.

## What was built

One module that reads a line and says which grammar rules it breaks, by rule id, with a reason a person can read. It never rewrites a
line and never passes one that broke a rule. It reads off the line: the explicit subject pronoun, the present-tense verb beside it, the
negation construction, the interrogative word, the independent clauses, and whether the last word needs something after it.

Six checks are live: person and number agreement between a pronoun and the verb next to it; negation licensing (one negation per
clause, a ما closed by its ش); a line that was meant to ask carrying a marker; a line that ends on a word needing a complement; and the
number of independent clauses in one line.

## Accepted, with the number that supports it

| rule | what it catches | measured |
|---|---|---|
| AGR-02..07 person | a verb whose prefix does not match the written subject | 25 of 33 corrupted real lines caught; 15 of 25,560 real lines wrongly flagged |
| AGR-06..07 number | a plural subject with a singular verb | caught in the fixtures; 1 of 25,560 real lines wrongly flagged |
| NEG-03 double negation | two negations inside one clause | 96 of 105 corrupted real lines caught |
| NEG-01..02 dropped ش | ما with a present verb and no ش | 6 of 10 corrupted real lines caught |
| BND-04 clause completion | a line ending on a word that needs a complement | 298 of 298 caught; 30 of 25,560 real lines flagged, and those are broken or genuinely unfinished |
| BND-01..03 clause limit | more than two independent clauses in one line | fires on 40 of 25,560 real lines, all long written sentences with three coordinated clauses |

False rejection on real Egyptian text: 128 of 25,560 lines (0.5 per cent), and 33 of 3,296 lines that carry a street marker (1.0 per
cent). A grammar check that fires on real speech is a broken check, so that number is the one that matters most.

## Refused on evidence

| proposal | why it was refused | measured |
|---|---|---|
| a question word with no question mark is a failure | spoken Egyptian asks by intonation, and the cleaned text carries no marks at all | would have rejected 604 real lines, 290 of them with a street marker |
| read the subject's verb within three words of the pronoun | two words away the verb belongs to another clause | 90 real lines wrongly rejected, e.g. "أنا شايف إنك بتشتغل" |
| count every و as the start of a clause | و joins noun phrases as often as clauses | 136 real lines wrongly rejected, e.g. "ذكر أخلاق أهل مصر و طبائعهم و أمزجتهم" |
| a ش-closed word with no ما before it is an unopened negation | Egyptian negates with the ش alone: مظنش, متعرفش, مفيش, معنديش | 646 real lines wrongly rejected |
| read negation across the whole line | a line can hold two clauses, each negated once: "مش عارف ليه ما وصلش" | 18 real lines wrongly rejected before the check was made per clause |

## Left out, with the reason

- Verb class and tense/aspect licensing (GRA-01, GRA-06), gender agreement on adjectives and participles (GRA-03), transitivity and
  preposition government (GRA-08, GRA-09). All of these need a verb and noun lexicon with per-class paradigms. The corpus does not
  carry one and authoring one by hand is a large amount of Arabic I cannot verify. The cost is measurable and is reported: a dropped ش
  after a past verb is invisible to these checks (0 of 124 caught), because without a verb list a past verb and a noun look the same.
- Register (GRA-12) is not duplicated here. It is owned by the pair test and the gate, which already read a line per register.
- Pragmatics (GRA-13) is not duplicated here. It is owned by the morals layer and the deference layer.
- The evaluation protocol's three human reviewers are not available. In their place: false rejection on 25,560 real lines, and
  detection on mechanically corrupted copies of those same lines, four corruption types. That measures a check against text that is
  known good, which the design material's own protocol could not do without reviewers.
- The seven JSON deliverables in its section 15 became one TypeScript module. The rules are code, and a data file would need a parser
  before it could be used. Nothing pretrained and no corpus text ships.

## What the checks say about today's lines

600 generated lines, four states, six intents: 73 (12.2 per cent) break a checkable grammar rule. The failures are 48 lines ending on
a word that needs a complement and 28 lines that were meant to ask and carry no marker. The lines that break a rule also join worse
than the ones that do not: 0.229 against 0.294 mean pair support. So the checks point at real damage.

But the grammar checks are not the wall. Every one of those 600 lines fails the existing gate's coherence check, at a mean pair support
of 0.29 against a bar of 0.90. Fixing 12 per cent of the lines does not touch that.

## The join test, and the two ways it was tried

The design material's claim that this section could move the join test without costing the shape was tested twice, on the same 600
lines.

| attempt | join before | join after | words before | words after | verdict |
|---|---|---|---|---|---|
| repair each unbacked pair from the thought model's own join table | 0.20 | 1.000 | 8.7 | 1.4 | refused: 84 per cent of the words are lost, lines collapse to the act word |
| repair each unbacked pair from the trained pair counts of the judge | 0.20 | 0.997 | 8.7 | 4.3 | refused: the join is perfect and the line is half as long |

Both are honest numbers and both are refusals. Building the line so every neighbouring pair is a pair real speakers used is possible;
doing it after the line is built throws away the line. The next attempt has to build along the pairs from the start, with the plan
(act, address, subject, verb, object) deciding which of the licensed continuations is taken, which needs the word classes this wave
left out.

## Wiring

The grammar check is a new file and nothing calls it yet. Two hooks, both in files this work already owns, so both are valid against
the live tree:

- main-valid: the thought layer's line builder, where a drawn line is already thrown away when it carries the wrong register. A line
  that breaks a grammar rule is thrown away the same way.
- stack-only: the gate, as a seventh check beside the six it runs. Not wired there yet, because it would report a failure the game
  cannot yet avoid, and the gate's thresholds are not to be moved to make room for it.
