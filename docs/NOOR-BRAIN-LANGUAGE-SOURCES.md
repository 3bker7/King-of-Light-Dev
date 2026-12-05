# Where the voice can come from: sources and licences

Written before any further phrases, as asked. Nothing from an outside corpus is in the repo. Checked 5 December 2026. This is research, not legal advice: the owner should have the final licence reading done by someone qualified before anything ships.

**The honest answer: redistributable, real Egyptian colloquial text is thin.** Roughly 1,600 usable sentences, on everyday subjects, none about kings, tax or grievance. The voice for a ruler-and-subjects game cannot be learned from open data. Most of it has to be written, and the person who can set it right is the owner or a native speaker he trusts.

## 1. The game's own text (his, free of licence trouble)

- `src/` holds about 67,800 Arabic letters in 91 files (interface strings `src/game/strings.ts`, chains, advisor, overlays). It is **Modern Standard Arabic** (labels such as "المستوى 1: البداية", "إجمالي الطعام"). That is the right anchor for official and formal speech, and it is not colloquial.
- The Arabic dialogue the game already shows comes through `src/game/conversations.ts` (`textAr`); I found no stored colloquial dialogue corpus in `src/`.
- `PLANS/` holds about 1.4 million Arabic letters and **is** Egyptian colloquial, in his voice (markers counted across all of it: مش 215, اللي 155, ده 98, لسه 85, دي 44, كده 34, إيه 30, دلوقتي 24, عايز 20, إزاي 16, بقى 16). Caution on provenance: these are planning documents, prompts and persona notes, some written with AI help. I cannot tell from the repo which sentences he typed himself. They are also prose about a project, not people talking. Their value is vocabulary and marker frequencies, not ready-made lines. Of 101 quoted fragments in them that carry colloquial markers, most are quotations of documents, not speech, so no length statistics are taken from them.

## 2. Outside corpora

