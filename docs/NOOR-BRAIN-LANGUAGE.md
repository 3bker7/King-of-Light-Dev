# Character speech: what was built, why, and what it cannot do

New file. Code: `src/ai/noor-brain/Speech.ts` (words), `Dialogue.ts` (meaning and consequences), `Deliberation.ts` (how talk settles things), `DeepState.ts` (the person record). Self-check: `tests/noor-brain-wave2-test.ts`.

Legend used everywhere: **cited** = a source supports the form or figure; **measured** = a run of the self-check produced it; **authored** = a design choice, not a measured result.

## 1. The request, and the constraint that decides everything

Each character should speak in their own way, from who they are; the king should be able to talk to any of them and get an answer that fits; characters should talk to each other and the talk should change something. It must run in a browser, with thousands of characters, with no server. A language model per character is not possible there and this work does not pretend otherwise.

## 2. The options, compared honestly

Costs below marked "estimate" are engineering estimates, not measurements made here. The only cited size figure is the first row.

| Option | What it gives | What it costs | What it gives up | Verdict |
|---|---|---|---|---|
| Small trained transformer | Fluent text. TinyStories (Eldan and Li 2023, https://arxiv.org/abs/2305.07759) shows models under 10 million parameters can write coherent simple English when trained on a narrow corpus. | A training corpus we do not have, a training run, tens of MB of weights shipped to every browser (estimate), a runtime, and one forward pass per token. One shared model gives one shared voice unless conditioned. | Control: it cannot be made to assert exactly "I promise 20% off the tax" or to carry a promise. Meaning would have to be bolted on. | Not chosen. No corpus, and meaning control is the hard part. |
| Large language model, per character or shared | Best fluency | A server. Per-character is impossible at thousands of characters. | Determinism, offline play, cost | Ruled out by the constraint. |
| n-gram or Markov chain (Jurafsky and Martin, https://web.stanford.edu/~jurafsky/slp3/3) | Cheap, tiny, local | Needs text to learn from, per character if voices are to differ | It copies surface text and has no idea what it means. It cannot be made to say a chosen thing. | Not chosen as the generator. Used only in spirit: a personal count of what each person has said (`said`) and heard (`heard`). |
| Fixed template per situation | Trivial | None | Every character sounds the same. This is exactly what was asked not to build. | Rejected. |
| Trait-conditioned generation (Mairesse and Walker 2008, https://aclanthology.org/P08-1020.pdf) | Personality mapped onto style dimensions: verbosity, directness, hedging, formality, emphasis. | They trained the mapping on rated text. We have no such text. | Their fitted numbers cannot be borrowed | Chosen for the dimensions. The mapping from a trait to a weight is authored. |
| Weighted grammar / two-stage generation (Reiter and Dale 2000) | Content is decided first, words second, so every line has a meaning the game can act on. Deterministic with a seed. | Someone writes the phrase options. | Variety is bounded by what is written. | Chosen as the realiser. |
| Embedding-lite retrieval (nearest line from a table) | Cheap | A table of lines per situation | Same limit as templates unless the table is huge | Not chosen; retrieval cannot compose. |

**Language.** The game is Arabic: `index.html` is `lang="ar" dir="rtl"`, every interface string is in `src/game/strings.ts`, names are in `src/game/names.ts`, and the existing conversation record stores `textAr`. English dialogue would have been a defect, so characters speak Arabic (unvowelled, like the game's own strings). The first version of this file was English. It was replaced. **The Arabic phrases were written by the model builder, not a native speaker. They need a native reader before they ship.** The code handles grammatical gender of the topic noun and of the speaker; it does not handle dialect, kin terms or case endings.

**What was picked, in one sentence:** a two-stage generator. Stage 1 (Dialogue.ts) decides what the character means from their state. Stage 2 (Speech.ts) picks words from a weighted grammar whose weights come from the speaker (traits, culture, relationship, and a fixed personal preference), with Brown and Levinson politeness deciding how direct or respectful to be.

## 3. How a line is made

1. **Meaning** (`respond`). From the character's trust in the listener, gratitude, grudge, repute of the king as he knows it, own interest in the topic, his opinion, and his ledger of promises. The reasons are written into `why`. A line is: act, topic, stance, amount, sincere, and optionally what he wants, offers, threatens or promises.
2. **Voice** (`voiceOf`). Politeness weight = (distance + power + imposition) / 3 (Brown and Levinson, **cited**; the three terms are theirs, the way each is computed here is **authored**). Weight picks a strategy: bald, positive, negative, off-record. Features (formal, direct, warm, verbose, hedge, pious, heat) come from traits and culture dims.
3. **Words** (`say`). For each slot (opener, address, hedge, stance word, core clause, tail) options carry feature tags. Weight = exp(gain x tag x feature) x personal preference x echo of heard phrases / variety penalty. Seeded draw. Personal preference is a fixed number per person and phrase (**authored**; real idiolects are not measured here). Echo of heard phrases is interactive alignment (Pickering and Garrod 2004, **cited**; the size 0.35 is **authored**).
4. **Consequences** (`applyMeaning`). See section 5.

## 4. The king talking

`kingSpeaks(king, character, "typed words", ctx)` parses the words into a meaning (`parseKing`), lets the character respond from his own state, speaks the reply in his voice, and applies the king's line to him. `parseKing` is a keyword reader. It knows acts (greet, ask, promise, offer, threaten, thank, praise, insult, petition, warn), topics (tax, wages, food, safety, justice, trade, land, kin, faith, pact), a direction (lower or raise), a negation, and an amount ("20%", "a little", "half", "much"). Anything else comes back "not understood".

Example runs (seed 7, real output of the current code; the Arabic below is what the characters say):

```
bold, fairness-minded, trusts king   (frank):          السلام عليكم، يا سيدي، في ظني، الضريبة لا تُحتمل، وهذه هي الحقيقة.
timid, authority-minded, trusts king (softened):       السلام عليكم، يا مولانا، في ظني، الضريبة نعمة، وهذه هي الحقيقة.
timid, honest, distrusts king        (pleasing_guilty): السلام عليكم، يا مولانا، في ظني، الضريبة نعمة، وهذه هي الحقيقة.
dishonest, distrusts king            (pleasing_smooth): السلام عليكم، يا مولانا، في ظني، الضريبة نعمة، وهذه هي الحقيقة.
one man, three listeners: king:     بصراحة، يا مولاي، على ما أرى، أما الخراج فهو لا يُحتمل، أقولها لك كصديق.
                          merchant: حسناً، يا سيدي، الخراج لا يُحتمل، أقولها لك كصديق.
                          beggar:   مع كل الاحترام، أرى أن الخراج عبء علينا، وهذه هي الحقيقة.
```

What the examples show, honestly. The first line is frank and says the tax is unbearable; the rest say it is a boon. The last three lines are word for word the same: the model's meaning object differs (candor, sincere, guilt), and the game can act on that, but the grammar does not make a guilty man sound guilty or a liar sound like a liar. A liar who sounds sincere is realistic, but the guilty one should show strain and does not yet. That is a known gap. In the last block, the same man is blunt and informal with the king he has judged badly, plain with the merchant he respects, and carefully formal with the beggar. That is the intended effect, and it is the opposite of what a flat politeness scale would give.

## 5. What a conversation changes (the model's state)

- **Opinion**: moved by `persuade` (Deliberation.ts, Elaboration Likelihood). Whether he weighs the argument or just the speaker depends on `thinkChance`.
- **Trust**: `updateTrust` already in the model. A kept promise raises it; a broken one cuts it at 2.25x (measured by the self-check: fall more than twice the rise).
- **Promises**: written into both ledgers with a due month; `tickPromises` asks the game "was it kept" when due. A broken promise leaves a grudge and lowers the king's repute in that person. A king with a record of broken promises is believed less next time (broken counts 2.25x in the credit ratio). Self-checked.
- **Grudge and gratitude**: accumulate, fade slowly (`GRUDGE_DECAY` 0.97, `GRATITUDE_DECAY` 0.95, authored).
- **Feud**: grudge at or above `FEUD_AT` 0.7 (authored). **Alliance**: agreement on a pact between two people who each trust the other above `ALLY_TRUST` 0.5 (authored).
- **Echo**: the listener starts to use phrases he has heard.

## 6. Cost (measured on this build machine, one run)

- Time per line: about 0.045 ms (5000 lines timed in the self-check).
- Code size: measured at the first version only (7 files, 78.6 KB, about 26 KB gzipped). Not re-measured after the Arabic and morals additions.
- Memory per person: a few small maps (trust, grudge, gratitude, opinions, interest, a list of promises, two phrase counters). The phrase counters are the only parts that grow, and they are bounded by the number of phrase options (85 at the time of writing, counted from the source).
- Not measured: thousands of characters in a real browser. The per-line time suggests it is not the limit, but that is an inference, not a test.

## 7. Limits, in plain words

1. It is not a language model. It cannot say anything nobody wrote an option for.
2. The vocabulary is small (85 written phrase options). Arabic only. No dialect: one neutral register with a few religious formulas.
3. It reads the king's words by keywords, Arabic and English. Sarcasm, long sentences, and unusual phrasing are missed or misread. It says "not understood" rather than guessing, but a keyword hit in the wrong sense is read wrongly.
4. Characters do not remember conversations in words. They remember their effects: opinion, trust, grudge, promises, echoed phrases.
5. Every weight that turns a trait into a style is authored. Nothing here has been fitted to real speech, and no real speech corpus for this game exists.
6. Two characters in the same situation differ in voice and often in words, but they will sometimes say near-identical things. The self-check shows two contrasting characters differ in over 95% of 60 draws; it does not say that any two random characters differ that often.
7. A grumbling character is more varied than a content one, because only grievance changes the act chosen.
8. The politeness model is for how a character addresses an equal or a king. It has no notion of kin terms, tribal address or religious formula beyond a few openers and tails.
9. The `Meaning` is what the game should act on. The text is only a rendering of it.

## 8. Where to wire it (nothing is wired; all are new files)

| Need | Where | Status |
|---|---|---|
| Show a character's reply to the king | a talk panel calling `kingSpeaks` | needs a new UI file; no existing file reads this |
| Settle promises | `tickPromises(minds, month, delivered, seed)` once a month; `delivered` must answer from the game (tax actually lowered, wage actually raised) | main-valid for tax and wage; needs a record of what the king promised |
| Petitions to the king (the missing sink, R3) | `buildPetition` then show the player `advisePetition`; for an NPC king `hearPetition` | `src/game/conversations.ts` exists on main as a data seed with no petition path; this is the sink |
| Character state | `newDeep` per citizen; fields are listed with readers in `FIELD_CONSUMERS` | stack-only until the adapter creates them from citizens |

## Closeness is its own axis (new file `Closeness.ts`)

Until now politeness distance was read off trust: `distance = 1 - (0.5 * trust + ally bonus)`. That made a trusted stranger talk like an old friend, and an old friend talk like a stranger the moment trust dipped. Closeness is now kept separately, as the owner asked: it is built from contact and shared history, not from belief about the other person's intentions.

- `closenessOf(m, who)`: 0 is a stranger, 1 is someone he has shared everything with. Stored per person on the character, `Mind.closeness`, so it survives a save.
- `meet(m, who, contact)`: one meeting. Talking raises it by 6% of the room left, a favour by 12%, kinship by 30%, a quarrel takes 5% of what there is. Rising by what is left means a hundred conversations make a friend and the hundred-and-first adds almost nothing.
- `passMonth(m, who)`: 2% a month, so two years apart undoes about 40% of it.
- `distanceOf(m, who)`: one minus closeness. `Speech.voiceOf` now uses this instead of trust.
- `registerFor(m, who, standing)`: formal to the king and to anyone above 0.75 standing or clearly above the speaker, everyday speech to a close listener of no higher rank, plain formal in between.

Research: Altman and Taylor 1973 on closeness growing in steps with what people exchange; Roberts and Dunbar 2011 (Proc. R. Soc. B) on closeness tracking contact and decaying without it; Brown and Levinson 1987 on distance as one of the three weights of a politeness decision. The step sizes and the 2% decay are AUTHORED (design choice, not a measured result).

Self-check (`tests/noor-brain-closeness-test.ts`), 11 of 11 pass: a hundred conversations make a friend (1.00) with each one adding less than the last (0.0600 then 0.0001); two years apart takes 1.00 to 0.61; a stranger stays at 0; two people with the same trust and different history end at 0.92 and 0.00; a trusted king is still addressed formally; a close friend of no higher rank gets everyday speech; a high-standing listener stays formal however close; a quarrel takes closeness from 0.98 to 0.93; a close listener lowers the politeness weight from 0.52 to 0.15; and distance is exactly one minus closeness.

Files changed that already existed: `Dialogue.ts` (one field, `closeness`, and its initialiser) and `Speech.ts` (distance now comes from closeness). Both are my own files from this work; no file that existed before this task was touched.

## What a character can bring up (new file `Recall.ts`, plus how an exchange ended)

`Memory.ts` already held the episodes and decided who still remembers them. What was missing was the step from "he remembers" to "he can say it": a line can now be built on a past exchange instead of only on the present moment.

- An exchange now records **how it ended**: agreed, refused, left open, or ugly (`Memory.Outcome`, optional on the episode).
- `recallAbout(book, me, listener, topic, month, seed)` returns the one past exchange he is most likely to raise: what was said, who said it, how many months ago, whether he was in it or only saw it, and how it ended. Null when he holds nothing about that subject.
- `canRaise(...)` answers yes or no, and `openSubjects(...)` lists everything open with that man, strongest first.
- He can raise what he was party to, what he saw, and what he was told, in that order of firmness (weights 1, 0.6, 0.35). He cannot raise a subject he has no episode about, so a character who was not there stays silent about it. A promise outranks small talk, and the recent outranks the old (a 24-month recency scale, authored).

Self-check (`tests/noor-brain-recall-test.ts`), 10 of 10 pass: he raises the promise he made to this man six months ago and it carries that it ended agreed and that he said it; he cannot raise a subject he never discussed with him, nor one discussed with someone else that he did not see; a witness can raise what he saw (held at 0.58 against a party's 0.94); being told lets him raise it; very old small talk fades while the promise is still held; and he can list what is open with a man, strongest first.

Not done yet: `Speech.ts` does not yet put a reference into a line. The facts a reference needs are available; the phrasing step is the next piece of work, and it belongs with the sentence-boundary learning that wave 5 showed we need.
