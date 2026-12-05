# Intent-driven speech (`Thought.ts`)

Files (new): `src/ai/noor-brain/Thought.ts`, `scripts/noor-brain/train-thought.py`, `src/ai/noor-brain/data/thought.json` (1.1 MB of learned tables, weights only), `tests/noor-brain-thought-test.ts`. Not wired into the game.

**Built as the owner asked (10:31).** The utterance is made from the intent (act, topic) and the state (urgency, fear, need, closeness, rank). There is no stored or retrieved line anywhere in the code or the tables. Register comes from closeness and rank (a close listener draws on the colloquial tables, a senior one on the formal). The order of the thought is sampled from a skeleton learned from the cleaned text. Length comes out of the state and the chance of stopping rises past it, so fragments happen. Fear and the need to be understood add a reason clause. The first slot carries the topic word. When almost no length is left the act word alone is the utterance, so a grunt still carries its meaning.

**Learned versus authored, plainly.** Learned from data: the order of a thought (skeleton), which content words follow and precede each function word, the topic word lists, the two registers, which words count as function words (the 150 most frequent per register, by frequency). Authored: about 40 words (act words such as لا, كلا, أيوه, نعم; address terms such as يا مولاي, يا عم; reason particles such as عشان, لأن), the length exponents, and the probabilities in the file. About a third of the colloquial register rests on only 1,107 sentences.

**Self-checks (7 of 7 pass):** urgency shortens speech (mean 1.3 words hurried against 7.1 calm), fear and need lengthen it (26.4 words frightened to the king), a different state changes the words and not only the length (word overlap 0.36 calm against frightened-to-king, 0.21 calm against close friend), the same seed with one thing changed gives a different line, same state and seed gives the same line, a grunt still carries what it refuses, and a line of three words or more carries a tax word when he means tax (192 of 200).

**The unchanged gate rejects all of it: 0 of 100 in every state, with and without a topic.** Failures: completeness (the act words and address terms are authored, so they are not words the training text ends sentences on) and coherence (an authored act or address word joined to a learned body makes a word pair the training text never contains, and the learned body often chains function words: "ذلك أن", "وإذا"). I did not loosen the gate. So the mechanism is built and behaves as the checks say, and what it says does not pass the standard I set. Samples below are all unshown (raw output, not gate-passed), eight per state, refusing a tax:

### calm, to a stranger (refusing a tax)
- كلا فإذا فهو وإذا التي تكون القوانين أو أرض
- لا يا سيدي للأسف، مش ملكي
- كلا ومن عليها هذه الضرائب 1 وهذا خراج ذلك أن
- كلا هذا مكس وإذا ذلك أن
- لا الأموال توم لأن التي تم 1
- كلا عليه وسلم جباية ولكن لأن
- كلا إلا وذلك وإذا وهذا لأن لأنه لا يقوم إلى أن الله
- لا يا سيدي الخراج وإذا لأن أرض عرض 1
### hurried (refusing a tax)
- كلا
- لا
- كلا ومن عشر 1
- كلا
- لا
- كلا
- كلا آبادانى زكاة
- لا
### frightened, to the king (refusing a tax)
- كلا يا سيدي قال جزية بل ولكن التي قد تكون فهو بين لأن وبعد إلى أهل النظر في جباية الملك لله آبادانى وكذلك الخر�
- لا يا أمير المؤمنين جباية ضرائب قالت توم والله الذي أمر به ذلك أن ولو بن فهو ، أو أ
- كلا يا سيدي قال: قد زكاة أنا وهذا جزية وإذا وذلك ولا على وكل قد رأيت ولكن من خراج السلطان كيف لأن على ما أصاب من
- كلا يا سيدي عشر بل الشيخ وذلك في عهد الدولة على زكاة ذلك أن جزية وفي الثالث وهي الضرائب واعلم عليها في العصر
- لا توم وإذا وليس وهذا التي أرض يوضع مكس على مدى إلا ذلك أن وكل ما يأتي على ولا الضرائب زكاة وكانت قالت الله الأ
- كلا عليه وسلم الله الأموال ضرائب كيف إذ وذلك في مكس فهو الضرائب على عند السلطان فإن الدولة لأن قلت له الأمثال 
- كلا أنا على زكاة بل يوضع وذلك ولكن لا يجد عليه كل جزية على أرض عشور إذ وإذا وهذا قالت جباية ذلك أن السلطان ولا �
- لا يا مولاي جباية على ولكن فهو السلطان إلا والله لا يجوز وكذلك وكانت الدولة بل ذلك أن وإذا أرض له أيها أنا ضري�
### close friend (refusing a tax)
- لأ
- لا
- مش هينفع
- مش هينفع
- لا
- كلا عليه وسلم
- مش هينفع
- لأ يا عم أنا الخراج عشان