| Source | What it is | Size | Dialect | Licence (as published) | Can it ship in a commercial game? |
|---|---|---|---|---|---|
| Tatoeba, Egyptian Arabic (`arz`) | volunteer-written example sentences | 1,607 sentences, 48 authors (counted from the export) | Egyptian | Text under CC BY 2.0 FR (https://en.wiki.tatoeba.org/articles/show/using-the-tatoeba-corpus): reuse, modification and distribution allowed if the author is credited | **Yes, with attribution to each author.** Needs a credits file listing the 48 authors. Kept as candidate. |
| MADAR (Cairo, Alexandria, Aswan; 12,000 sentences for five cities including Cairo) | travel-phrase translations | 2,000 sentences in 25 cities; 12,000 in five | Cairo, among others | "solely for your internal research and evaluation purposes" (https://camel.abudhabi.nyu.edu/madar-parallel-corpus/, licence text on the page) | **No.** Discarded: internal research only. |
| ArzEn-MultiGenre | Egyptian-English parallel text from novels, subtitles, songs | 25,557 sentence pairs (per a secondary source, Bayanat Labs) | Egyptian | CC BY 4.0 on the release, but the sentences come from novels, subtitles and songs, so the underlying rights are unsettled | **Discarded for shipping.** I could not confirm the rights to the underlying texts from a primary source. |
| ArzEn speech corpus | code-switched interviews | about 12 hours | Egyptian-English | CC BY-NC (LREC 2020 paper footer) | **No.** Non-commercial. |
| Mozilla Common Voice, Arabic | read-aloud sentences | 59,439 validated sentences, 136,832 clips | not marked Egyptian; a general Arabic set | CC0 (https://mozilladatacollective.com/datasets/cmu5wom3z00ceo107guxtg4xa) | Licence permits it, but I found no statement that the text is Egyptian colloquial, and it is sentences chosen for reading. **Not useful for this voice**; not used. |
| Egyptian Arabic Wikipedia (`arz`) | encyclopedia | large | Egyptian-written, but much of it translated from English by template (per a Bayanat Labs summary of Alshahrani et al.) | CC BY-SA 4.0 | Possible with attribution and share-alike, but it is encyclopedic and mostly machine-made, so it is not how people talk. **Not used.** |
| OpenSubtitles (OPUS) | film and series subtitles | large | includes Arabic of several kinds | the OPUS pages I read grant no licence to reuse the subtitle text; the subtitles are other people's work | **Discarded.** Treated as not granted. |
| CALLHOME Egyptian, BOLT SMS/Chat (LDC) | telephone speech; SMS and chat | 120 calls; about 1.03M words | Egyptian | LDC user agreement; non-members cannot use it for commercial products (per Bayanat Labs) | **No.** Paid and restricted. |
| MagicHub ASR-EgArbCSC | conversational speech | 5.5 hours | Egyptian | CC BY-NC-ND 4.0 | **No.** |
| Arabizi-Egypt (UBC-NLP) | machine-transliterated text | 572,000 rows | Egyptian | CC BY-NC 4.0 | **No.** |
| NADI (tweets) | dialect identification data | about 20,000 tweets | country-level | registration form; research use, and tweets carry platform terms | **Discarded.** Not redistributable as text. |
| Hugging Face "Egyptian dialogue" and scraped YouTube comment sets | various | 4,322 pairs from TV series subtitles; 150,000 or more comments | Egyptian | stated by the uploaders only; the content is copyright of subtitle makers and commenters | **Discarded.** The uploader's label does not grant rights in the underlying text. |

The comparison table in secondary sources (Bayanat Labs, https://www.bayanatlabs.com/insights/egyptian-arabic-data) agrees with what I read on the primary pages for MADAR, CALLHOME and the non-commercial sets. I checked MADAR, Tatoeba and Common Voice on their own pages. The rest rest on that secondary summary or on search snippets and should be confirmed before relying on them.

## 3. What this means

1. Only Tatoeba is both real, Egyptian and shippable, and at 1,607 short everyday sentences it can teach the **shape** of colloquial speech (the markers, the contractions, the typical short length) but not what a farmer says to a king about tax.
2. So the voice has to be mostly **authored**, and by someone who actually speaks Egyptian. The model should be built so that what is authored is small, data-only, and every line replaceable. His corrections replace lines; they are not averaged in.
3. I will not write more phrases from my own head. What I can build without writing his voice: a speech engine whose lines come from what the character wants, with the lexicon as data he can edit, seeded from Tatoeba (with credit) and from the markers in his own text.

## 4. Real length distribution (counted)

Tatoeba Egyptian sentences, in words: mean 4.05, median 4; 1 word 5.3%, 2 words 16.8%, 3 words 25.3%, 4 words 21.3%, 5 words 12.7%; 81.3% are five words or fewer; 12 words or more 0.9%. This is a written example-sentence corpus, so it under-represents grunts and over-represents tidy sentences. It is a floor for realism, not the truth about speech. Real conversation has more one-word turns than this (Stivers et al. found the dominant answer to yes-no questions is a short token; not re-verified here, so not relied on).

## 5. Memory: does it carry real events?

Yes for the record, no for the speech. Memory.ts stores each event as who did it, to whom, what kind, which topic, how big, who else was present, how much it mattered and in which month. Only the people who were there, or were told, hold it. But speech can only refer to it by month and act (`recalls`), not by what was said, the amount or who was there. That is a gap and it belongs in the redesign.

## 6. The owner's own typing (verified), added 5 December

His own messages to the assistant on WhatsApp are the one text I can say is his typing: 224 Arabic messages, about 26,000 letters. Only word counts are kept (`docs/NOOR-BRAIN-OWN-VOICE-COUNTS.json`); no message text is stored in the repo, because they are private conversation. The words he types most: مش 105, بس 48, زي 42, وكمان 41, كده 33, عشان 31, يعني 25, ده 24, حاجة 21, عادي 15, عاوز 14, برده 13, تاني 10, تمام 8, spelled as he spells them (no diacritics, عاوز, برده, ع for على).

Limits, plainly: this is a man typing instructions to an assistant, not a villager talking to a king, so it shows his spelling and his colloquial words, not what a farmer would say. Its length is also different from the Tatoeba sentences: mean 22 words, median 14, 8 one-word messages, 22% five words or fewer, 59% twelve or more. Two real samples, two very different shapes: short example sentences (mean 4) and typed instructions (mean 22). Speech length should therefore come from state, not be fitted to either; the checks must say which sample they are compared with.

The planning folder (`PLANS/`) is not mined for lines yet. Its provenance is mixed, and none of it enters the repo. When mined, only phrases that look like his typing (spelling without diacritics, his word forms above, no polished headings) will be proposed, each marked with its source file, for him to strike on the review sheet.

## Externally generated colloquial lines (guest session), kept as a separate source

On 5 December 2026, at the owner's explicit request, one guest session of a public chat assistant produced 147 Egyptian colloquial lines across seven scenarios (petition, market, family, neighbours, complaint, and others). The file carries its own provenance header, including that the page labels its output as machine-generated and that nothing in it is the owner's writing.

How it is used:
- It is **not** the owner's voice and is never presented as his. It is a labelled source for the everyday-speech table only.
- Nothing of the text enters this repository. The owner's rule is that only trained weights ship, never source text or corpora, so the cleaned lines live outside the repo and the repo records only counts and provenance.
- Import (`scripts/noor-brain/import-guest-speech.py`): 258 file lines read, **109 kept**. Dropped: 29 with no street marker (these are the minister lines that lean formal, dropped rather than rewritten, because rewriting a line would be authoring it), 8 duplicates, and **1 for forbidden matter** — a line about war, which the design laws exclude. The filter matches a word with or without the definite article after that miss.
- Mean length of the kept lines: 5.16 words.

**What importing it actually changed, measured (100 lines per state, same judge and gate):**

| | close friend, before | close friend, with the lines | calm, before | calm, with the lines |
|---|---|---|---|---|
| mean words | 2.4 | 2.4 | 6.9 | 7.0 |
| median | 2 | 2 | 7 | 7 |
| pair support | 0.67 | 0.68 | 0.25 | 0.25 |

**This corrects an earlier claim in `NOOR-BRAIN-THOUGHT.md`.** I wrote there that the close-friend median of two words came from a thin everyday-speech table (about 1,150 sentences). Adding 109 lines changed the median not at all, which disproves that. The close-friend length comes from the state's own length rule (a close listener, not urgent, no fear, no need), not from the size of the table. The table's thinness shows up in the shape and vocabulary of longer colloquial lines, not in how long a line is. The correction is recorded rather than quietly fixed.

## The larger guest-session corpus: what survives the filters, and what it does to the tables

The second file (`corpus/external/chatgpt-guest-egyptian-dialogue-2026-12-05.txt`, 50 scenarios, 6,325 lines, committed as outside source material with its provenance header) goes through the same importer.

| | lines |
|---|---|
| read | 6,325 |
| **kept** | **1,674** (26%) |
| dropped: no street marker (plain formal turns) | 1,000 |
| dropped: duplicate (each turn is given in nine near-identical phrasings) | 449 |
| dropped: leans formal (two or more formal markers) | 26 |
| dropped: forbidden matter | 1 |

Mean length of the kept lines: 11.78 words, against 5.16 for the first batch.

Effect on the everyday-speech register: 1,149 sentences to 2,732 (2.4x), skeleton contexts 586 to 1,082, phrase table 539 to 1,040. Measured before and after on the same judge, 60 lines per state, refusing a tax:

| state | mean words | meaning checks | pair support |
|---|---|---|---|
| calm | 7.7 → 8.0 | 47 → 48 of 60 | 0.23 → 0.21 |
| hurried | 1.4 → 1.4 | 56 → 56 | 0.56 → 0.57 |
| frightened to the king | 17.9 → 17.5 | 34 → 35 | 0.17 → 0.14 |
| close friend | 6.8 → 7.0 | 44 → 46 of 60 | 0.35 → 0.34 |

Honest reading: two and a half times the everyday speech moved nothing this test can see. The pair judge was built from the old text, so the vocabulary the new lines bring is unsupported by construction, and length comes from the state, not from the data. The visible change is in the wording of close-friend lines, which come out more idiomatic, not in any number here.

The shipped tables were **not** retrained with this corpus. The trial tables were built outside the repository and the comparison above is what they produced.

## The formal-register file: what it yields and what it does to formal speech

`corpus/external/chatgpt-formal-register-dialogue-2026-12-05.txt` (44 court and high-standing scenes, 2,376 labelled lines, ChatGPT guest-session output, not the author's writing, its own header saying so). It goes through the same importer with `--formal-only`, which is the mirror of the street filter: it keeps what carries no street marker and drops what is street.

| | lines |
|---|---|
| labelled lines | 2,376 |
| **kept** | **2,257** |
| dropped: street marker | 47 |
| dropped: too long for one turn | 73 |
| dropped: duplicate | 131 |

Mean length of the kept lines: 16.61 words, against 11.78 for the street file: formal speech is longer, as it should be.

Two candidate plain registers were built from it, one from the formal file alone (2,257 sentences, 959 learned skeleton contexts, 132 fill contexts) and one from the formal file plus the 1,000 formal turns of the street corpus (3,257 sentences, 1,003 and 136). Neither is in the shipped tables. Measured on the same seeds as everything else, 60 lines per state:

| judge | state | shipped (1,000 formal turns) | formal file alone | both together |
|---|---|---|---|---|
| everyday judge | calm, formal lines | 0.27 | 0.24 | 0.24 |
| everyday judge | frightened, formal lines | 0.25 | 0.19 | 0.18 |
| judge that has seen the formal file | calm, formal lines | 0.28 | **0.35** | 0.32 |
| judge that has seen the formal file | frightened, formal lines | 0.26 | **0.32** | 0.28 |
| — | frightened, mean words | 17.9 | 21.1 | 18.8 |
| — | meaning checks, four states | 55/58/58/52 | 58/58/58/52 | 56/58/**60**/52 |

Read plainly: against the everyday judge the formal material makes agreement worse (0.27 to 0.24), because a judge built from street speech and Tatoeba has never seen court vocabulary. Against a judge built from the same formal text it makes agreement better, 0.28 to 0.35 calm and 0.26 to 0.32 to the king. So the material holds together as language; what it does not do is agree with everyday speech, which is the wrong question to ask of it.

Length to the king: the formal file alone overshoots (21.1 words where the state asks for about eighteen); the two sets together hold it at 18.8, where it was, and give the best frightened meaning score of the three (60 of 60).

Nothing was shipped: the tables in the repository are the ones from wave 10, and the recommendation on which set to train is with the owner.

## The pair test must be read per register

This is now a rule, not a note. The pair test asks whether two neighbouring words have ever sat together in one text, and there is one text per register. Reading a formal line against the everyday judge produces a number that is not a verdict on the line.

Measured, 40 lines in the calm state, same model, same seeds:

| lines | everyday judge | formal judge |
|---|---|---|
| formal lines (30 of 40) | 0.07 | **0.25** |
| everyday lines (10 of 40) | **0.19** | 0.08 |

Same lines, opposite readings. The everyday judge finds a seventh of a formal line's pairs and a fifth of a street line's; the formal judge reverses it. Any report that gives one number for both registers is measuring the judge, not the speech.

`src/ai/noor-brain/Judge.ts` therefore reads every line against both judges, takes the verdict from the judge of the line's own register, and reports the other number beside it marked as information. `tests/noor-brain-judge-test.ts` holds 13 checks, including that a formal line is judged by the formal judge and that the other score is never read as a failure.

The formal judge (`data/egy-lm-formal.json`) is built from formal speech alone: 2,257 sentences, 8,798 word types, 2.19 MB. It is small on purpose. A small judge gives low absolute scores, so its numbers are for comparing formal lines with each other, never for comparing a formal line with an everyday one.

## The formal file grown from 44 scenes to 60: what the extra 16 scenes buy

The same file, replaced in place (60 scenes, 6 turns a scene, 3 phrasings, 3 lines each, 7,601 lines read). Imported through the same
importer with the same filters: 3,060 lines kept, against 2,257 from the 44-scene version. Dropped: 179 duplicates, 118 too long for one
turn, 62 that carry a street marker, 1 that carries forbidden matter. The formal judge rebuilt from it: 3,060 sentences, 2.73 MB,
against 2,257 sentences and 2.19 MB.

Both versions were run through the same harness, 200 draws per state, same seeds, same intents. Four combinations, so the change in the
tables can be told apart from the change in the judge:

| | calm | | frightened, to the king | | close friend | | hurried | |
|---|---|---|---|---|---|---|---|---|
| | formal | pairs | words | pairs | pairs | pairs |
| A: 44-scene tables, 44-scene judge | 71% | 0.196 | 20.1 | 0.209 | 0.059 | 0.904 |
| B: 44-scene tables, 60-scene judge | 71% | 0.199 | 20.1 | 0.212 | 0.059 | 0.904 |
| C: 60-scene tables, 60-scene judge | 73% | 0.219 | 20.9 | 0.225 | 0.062 | 0.905 |
| D: 60-scene tables, 44-scene judge | 73% | 0.212 | 20.9 | 0.215 | 0.062 | 0.905 |

"Pairs" is the share of neighbouring word pairs the judge of the line's own register has seen. Reading down the table: the bigger judge
on its own moves the number by 0.002 to 0.003 (A to B), and the bigger tables move it by 0.013 to 0.020 (B to C). So the gain is the
text, not the judge.

Formal agreement rose in both states that have formal lines: calm 0.196 to 0.219, to the king 0.209 to 0.225. The share of lines in the
formal register rose from 71 to 73 per cent in the calm state and stayed at 100 per cent to the king. Length to the king, on the same
200-draw check, went from 20.1 words to 20.9.

The cost, and it is real: the frightened meaning count fell from 188 of 200 to 181. Every one of those failures is the same check, the
line not carrying a word of the subject it is answering, and the cause is length: a 21-word line has more room to wander off the
subject than a 20-word one, and the topic rule only guarantees a subject word early in the line. 12 of 200 lines missed it before, 19
now.

Shipped, because the metric named first improved in both states and the loss is one check in one state. The next fix is not in the
tables: a long line has to keep answering its subject all the way through, not only at its start.

## The subject in a long line: four attempts, all refused

A line of six words or more has to carry two words of the subject it answers, and the gate rejects it otherwise. Measured on the
60-scene tables, 200 draws a state: 114 of 200 calm lines and 125 of 200 close-friend lines failed that check, nearly all of them
because the line carried exactly one subject word.

Four ways of forcing a second one were built and measured, each on the same 200 draws:

| attempt | calm | king | friend | hurried | total | subject-check failures, calm |
|---|---|---|---|---|---|---|
| none (shipped) | 187 | 181 | 172 | 194 | **734** | 114 |
| always place a subject word, and repeat it late in a long line | 186 | 185 | 169 | 194 | 734 | — |
| the same, only in lines that will pass twelve words | 184 | 185 | 169 | 194 | 732 | — |
| a repeat that is not left to chance, any free subject word | 152 | 178 | 147 | 194 | 671 | 28 |
| the same, but only where the function words on both sides already license it | 150 | 176 | 146 | 194 | 666 | 28 |
| the same, and never in the last two slots | 161 | 183 | 163 | 194 | 701 | — |

The subject check does what it is asked: failures fall from 114 to 28. But the line's ending breaks instead, because a subject word
forced into the middle or the end is a word real sentences do not end on, and the completeness check catches it. The total number of
lines that pass every check never beats the shipped version, so none of the four is in the tree.

What this says is that the subject cannot be bolted on after the line is assembled. It has to be part of the plan the line is built
from, which is the same rebuild the join test needs: choose the next word from what the text actually licenses, with the plan deciding
which licensed continuation is taken. That work is item one and the join work together, not two things.

## The trainer attempt: widening the chains, and why it does not buy the subject

The plan builder's worst fault is that 123 of 200 calm lines carry no word of their subject. The guess was that subject words are not
reachable in the chains the trainer learns, and that a wider chain would fix it. Both halves of that guess were tested.

Reachability, read from the shipped tables: of the 24 words the lexicon gives for tax, 6 can be reached as the next word after something
in the everyday register and 17 in the plain (formal speech) register; in the everyday register only 3 of the 24 are in the vocabulary
pool at all. Street speech barely knows the tax vocabulary, because the street corpus is general chatter.

The trainer: a second trainer beside the first, identical except that each word's chain keeps the top 64 continuations instead of 24.
Same text, same filters, 3.23 MB against 3.06 MB. Same suite, 200 draws a state:

| tables | builder | meaning | gate | pairs calm | pairs king | pairs friend | pairs hurried |
|---|---|---|---|---|---|---|---|
| shipped | shipped | **733 / 800** | 0 / 800 | 0.264 | 0.233 | 0.274 | 0.858 |
| shipped | plan | 493 / 800 | 5 / 800 | 0.737 | 0.777 | 0.723 | 0.689 |
| top 64 | shipped | 733 / 800 | 0 / 800 | 0.264 | 0.233 | 0.274 | 0.858 |
| top 64 | plan | 502 / 800 | 2 / 800 | 0.739 | 0.763 | 0.720 | 0.652 |

Widening the chains changes the shipped builder not at all (it does not read them) and the plan builder by nine lines out of eight
hundred. It is not the lever. A third probe says the same from the other side: giving the plan builder only the subject words the
everyday register can already reach moves its calm meaning count from 115 to 111 of 200.

So reachability is not what stops the line carrying its subject. What is left is the plan: it asks for a subject word at positions where
the word following the current word is almost never a subject word, and it cannot back up and take another road to one. That is a
builder problem, not a data problem, and it is the next thing to fix.

The live tables are unchanged. Nothing was swapped: 733 lines pass every meaning check against 502, whatever the pair counts say.

## Where the plan builder ended

Parked, not live, not imported by anything: `src/ai/noor-brain/parked/plan-builder.ts`, with its numbers in its own header and in
NOOR-BRAIN-PLAN.md. Its last measured state is 686 of 800 lines passing every meaning check against the shipped builder's 733, with the
pair test at 0.781 against 0.264 in the calm state. The lookahead and the second road recovered most of the meaning and kept the pair
gain, but not the total, and three states lost lines to pay for it.
