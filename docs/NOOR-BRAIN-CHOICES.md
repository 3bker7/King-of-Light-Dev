# The king's choice list, charisma, memory and openings

New files: `src/ai/noor-brain/Memory.ts`, `Charisma.ts`, `Choices.ts`, `Openings.ts`, `Util.ts`. Self-check: `tests/noor-brain-choices-test.ts` (32 checks). Free typing (`kingSpeaks` in `Speech.ts`) is untouched and stays as the fallback.

Legend: **cited**, **measured** (a run), **authored** (design choice, not a measured result).

## 1. Memory: who still holds what

Each line spoken and each deed is an episode: who, to whom, topic, direction, size, who else was there, how much it mattered. A person holds an episode if he was a party, a witness (held less sharply, 0.6), or was told (held more weakly, 0.4, aged from the day he was told). Only an episode the teller still holds can be told on. Forgetting follows a power curve, retention = (1 + age / S)^-0.5, with S rising with how much the episode mattered (Wixted and Ebbesen 1991, https://doi.org/10.1111/j.1467-9280.1991.tb00175.x supports the power shape; every number here is authored). Whether a given person still holds an episode is one fixed seeded draw against that curve, so it never comes back once gone and gives the same answer each time.

Measured: after five years, of 200 casual greetings 74 were still held and of 200 broken promises 132 were. A man who was not there and was not told holds nothing (checked). Not modelled: rehearsal (an episode talked about often being held longer). That is a real gap: a memory he keeps returning to would last longer than this model says.

## 2. Contradiction: found in the record, not flagged

A line contradicts when the same speaker earlier said or promised something on the same topic in the opposite direction, or refused what he promised, and someone who heard it still holds it. Severity is how far apart the two directions are. The earlier line is read from the Book, so changing what the king said earlier changes what counts as a contradiction (checked both ways: a king who earlier said "up" gets the "down" option flagged).

**What it needs, honestly.** A line is comparable only if it carries a direction on a topic. A line whose direction the parser could not read is never counted. A promise has an amount but no direction of its own, so the direction is taken from the stance of the same line. A real game needs each promise to say what it promised on a named quantity (raise or lower which tax, by how much). Without that, "I will look into the tax" can never be broken.

## 3. Charisma is a stock

- Starts at 0.5. Praise, thanks and greetings take no position, so they never change it (checked: twenty rounds of praise, charisma exactly 0.5).
- Repeating an earlier position in the same direction adds a little (+0.028 at audience 10), once per earlier word, so saying the same thing a hundred times earns nothing more.
- A contradiction takes away more: at charisma 0.5 it is 2.25 times the gain of the same size and publicity (the model's existing loss aversion; measured 2.32 in the run, severity not quite 1).
- Publicity is log(1 + people who heard it and still hold it) / log(31). Measured loss for breaking a promise made to 1, 5 and 25 people: 0.015, 0.034, 0.066.
- Sources: idiosyncrasy credit, Hollander 1958 (https://doi.org/10.1037/h0042501): standing is earned by conforming and spent by deviating. Authored: start 0.5, gain 0.04, public reference 30.
- It is the same structure for any speaker, player or NPC (`SocialCapital` keyed by speaker id, contradiction read from that speaker's own record).
- Charisma does not fade by itself. It falls only when contradicted. But as listeners forget the earlier word, a later contradiction costs nothing: the cost comes from the record as people still hold it.

## 4. Impression, per listener

Each listener has his own impression of the speaker, -1 to 1. A line lands on him from: whether it agrees with his opinion on the topic (weighted by his interest and by how much the topic touches his values), the manner of the act, his grievance (answered helps, brushed off hurts), his respect for the speaker (a refusal or threat lands 1.5 times as hard from someone he does not respect and 0.7 as hard from one he does), and a promise's worth to him (a tax cut is good news to a farmer and bad news to a collector). Charisma scales how far any line carries and never its direction. Trust moves by a third of the impression change, except for insults and threats, which the existing conversation code already treats.

Measured: one tax-cut promise: aggrieved farmer +1.00, collector -0.47, bystander with no stake 0.00. A refusal is harder on the man who does not respect the king than on the one who does. Impressions fade on their own terms: good ones like gratitude, bad ones like grudges (slower), so after two years a good impression has faded more than a bad one and neither is gone. All sizes authored.

## 5. The choice list

For the moment the listener is in, candidates are made from his state: side with him, promise what he wants, defend the opposite, refuse, ask what he wants, threaten (only for a king strong enough that it is real), and the repeat and the reversal of a position the king himself has taken on this topic that the listener still holds. The set shown is the one he would like best, the one he would like least, a promise, the repeat, the reversal, and a neutral question, with duplicates by act and direction dropped. That gives between 2 and 5. Some options pull against each other because they take opposite directions, and some contradict the king's own record because they reverse it. Example (real output, king earlier said publicly the tax was unbearable):

```
side with him:      ... لا أخالفك في الضريبة ...
threaten:           ... لا يسرني أن أرى ما سيحدث بسبب الضريبة ...   (against his word, cost 0.74)
promise:            ... سأحلّ أمر الضريبة، لك كلمتي ...
stand by his word:  ... أرى أن الضريبة لا تُحتمل ...
say the opposite:   ... أرى أن الضريبة جيدة ...                    (against his word, cost 0.69)
```

The cost is for the game and the explanation; whether the interface shows it to the player is a design decision for the game. The option text is produced by the speech layer, so it carries the same native-review caveat.

## 6. Openings, and what produces a hundred

Before speaking, the king sees what he and this character share, built only from what the character still holds:

count = ordinary + memories + promises + grievances + standing

- ordinary: 3 everyday subjects the person cares most about. A stranger gets exactly these (checked).
- memories: episodes he still holds in which the king was a party, with salience at least 0.4 (so a casual remark is not an opening) and retention times salience at least 0.12, grouped by (kind, topic, quarter-year), so two remarks on the same thing in one season are one memory.
- promises: a promise still open between them. Settled ones are memories of the deed that settled them.
- grievances: a topic where he is aggrieved above 0.45.
- standing: for someone of standing 0.6 or more, the matters of his office he cares about (interest 0.5 or more).

Checked: a man who was not there and was not told is offered nothing from an event; a memory with a minor salience thirty years later is not offered; every memory option points at episodes he still holds; no two options say the same thing; a man with the same office and none of the history gets only office and ordinary options.

**The arithmetic of a hundred.** The toy history is random (ten kinds of dealing, eleven topics, 40% witnessed). The pace of dealings is the variable (run, `tests/noor-brain-choices-test.ts`):

| dealings with the king | episodes | still held | list |
|---|---|---|---|
| 1 every 4 months, 2 years | 6 | 6 | 11 |
| 1 every 2 months, 5 years | 29 | 23 | 30 |
| 1 a month, 10 years | 128 | 86 | 79 |
| 2 a month, 10 years | 271 | 169 | 145 |
| 3 a month, 10 years | 399 | 235 | 188 |
| 6 a month, 10 years | 811 | 508 | 374 |

So about a hundred needs roughly 1.3 dealings a month with one man for ten years, and the list keeps growing past that. At the densest pace it is 374, which is probably too long for a menu. The game should present a long list grouped and ranked (the list is already sorted by how much each is worth), not as one flat column. That is a presentation matter the model does not decide. Caveat: these are random histories, not the game's. The real count depends on how often the real game records meaningful episodes.

## 7. Limits

- Every size above is authored. The real effect of a line on a person is not measured anywhere in this repo.
- Not wired: nothing here is called by the game. The game must call `recordLine` (every spoken line) and `recordDeed` (a kept or broken promise, a wrong, a help) to build the Book, and `fadeImpressions` once a month. `promiseKept` exists for a kept promise made in public.
- Rehearsal is not modelled (see 1).
- Hearsay moves memory (`tell`) but nothing yet decides who tells whom. That comes with group talk.