**What I read in them.** The hurried and close-friend lines are real: a refusal that is one or two words and carries its meaning. The longer lines are poor: strings of function words with a few tax words ("كلا هذا مكس وإذا ذلك أن"). The cause is the skeleton: the 150 most frequent words are mostly function words, so the learned order is mostly function words and few slots. The fix is learning the skeleton over larger phrase units (clauses) and filling slots with phrase-level content, which needs more data than this text holds for colloquial speech. Until then, in the game, short speech (grunts, one to three words, from state) is the part that works; long speech does not yet.

## Wave 2: the order of a thought learned over phrases, and what the gate is really measuring

### What changed (design choices, all measured below)

1. **Phrase-level order.** The skeleton is now learned over two-token emissions: from the previous two tokens, which *pair* of tokens comes next (`sk2`, kept only when seen at least twice, top 30 pairs per context). So a clause is a shape the text actually uses, not two independent single-word steps. Single-token sampling stays as the fallback and takes over once he has said as much as he meant to, so length still comes from his state.
2. **A clause has a head.** No more than two function words in a row: the third is forced to be a content slot. (Design choice, not a measured result. It was added because wave 1's long lines were chains of glue words.)
3. **No digits or non-Arabic tokens in the content pool or fill tables.** Wave 1 produced lines ending in "1" because numbers in the text were treated as content words.

Table sizes after retraining on the cleaned corpus (1,107 colloquial sentences, 22,780 formal): colloquial skeleton 584 contexts, phrase table 538, fill 74; formal skeleton 2,509, phrase table 2,433, fill 152.

### Pass rates through the unchanged gate (30 lines per state, refusing a tax, N=30)

| state | pass | mean words | failures |
|---|---|---|---|
| calm, to a stranger | 0/30 | 7.0 | coherence 30, completeness 27, relevance 12 |
| hurried | 0/30 | 1.4 | completeness 27, relevance 25, coherence 9, state_fit 1, novelty 2 |
| frightened, to the king | 0/30 | 14.4 | coherence 30, completeness 25, relevance 4, state_fit 4 |
| close friend | 0/30 | 2.8 | relevance 24, completeness 23, coherence 19, novelty 5, register 5 |

The seven self-checks still pass: urgency shortens (1.4 against 7.0), fear and need lengthen (14.4), word overlap calm vs frightened 0.39 and calm vs close friend 0.24, one thing changed gives a different line, deterministic, a grunt keeps its meaning ("لا" for the tax refusal), and 192 of 200 lines of three words or more carry a tax word.

### Is the gate penalising correct function words because our data is small?

Measured, not argued. The same 30 lines per state were scored by two judges: the shipped small judge (built from the small corpus) and a judge built from the full cleaned corpus (24,207 sentences, 6.5x more text). Pair support is the fraction of neighbouring pairs the judge has seen.

| state | mean pair support, small judge | mean pair support, big judge | missing pairs | of those, involving a function word | of those, found in the bigger data | lines the bigger data would pass |
|---|---|---|---|---|---|---|
| calm | 0.26 | 0.31 | 136 | 96 | 16 (17%) | 0/30 |
| hurried | 0.50 | 0.47 | 16 | 16 | 5 (31%) | 0/30 |
| frightened, to the king | 0.12 | 0.30 | 423 | 297 | 97 (33%) | 0/30 |
| close friend | 0.71 | 0.45 | 31 | 30 | 0 (0%) | 0/30 |

Reading, honestly:
- **Data size matters, but it is not the reason the lines fail.** Six times more text lifts mean pair support for the frightened state from 0.12 to 0.30, and a third of its missing function-word pairs turn out to be real. But no line in any state reaches the gate's bar even under the bigger judge. The gate is measuring a real defect in the generator, not a vocabulary gap.
- **The close-friend register goes the other way** (0.71 down to 0.45): the bigger judge is dominated by formal chronicle prose, so everyday speech looks less supported to it. A pair test built from one corpus is therefore not register-neutral. That is a property of the test worth fixing, and it is not fixed by loosening a threshold.
- **Most missing pairs are ours, not the data's.** In the calm state 96 of 136 missing pairs involve a function word and only 17% of those exist in the bigger data at all. The generator is stitching pieces that were never adjacent.

### A better test, proposed and not applied

The pair test asks "have these two words ever sat together", which is a proxy for grammar and no measure of meaning. A meaning-aware test would ask four things, all measurable with what is already in the tables:
1. **Frame membership**: the function-word frame of the line is one learned from the text (the phrase table it was sampled from), rather than a recombined one. This is checkable exactly, and it is stricter about structure than pair counts while being immune to corpus size.
2. **Act expressed**: the line contains a word from the act's set or a learned paraphrase of it, so a refusal reads as a refusal.
3. **Topic answered, not listed**: at least one topic word, and no more than one topic word per four words, which is what the frightened state currently breaks (see the samples: it recites a list of tax terms).
4. **No junk proper nouns**: names and place names that the topic does not call for are excluded, which removes "توم" and "آبادانى" from the output.

I have not changed the gate. Any of these would be added *alongside* the current checks, and each would be reported with its own measured effect.

### Samples (10 per state, refusing a tax; raw output, none passes the gate)

Calm, to a stranger:
- لأ يا سيدي ولا الحاجة دي صورة محشش يعني من طريقها
- كلا الباب عشور في زمن لأن كتابه
- لا على أن يكون الخراج لأن
- كلا عشر من الدولة كتابه
- كلا يا سيدي وقد عشر ذلك أن ضرائب
- لا يا سيدي الفصل الثامن عشر
- لا عشور كتابه أو طلب فمن عليه
- لا مكس ايه ياعم الخراج ده المليون سالم
- لا عشور على ولي كيف وليس كتابه
- لا جباية جزية وإنما وكذلك في وضع هذا

Hurried:
- لأ يا سيدي ليه مفيش
- كلا الباب الله كتابه
- لا / كلا (eight of ten are a single word)

Frightened, to the king:
- لأ يا مولاي زكاة الدولة اللي عشور على مكس واديه اللي الخراج؟ ولا ياما جزية ضرائب الأموال عشان عشان الضرائب
- كلا الباب عشور في الدولة أنا ولكن الله لكن الضرائب
- لا الخراج أن ولا على المسلمين وذلك توم إذ كيف جزية لأن من خلال الأموال وإذا وليس السلطان قال: كتابه
- كلا عشر من الدولة التي يفترقان فيها إلى العربية زكاة
- كلا يا أمير المؤمنين وقد آبادانى يجوز جباية أن يعرف ضريبة وإذا لأنه عرض وذلك في البيع ولكن لأن عشور أنا في البحر قال: ولو ولا
- لا يا أمير المؤمنين الفصل عشور وأما وقت توم التي ليس فهو ذلك أن كتابه
- لا ضرائب جزية أو الدولة وليس هو أمر زكاة الخراج ولو توم عرض ولا
- لا يا سيدي الدولة إلا وليس وإذا زكاة في آخر
- لا خراج على ولي الخراج أرض وإذا عرض قالت وذلك في على قال: أنا ضرائب الضرائب زكاة ذلك أن فهو
- لا فهو ضرائب ولا عليها كتابه أنا في حالة توم فمن أو كنت الأموال ضريبة عرض الخراج لأن وإذا يوضع زكاة أرض وليس

Close friend:
- لأ يا عم ليه ده الضرائب ولا
- مش هينفع
- لأ
- لا الله يعني انت جيت يعني
- لا الأموال ايه عشان
- لا الشيخ حسنى السلطان إحنا
- لا / لأ / كلا (four of ten a single word)

### What is still wrong, named plainly

1. **Long lines are lists, not sentences.** The frightened state fires topic words whenever the need to be understood is high, and it produces a recital of tax terms. The rule is too eager; the fix is a cap on topic words per length, not a longer table.
2. **The formal register is chronicle prose.** It supplies "قال:", "الفصل الثامن عشر", and proper nouns. Speech to a king in this corpus reads like a history book. More spoken formal text is needed, or the formal register has to be learned from dialogue only.
3. **One to three words is where the model is believable.** Everything long fails, and the failure is in generation, not in the checks.

## Wave 3: answering the subject instead of reciting it

The frightened state named between four and eight tax words in a single line (count them in the wave 2 samples above), which reads as a list of terms rather than a man talking. The rule now allows one topic word in the first slot and then at most one per four words said; the need to be understood raises the chance of the next one, not the density.

Measured on 30 lines per state, refusing a tax, same judge and gate:

| state | topic words per line | mean words | pass |
|---|---|---|---|
| calm, to a stranger | 1.20 | 7.1 | 0/30 |
| hurried | 0.13 | 1.6 | 0/30 |
| frightened, to the king | 2.87 | 14.9 | 0/30 |
| close friend | 0.23 | 2.8 | 0/30 |

The frightened state's density falls from four to eight words down to under three. The pass rate does not move, and it should not be expected to: the cap fixes a habit, not the structure. Two side effects, named rather than hidden: short lines now fail relevance more often (a one-word grunt cannot carry a topic word, which is correct behaviour and a wrong test for a grunt), and the colloquial register leaks into the formal one in the frightened state, which is the phrase table mixing registers on the same words.

## Wave 4: the four meaning checks, and names out of the vocabulary

Gate.ts is untouched: same checks, same thresholds. The additions live in a new file and are reported separately, so a line that fails the pair test and a line that fails to mean anything are never confused again.

Added checks, each with its threshold stated:
1. **frame** - every run of three function words in the line must be a run the training text uses (learned skeleton). Threshold 0.8 of runs.
2. **act** - the line must contain a word that says the act it means (a refusal contains a refusal word).
3. **topic answered, not listed** - no topic word in a line of three words or fewer, at least one above that, and at most one per four words.
4. **names** - no person or place name from the source text used as vocabulary. The name list is learned: a token that lives in name position next to "bin/ibn" at least twice and for at least half of all its uses. That yields 176 names from the cleaned text.
5. **register-weighted pair support** (reported, not a bar) - for a close listener, a pair the judge misses but the everyday-speech tables have is counted as covered. This answers the wave 2 finding that a judge built from formal prose scores everyday speech 0.71 against 0.45, without touching Gate.ts's 0.9.

Measured, 30 lines per state, refusing a tax:

| state | meaning checks | Gate.ts | both | mean words | meaning failures |
|---|---|---|---|---|---|
| calm, to a stranger | 23/30 | 0/30 | 0/30 | 7.2 | frame 5, topic 2 |
| hurried | 28/30 | 0/30 | 0/30 | 1.6 | topic 2 |
| frightened, to the king | 19/30 | 0/30 | 0/30 | 14.9 | frame 8, topic 6 |
| close friend | 26/30 | 0/30 | 0/30 | 2.8 | frame 1, topic 3 |

So the lines now mostly mean what they are supposed to mean, and still fail the pair test, which is the honest split: the remaining defect is in how words are chained, not in whether the line says anything.

Known limits of these additions:
- The act check is easy to satisfy because the act word is said first by construction; it catches a missing act, not a weak one.
- The name rule only catches names in "bin/ibn" position. Names that never appear there ("آبادانى", "توم") still leak into lines, so the check under-reports.
- The frame check reads the learned skeleton of either register, so it cannot tell a colloquial frame used in a formal line. The register check in Gate.ts is the only guard against that.

## Wave 5: composing the utterance from clauses with roles, tried and reverted

Design tried: build one to three clauses instead of one long row, each clause sampled from sentence-initial contexts (so its opening pairs are ones real sentences have) and each given a role (what he does, what about, and a reason when he is afraid or needs to be understood), with the reason particle opening the later clauses.

Measured, 30 lines per state, refusing a tax, against wave 4 on the same seeds:

| state | meaning checks (wave 4 -> wave 5) | mean words | pair support | frame failures |
|---|---|---|---|---|
| calm, to a stranger | 23/30 -> 22/30 | 7.2 -> 6.7 | 0.23 -> 0.25 | 5 -> 5 |
| hurried | 28/30 -> 28/30 | 1.6 -> 1.6 | 0.64 -> 0.64 | 0 -> 0 |
| frightened, to the king | 19/30 -> 8/30 | 14.9 -> 23.9 | 0.10 -> 0.09 | 8 -> 22 |
| close friend | 26/30 -> 25/30 | 2.8 -> 2.3 | 0.63 -> 0.63 | 1 -> 2 |

It is worse where it matters. Two causes, both structural:
1. Joining clauses puts function words from different clauses next to each other, so the seams break the frame check and the pair test. A clause boundary has to be a real boundary (a sentence end or a learned opener that follows one), not a concatenation.
2. Each clause wanted its own minimum length, so the total ran past what the state asked for; a cap on the total (added and measured) brought it from 27.8 to 23.9 words but did not fix the seams.

Reverted to the wave 4 code; the wave 4 numbers above were re-measured after the revert and are unchanged. Kept here so the next attempt starts from the cause rather than repeating it.

## Length against the owner's own typing: the mismatch, measured and left alone

`tests/noor-brain-length-check.ts`, 200 lines per state, refusing a tax, against the owner's own word counts (224 messages, counts only, no text):

| | mean | median | five words or fewer | twelve or more |
|---|---|---|---|---|
| the owner's typing | 22.0 | 14 | 21.9% | 58.9% |
| calm, to a stranger | 6.9 | 7 | 24.0% | 1.0% |
| hurried | 1.8 | 1 | 98.5% | 0.0% |
| frightened, to the king | 13.6 | 12 | 8.5% | 50.5% |
| close friend | 2.4 | 2 | 86.5% | 0.0% |

What this says, plainly:
- The frightened state matches his typing closely (50.5% of lines at twelve words or more against his 58.9%). That is the state the model is best at in length, and the worst at content.
- The calm and close-friend states are far shorter than he writes. His median message is 14 words; a calm character's median line is 7 and a close friend's is 2.
- The five-words-or-fewer share matches him well for the calm state (24.0% against 21.9%), which is why the calm state does not feel wrong even though its mean is a third of his.

I have not tuned the lengths to his numbers, and I would argue against doing so. His messages are written messages to an assistant: whole thoughts, often several clauses, typed with time to think. A spoken turn in a conversation is shorter than a written message, and a character who speaks in fourteen-word sentences every time would read as if he were writing a letter. His numbers are a ceiling on register and vocabulary, not a target for how long a line should be. If the owner wants his own lengths in the game, the honest way is to use his counts for the register that actually matches his messages (a man writing, or a long speech), and keep spoken turns shorter.

The open question this leaves: the close-friend state at a median of two words is short even for speech. That is a generation limit, not a length rule: the everyday-speech tables are thin (about 1,150 sentences), so a colloquial line runs out of shape quickly. More of his own speech, when it arrives, is the fix.

## Wave 6: a close friend gets more than two words, and no line may be a stored one

Two changes, measured together.

1. **Closeness lengthens a line instead of shortening it.** The old rule had `(1 - 0.5 * closeness)`, which made a man terser the better he knew the listener. That is backwards: a man has more to say to someone he knows and more to explain to a stranger. The term is now `(1 + 0.6 * closeness * (1 - 0.7 * urgency))`, so haste takes most of it back: a hurried man does not linger even with a friend. Haste itself was strengthened from `1 - 0.75 * urgency` to `1 - 0.82 * urgency`, because the longer close-friend line had eaten into how often a hurried man says one or two words (it fell to 0.27 of lines against the check's 0.30 bar).
2. **No line may be one of the training sentences.** The everyday-speech tables are small enough that a whole sentence can come back word for word. The builder now hashes each line against the training sentences and draws again if it matches, so the same state and seed still give the same line, but a memorised one is never shown. A self-check found this when lines got longer; it is the owner's "no stored lines" rule enforced by a check rather than by intent.

Measured, 40 lines per state, refusing a tax:

| state | mean words | before this wave |
|---|---|---|
| calm, to a stranger | 7.7 | 6.9 |
| hurried | 1.3 | 1.8 |
| frightened, to the king | 15.4 | 13.6 |
| close friend | 6.8 | 2.4 |

The close friend now speaks in a couple of clauses instead of two words, the hurried man is terser than before, and the frightened man is unchanged in kind. Both suites pass: the thought self-check 7 of 7 and the generator self-check 12 of 12, the latter including the reversed closeness claim and a new one for haste taking it away. The old closeness check asserted the opposite and was updated with the reason rather than deleted.

Still true and unchanged: every line fails the pair test in `Gate.ts`. This wave fixed how long a line is and stopped stored lines; it did not make long lines well formed.

## Wave 7: real sentence boundaries

Wave 5 failed because it glued clauses together. This is the same idea done the way the text does it: a line is now one or more **sentences**, and the seam is a full stop, not a join.

How it works:
- The length of a sentence is drawn from the lengths real sentences in that register have (`Register.lens`, learned by the trainer). A man does not decide "I will say fourteen words"; he says a sentence, and then another.
- When a sentence reaches its drawn length and he still has something to say, and he is not in a hurry, he ends it (a full stop is written into the line) and starts the next one from the sentence-initial context, so the next sentence opens the way real sentences open.
- A hurried man never starts a second sentence. Fear and the need to be understood raise the chance of going on to another one.

Measured, 40 lines per state, refusing a tax, same judge and gate:

| state | mean words | pair support (wave 6 → wave 7) | meaning checks | samples |
|---|---|---|---|---|
| calm, to a stranger | 7.5 | 0.23 → 0.20 | 28/40 | لا عشور ولكن فقال: عرض ضرائب وبعد. المصرية كتابه |
| hurried | 1.2 | 0.64 → 0.60 | 38/40 | لا / كلا |
| frightened, to the king | 18.4 | 0.10 → 0.14 | 24/40 | كلا يجوز عرض كتابه الشيخ أرض وإذا. هناك وذلك من خلال ضريبة ولكن وبعد |
| close friend | 6.7 | 0.63 → 0.37 | 30/40 | لأ الشيخ حسنى آبادانى بقى. ده بمجهودنا |

What this honestly shows:
- **Readability improves and the numbers barely move.** Lines now have sentences with full stops and read as speech that pauses; the pair test's support is roughly unchanged (up for the frightened state, down for the calm one) and no line passes it.
- **The close-friend figure fell, and not because of the boundaries.** It fell when the close-friend line got longer in wave 6: more words means more neighbouring pairs to support. Boundaries in that register cost nothing measurable (0.37 with, 0.36 without, measured both ways).
- **The remaining defect is unchanged and now clearly located.** The words inside a sentence are still chosen to fit their neighbours rather than to build a phrase with a role, which is why a sentence can be well bounded and still read as a list: "كلا يجوز عرض كتابه الشيخ أرض وإذا." is a real sentence shape filled with words that do not belong together.
- Every suite passes with this in place: thought 7 of 7, generator 12 of 12, the wider model 85 of 85.

## The tables now shipped, and a second judge built on the same text

The everyday-speech tables in `data/thought.json` are trained on the base corpus plus the 1,674 lines the guest-session corpus yields after filtering (see NOOR-BRAIN-LANGUAGE-SOURCES.md). Everything else about them is unchanged: same trainer, same seeds, same skeleton and phrase logic.

A second judge was built from the same text the new lines came from, so the word-pair test can see vocabulary it was previously blind to. Same model, same seeds (81000-81059), same request (refuse a tax, to four listeners):

| tables | judge | calm | hurried | frightened to the king | close friend |
|---|---|---|---|---|---|
| before the corpus | built on the old text | 0/60 (.23) | 0/60 (.56) | 0/60 (.17) | 0/60 (.35) |
| before the corpus | built on the old text + the 1,674 lines | 0/60 (.41) | 1/60 (.90) | 0/60 (.38) | 0/60 (.40) |
| with the 1,674 lines | built on the old text | 0/60 (.21) | 0/60 (.57) | 0/60 (.14) | 0/60 (.34) |
| with the 1,674 lines | built on the old text + the 1,674 lines | 0/60 (.42) | 1/60 (.91) | 0/60 (.37) | 0/60 (.41) |

Numbers in brackets are the share of neighbouring word pairs the judge has seen. The new judge lifts that share by a lot (calm .23 to .41, frightened .17 to .38) and the pass rate stays at zero. Measured reason, on the same 60 lines per state: the remaining failures are the frame check (a run of three function words the training text never uses) at 10 of 60 calm, 21 of 60 frightened, 12 of 60 close friend, and the topic check. So the lines are made of words the judge knows, arranged in function-word chains no speaker in the text ever used.

**Conclusion, stated plainly: the corpus is not the lever.** Two and a half times the everyday speech, and a judge that can see its vocabulary, both leave the pass rate where it was. The lever is the arrangement of words inside a line, which is what the skeleton and fill steps do, not how many sentences they are estimated from.

Also measured, and worth recording: the drawing path the game currently uses (the one that picks a whole line from the word tables) cannot answer a refusal with a subject in it at all. Over 30 draws in the calm state, 29 failed the relevance check with "no word tied to the topic" and 20 failed novelty with "repeats a six-word run from the training text". That is the defect the thought path exists to fix, and it is why the tax answer in the older gate report was empty.

## Wave 8: the small words between the content words

Measured defect, from the section above: lines were made of words the judge knows, strung into runs of small words no speaker in the text ever used. Ten of sixty calm lines, twenty-one of sixty frightened lines, twelve of sixty close-friend lines.

Cause, found by inspection of one failing line: the order is learned over two-word phrases, and a phrase token carries two words inside it ("ذلك أن"). The surface line therefore contains adjacencies the skeleton never saw as adjacencies, at the seams between phrases and between sentences.

Mechanism added (`repairFrames`): after the line is built and flattened into single words, every run of three small words is checked against the learned skeleton; where the text never used that run, the third word is replaced by a content word the text puts in that position, or dropped if there is none. The small-word set and the skeleton are taken from both registers together, because a word that is a function word in one register is content in the other. This is a repair on the arrangement, not a filter on the output, and it is deterministic.

| state | meaning checks before | after | frame failures before | after |
|---|---|---|---|---|
| calm | 53/60 | 55/60 | 10/60 | 0/60 |
| hurried | 58/60 | 58/60 | 3/60 | 0/60 |
| frightened to the king | 51/60 | 56/60 | 21/60 | 0/60 |
| close friend | 52/60 | 52/60 | 12/60 | 0/60 |

What is left, measured on the same lines: the pair test in the older gate still passes nothing, and the reason is now visible per check. Against the judge built on the new text, the failures are coherence 60/60 in the calm, frightened and close-friend states (at least one adjacent pair of words the judge has never seen), relevance 41/55/14/40 (the subject is not named often enough by the older gate's own rule), and completeness. So the next wall is not the small-word runs and not the vocabulary: it is the pairs between neighbouring slots, which are chosen from the function word on one side only, never from the word actually next to them.

## Wave 9: the joins between words, and two attempts that did not work

The wall recorded above is the pair: a line assembled slot by slot contains neighbouring words the text never put together, and the older gate requires every pair in a line to be one the judge has seen.

Learned evidence added: a join table, for each content word the content words the text puts directly after it (kept at least twice). The fill now prefers a word the previous content word is known to be followed by, when two slots end up next to each other. Measured effect on its own: none. Two slots in a row are rare enough that it never comes into play on these four states, and the numbers are identical with and without it (55/58/56/52 meaning checks, coherence 60/60). It is kept because it is the learned evidence the next step needs, and it is recorded here as neutral rather than as a gain.

Two attempts, both measured and both reverted:

1. **Repair the pairs the way the small-word runs were repaired.** Where a pair was unseen, the second word was replaced by one the text puts after the first. Result: the subject was the word most often replaced, and the topic check fell apart (calm 55 to 38 of 60 meaning checks, twenty-two of sixty calm lines no longer said what they were about). Protecting the subject word from replacement removed the loss but also removed the gain: coherence stayed at 60/60 and meaning checks came back slightly lower than before (calm 53). Reverted.
2. **Use the address only where the text puts its first word after the act word.** Result: coherence unchanged at 60/60, meaning checks slightly down (calm 51, frightened 55), register failures down from twenty-three to sixteen of sixty close-friend lines. Reverted: a small register gain does not pay for a meaning loss, and the wall it was meant to move did not move.

Why the pair wall is not a repair problem: with about seven pairs in a line and a bar that requires all of them to be seen, one unconstrained join fails the line. The joins that remain unconstrained are the authored ones (the act word, the address, the reason word) and the topic word forced into its slot. Replacing words to smooth those joins costs the meaning, which is the one thing the line is for.

The mechanism that would fix it is a different one: choose each word from the word actually next to it, walking the line left to right, instead of filling a slot from the small word on its left and then repairing. That is a change to how a line is built, not a repair after it, and it is the next wave.

## Wave 10: the formal register was chronicle prose, so speech now has its own

Found while looking for the pair wall, and bigger than it. A calm commoner talking to a stranger came out in the formal register four lines in five, and the formal register is learned from 22,828 sentences of written history. So four in five calm lines were chronicle prose: "كلا فهو يا أبا محمد بن رضى. الفصل السابع في خراج". Nobody talks like that. Measured before the change: calm 12 of 60 lines colloquial (20%), frightened 8 of 60 (13%), and even a close friend 34 of 60 (57%), so a friend was getting chronicle Arabic nearly half the time.

The 1,000 turns of the guest corpus that the importer used to throw away for carrying no street marker are exactly formal speech, not chronicle. They are now kept as their own set, the trainer learns a third register from them, and a spoken line is either colloquial or plain, never chronicle. The chronicle register stays in the model for written text, which is what it is.

| state | meaning checks, chronicle for speech | with the plain register | pair support, formal lines, before | after |
|---|---|---|---|---|
| calm | 55/60 | 55/60 | 0.34 | 0.27 |
| hurried | 58/60 | 58/60 | — | — |
| frightened to the king | 56/60 | 58/60 | 0.33 | 0.25 |
| close friend | 52/60 | 52/60 | 0.30 | 0.29 |

The trade, stated plainly: two more lines say what they mean (frightened 56 to 58 of 60) and the lines are speech instead of chronicle, but the formal lines agree less with the judge (0.34 to 0.27). That is what 1,000 sentences buys against 22,828: the plain register has 607 learned skeleton contexts and 75 learned fill contexts against 2,502 for the chronicle one, so its content words fall back to the common pool more often. Sample of the change, calm, same seeds: "كلا يا سيدي أنا الخراج وبالمرة بس المرة محتاج عنده." instead of a chronicle fragment.

Recorded as a trade, not a win: speech that sounds like a person but fits the judge's counts less well.

## Wave 11: build the line left to right, measured, and not shipped

Built as the wave 9 section said it should be: a second builder that walks the line left to right, each word chosen from the word actually in front of it, out of a learned table of what the text puts after each word. Two steps of lookahead so it can reach its subject, length still from the state, and a refusal to complete six words of a training sentence. The trainer learns the table (`next`, spoken registers only, top 24 successors, any count).

Result, same seeds, same request:

| state | builder | mean words | lines that say what they mean | lines with an unseen pair |
|---|---|---|---|---|
| calm | slots (shipped) | 8.8 | 55/60 | 60/60 |
| calm | left to right | 4.1 | 38/60 | 1/60 |
| hurried | slots | 1.4 | 58/60 | 10/60 |
| hurried | left to right | 1.3 | 60/60 | 0/60 |
| frightened to the king | slots | 17.9 | 58/60 | 60/60 |
| frightened to the king | left to right | 5.7 | 41/60 | 6/60 |
| close friend | slots | 7.0 | 52/60 | 60/60 |
| close friend | left to right | 5.2 | 22/60 | 3/60 |

The two failure modes are exact opposites. Walking the chain fixes the joins completely, because a pair drawn from the table is a pair the text has, and it destroys the two things the slot builder controls: how long he talks and whether he gets to his subject. The walk stops whenever the table runs out of successors for the word it is on, which is most words, so length falls to a third of what the state asked for, and the subject is reached in fewer lines than before because the reach is a detour through words that must also be reachable.

Not shipped: the slot builder stays the one speech uses, with the frame repair from wave 8. The walk stays in the file behind a flag, off, so the comparison can be re-run without rebuilding it. The learned table is not in the shipped model, because nothing shipped uses it.

What this tells the next wave: the shape (length, subject) has to come from the skeleton and the words from the surface chain, at the same time. Building either one first and repairing the other has now been measured twice, in both directions, and neither wins.

## Wave 12: the formal material goes in, with its own judge

Shipped: the plain register is now learned from the formal file plus the 1,000 formal turns of the street corpus (3,257 sentences, 1,003 learned skeleton contexts, 136 fill contexts, against 607 and 75 before). The everyday and chronicle registers are untouched.

Measured on the same seeds, 60 lines per state:

| state | before | after |
|---|---|---|
| calm, meaning checks | 55/60 | 56/60 |
| frightened to the king, meaning checks | 58/60 | **60/60** |
| close friend, meaning checks | 52/60 | 52/60 |
| frightened to the king, mean words (60 draws) | 17.9 | 18.8 |
| frightened to the king, mean words (200 draws) | 18.9 | 20.0 |

Honest note on length: at sixty draws the combination holds his length to the king where it was; at two hundred draws he is about a word longer (18.9 to 20.0). The formal file alone took him to 21.1, so the combination is closer, but it is not exactly where it was, and the larger sample is the one to believe.

The permanent formal judge and the per-register reading of the pair test are recorded in NOOR-BRAIN-LANGUAGE-SOURCES.md; every speech measurement from here on reports both judges.
