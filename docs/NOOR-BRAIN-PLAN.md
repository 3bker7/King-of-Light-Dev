# The plan-based builder: built along the pairs, measured against the same suite, then PARKED

**Status: parked, not live, not imported by anything.** The file is `src/ai/noor-brain/parked/plan-builder.ts`. Its numbers are below and
in its own header, and it is kept for later use rather than thrown away.

New file, nothing wired in, nothing in the game's dialogue step touched. This is the rebuild the language work has been pointing at: the
line is planned first (what it is for, in what register, in what roles), then said left to right, and at every step the only words
available are the words the text puts directly after the word just said. The plan chooses among them; the builder never invents an order
the text has not used.

## The numbers, same suite as before

200 draws a state, same seeds, same intents, the same four states. "Meaning" is lines that pass every meaning check; "pairs" is the
share of neighbouring word pairs the judge of the line's own register has seen; "gate" is lines that pass the whole gate.

| | shipped builder | plan builder |
|---|---|---|
| meaning, all states | **733 / 800** | 493 / 800 |
| pairs, mean over states | 0.407 | **0.731** |
| pairs, calm | 0.264 | **0.737** |
| pairs, to the king | 0.233 | **0.777** |
| pairs, close friend | 0.274 | **0.723** |
| pairs, hurried | 0.858 | 0.689 |
| gate pass | 0 / 800 | 5 / 800 |
| words, calm | 8.8 | 5.5 |
| words, to the king | 21.1 | 19.9 |
| words, close friend | 7.2 | 4.9 |
| words, hurried | 1.5 | 3.0 |
| calm lines in the formal register | 73% | 86% |

So the join test moves a long way, from 0.407 to 0.731, and the number of lines that pass everything falls from 733 to 493. This is not
the win the design material promised; it is the trade it warned about, seen from the other side. It is recorded as it stands.

## Why the meaning falls, in its own reasons

Counted over the 200 calm lines: 123 fail because the line carries no word of its subject, 110 because some pair in it was not seen
(mostly at a sentence seam or in the tail), 31 end on a word that never ends a sentence, 26 carry only one subject word in a long line.

The first is the important one and it is structural: a subject word can only be said if the text's own chains contain it. The chains in
the tables are built from what follows each word, and the subject vocabulary for a topic is thin there, so the plan reaches for a
subject word, finds none licensed, and either says nothing about the subject or appends one at the end where nothing licenses it.

The second is the seam. A dead end in the walk is treated as the end of a sentence, and a new sentence starts from the text's own
sentence starters; the pair across that seam is not a pair in any text, so it is counted as unlicensed.

## What this says about the next step

The builder's shape is right and the evidence is in: a line built along the pairs reaches three quarters of its pairs seen, where the
slot builder reaches a quarter. What it cannot yet do is carry the subject, because the subject words are not in the chains.

The fix is on the data side, not the code side: the tables need the subject vocabulary wired into the chains, so a topic word is reachable
from the words around it. That is a change to what the trainer learns, not to how the builder walks. Until then the plan builder stays
unwired, and the shipped builder stays what the game would speak.


## The last wave: giving the plan a road to the subject

The plan was given two things: a lookahead (while a subject word is due, a word the text puts directly in front of a subject word is worth
four times an ordinary one), and a way to take the road again (up to twelve attempts; a line with no subject word, or one that stops
where nothing stops, is walked again with a different draw).

| | shipped builder | plan builder, first wave | plan builder, last wave |
|---|---|---|---|
| meaning, calm | 186 | 115 | 174 |
| meaning, to the king | 182 | 139 | 167 |
| meaning, close friend | 170 | 104 | 171 |
| meaning, hurried | 195 | 135 | 174 |
| meaning, total | **733 / 800** | 493 / 800 | 686 / 800 |
| whole gate | 0 / 800 | 5 / 800 | 6 / 800 |
| pairs, calm | 0.264 | 0.737 | **0.781** |
| pairs, to the king | 0.233 | 0.777 | 0.746 |
| pairs, close friend | 0.274 | 0.723 | 0.690 |
| pairs, hurried | 0.858 | 0.689 | 0.686 |

The lookahead and the second road recover most of the meaning (493 to 686 of 800) and keep the pair gain (0.264 to 0.781 in the calm
state). They do not clear the bar: the shipped builder still passes 47 more lines out of 800, and three of the four states lose meaning
against it — calm 12 lines, to the king 15, hurried 21 — so the gain is paid for by the states that lose, which is the trade that was not
to be accepted.

## Why it is parked and what it would need

The subject is the wall. A subject word can only be said where the text puts it, and in street speech the subject vocabulary is barely in
the tables: of the 24 words the lexicon gives for tax, 6 can be reached at all in the everyday register and 3 are in its vocabulary pool.
Two attempts to fix that on the data side failed (a wider chain, and a lexicon cut down to what street speech can reach), which is why the
plan builder is parked rather than pushed further: it needs speech about the game's own subjects, or a table of what precedes a subject
word as well as what follows it, and neither exists yet.
