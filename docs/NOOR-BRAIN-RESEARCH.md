# Noor Brain: the research behind the decision model

This is the "why". The "where" is in `docs/NOOR-BRAIN-INTEGRATION.md`. Both are new files; nothing in the game calls the model yet.

## A. What this is, and why it is small

One model for every actor in Noor Al-Shaab: the ruler, private businesses, workers and citizens. It is deliberately small (four files, no dependencies, no learned weights) because a long-running economy game needs decisions that are:

- **cheap**: a few hundred consideration reads per actor per month;
- **explainable**: every score can be broken into named reasons, so a bug looks like a reason, not a mystery;
- **stable**: the same month with the same seed gives the same answer, which is what makes offline progress and save/reload honest;
- **modest**: it produces *decisions*, never money. The game still moves every coin through its own `transferGold`.

The model does not try to be clever. It tries to be legible: a player should be able to look at a citizen's month and see why.

## B. How one decision is made

1. **Blackboard.** Shared facts with an age. A fact read this month is fully known; after six months it is worthless. This is how "how well do I know this" becomes a number instead of an assumption.
2. **Needs.** Six deficits: security, livelihood, belonging, standing, duty, discontent. They are computed from the actor's real numbers (cushion, income, trust, wealth, mood) and are bent, not replaced, by culture.
3. **Utility scoring.** Each action scores as the weighted geometric mean of "considerations" (0..1 response curves). Geometric mean, not sum, so one terrible consideration drags an option down instead of being averaged away. Hard vetoes remove options outright (a business that cannot pay next month's wage does not expand).
4. **Bounded choice.** The actor sees a blurred world (noise shrinks with knowledge), stops searching at a satisficing bar, keeps a short list, and picks from it with a seeded softmax. Low temperature for the ruler, higher for a worried citizen.
5. **Influence map.** Grid layers (demand, supply, wealth, unrest) stamped and diffused, then queried for "where". Terrain decides much of the result.
6. **Memory.** Capped habit bias, faded every month, plus tit-for-tat trust with forgiveness.

Sources for B: Simon's bounded rationality and satisficing (https://plato.stanford.edu/entries/bounded-rationality/, https://www.nobelprize.org/uploads/2018/06/simon-lecture.pdf); Kahneman and Tversky's prospect theory (https://web.stanford.edu/~knutson/jdm/kahneman84.pdf); Klein's recognition-primed decision model (https://www.gary-klein.com/rpd); Dave Mark's utility/consideration architecture (https://www.gameaipro.com/GameAIPro3/GameAIPro3_Chapter13_Choosing_Effective_Utility-Based_Considerations.pdf); Millington's Infinite Axis Utility System (https://www.gameai.com/manuals/index.php/IAUS) and the GDC talk on utility AI in *F.E.A.R.* (https://www.gdcvault.com/play/1012410/).

## C. Human decision-making, in the four places it shows

| Research idea | Where it lives in the model |
| --- | --- |
| Bounded rationality; satisficing | `decide()` stops at an aspiration bar and only then ranks a short list |
| Loss aversion (about 2.25x) | `prospect()`; a tax rise weighs the approval it may cost more than the revenue it gains |
| Recognition-primed decision | commit/inertia bonus for an action already under way; switching costs are real |
| Diminishing sensitivity | power curves on "how bad is it really" inputs; the tenth shortage hurts less than the first |

## D. Social and political dynamics

- **Exit, voice, loyalty** (Hirschman): a worker with a wage gap asks (voice), then leaves (exit); a citizen petitions, then considers another kingdom. `w_voice`, `w_switch_job`, `c_petition`, `c_defect`.
- **Threshold models of collective behaviour** (Granovetter 1978): `peers_doing` lowers the bar once enough neighbours act. This is why a complaint wave looks like a wave.
- **Reciprocity** (Axelrod 1984, https://public.websites.umich.edu/axe/research/Axelrod%20and%20Hamilton%20EC%201981.pdf): tit-for-tat with forgiveness in `updateTrust()`.
- **Commons and local institutions** (Ostrom, https://ecologyandsociety.org/vol9/iss1/art18/table3.html): trust is local before it is general; that is why `generalizedTrust` is its own dimension and not a mood.
- **The ruler's legitimacy** is not a bar. Sun Tzu's first constant, the moral law (https://classics.mit.edu/Tzu/artwar.html), becomes a set of measured grievances: broken promises, wage arrears, public shaming, unequal treatment, surprise taxes. Each culture is angered by them differently, so the same decree lands differently in two kingdoms.

## E. Culture: a grown state, not a label

The first version of this layer was wrong, and the correction is the most important design decision in the model. A culture is **not** a profile attached to a people. It is a state that grows.

**Three layers.**
- **Seed**: an authored starting point (`NILE`, `HELLENIC`, `GULF`, `LEVANT`). It says where a kingdom begins. Two kingdoms from one seed drift apart.
- **State**: current dimensions, spending weights, angers, prides, a set of **traits** that can die out or be born, and a dated **history** of what shaped them.
- **View**: what a decision reads. Culture never adds a new rule to `decide()`; it bends the needs and the weights that are already there.

**What moves it** (all slow, years of game time):
1. conditions people live through (hardship, prosperity, inequality, stability, trade contact);
2. what the ruler does (taxes, promises kept or broken, generosity, favouritism, whether people are heard). This is not a separate system: the ruler's imprint is the part of the pressure whose cause is a ruler action, and the history says so;
3. time: copying drift, and a heritage anchor that follows the living culture one generation behind;
4. contact with other kingdoms, weighted by their reach and reputation;
5. traits with a lifecycle: they die when useless, when the institution that held them up is gone, or when a shock hits a fragile one, and they are born from repeated pressure nobody decided.

**Anti-branding.** One event moves a dimension by at most about 0.05, pressure decays 15% a month, and the heritage anchor pulls back. A ruler can bend a culture over years. He cannot rebrand it in a month, and he cannot destroy it.

**Reputation and wealth are separate variables.** Cultural reach is `influenceReach(reputation, wealth)`: admired but poor travels as manners, rich but despised travels as money, and only both make a kingdom the example others drift toward. Wealth enters logarithmically, so the richest kingdom cannot buy reach.

**Honesty notes.**
- Dimensions are inspired by Hofstede's country scores (https://github.com/sguzman/Hofstede-country-model-data/blob/main/hofstede.csv, https://github.com/isamathr/hofstede-cultural-dimensions/blob/main/HofstedeData.csv) and Gelfand's tightness scale (https://www.mgt.tum.de/fileadmin/user_upload/Tightness-looseness_scores.csv, https://www.science.org/doi/10.1126/science.1197754).
- Values marked `measured` come from a published scale; `authored` is design judgement from descriptive literature. **Egypt, Saudi Arabia and Lebanon have no Gelfand tightness score**, so those numbers are authored.
- Hofstede vintages disagree (Egypt's power distance is 70 in the older dataset and 80 on the current country-comparison page). Treat them as direction, not truth.
- Egyptian thrift is anchored on one real institution, the rotating savings circle, gam'eya (https://nul.repository.guildhe.ac.uk/id/eprint/2600/1/RoSCA_BookChapter_30October2020.pdf, https://en.wikipedia.org/wiki/Gam%27eya). Greek honour is anchored on philotimo (https://doi.org/10.1177/002202217300400305).
- Every rate in the file is a design constant chosen for the time scale, not a fitted value.
- Seeds are central tendencies, not peoples. Individuals still differ through their own traits.

Sources for growth and transmission: dual inheritance theory (https://en.wikipedia.org/wiki/Dual_inheritance_theory), the general diffusion literature below, and Ostrom on local institutions.

## F. The prevailing current (why a long game stops repeating itself)

The problem: by month 200 the world feels like month 20. Real economies do not repeat; new things arrive, and they change what people value, what work is worth, what a ruler can tax, and what people fear.

**Why it is not "technology".** Noor Al-Shaab is a desert-kingdom economy: farms, water, caravans, crafts, scribes, a market, a ruler's diwan. Modern machines would break the world for the sake of a mechanic. The equivalent that fits is a **practice that changes how the economy works**: a way of keeping accounts, a way of lifting water, a road that moves. Each is as large an event for this world as a new industry is for ours. The research shape is general purpose technology and diffusion, not any particular invention.

**The first three currents** (`src/ai/noor-brain/Era.ts`):

| Current | What it is | Fit depends on | Resisted by | What it changes |
| --- | --- | --- | --- | --- |
| **The written ledger** | accounts, receipts and claims in writing, and a diwan that can read them | literacy, courts, trade contact | unease with the unknown, low trust in strangers, tight norms | scribes worth more, porters worth less, strangers become accountable, the taxable base widens, disputes settled by a page. Fear: those who cannot read are pushed out of the market |
| **The water wheel** | an animal-turned wheel lifts water into a channel | water, wealth, work ethic | unease, low risk appetite | grain cheaper, farm work worth more, water-carrying work worth much less, yields and inequality both rise. Fear: the smallholder ends up owing the man who owns the wheel |
| **The shifted caravan road** | the road now runs through this kingdom | roads, trade contact, middling wealth | tight norms, low hospitality, strong home attachment | imports cheaper, porters and brokers worth more, tolls, strangers who stay. Fear: if the road moves again the kingdom is poorer overnight |

**How it spreads, and why it is not a switch.**
- Each kingdom has its own adoption number. It moves by a logistic S-curve whose rate is that kingdom's fit, discounted by its culture's resistance, plus contagion from neighbours it knows (`adoptionStep`).
- **Early adopters gain**: effects are read at that kingdom's adoption, so two kingdoms in the same month have different prices and wages.
- **Resisters pay**: the world's price and wage drift toward the adopters' level, so a resister is squeezed rather than punished by script (`resisterSqueeze`).
- **Felt before named**: `visibility` rises with adoption, and `named()` stays false until enough of daily life shows it. No popup. The player sees cheaper bread, busier scribes and a new kind of complaint, and hears a name for it later.
- **It can die back**: if fit disappears (the road moves, water runs short) adoption decays instead of snapping off.
- **The world moves on**: a current only retires once it is old and widespread, then the next one enters and the old one is "spent" (`nextCurrent`, `retireInto`).

**What it changes for a subject**: what a little extra money buys, which work pays, what a complaint is about. **For a ruler**: a wider taxable base, new options (tax what the books show, lend for a wheel and take a share, charge a toll), and a new fear to manage.

Sources for F: Rogers' diffusion of innovations (https://en.wikipedia.org/wiki/Diffusion_of_innovations); the Bass diffusion model (https://en.wikipedia.org/wiki/Bass_diffusion_model); Bresnahan and Trajtenberg on general purpose technologies (https://www.nber.org/papers/w4148); Comin and Hobijn on how slowly technology is actually implemented across countries (https://www.nber.org/papers/w12886); structural change in employment and output (https://en.wikipedia.org/wiki/Structural_change).

## G. The world between kingdoms

Every player is king of their own kingdom, so the game is a **set** of kingdoms. `WorldLayer.ts` carries four things and nothing else:

1. **Goods** move from surplus to deficit at a price between the two kingdoms' own prices, so both sides gain or the trade does not happen.
2. **Gold** moves from buyer to seller. Nothing is created: the total of treasuries plus private wealth is conserved, and the adapter applies every payment through `transferGold`.
3. **People** move toward the kingdom that looks better, seeing it only as well as they know it, with crowding at the destination and a cost to settling them.
4. **News** travels with goods and people, fades without contact, and reaches third kingdoms second hand, which is why a distant kingdom can be admired without being visited.

Balance mechanisms, each named in code: diminishing returns (a pair's volume is capped by the smaller side's surplus and then by a share of the smaller kingdom's output), size-scaled cost, two-way migration netted per pair, capped mutual gain, and **symmetry**: nothing in the file reads a player or NPC flag, so the player is never quietly favoured or cheated.

Sources for G: the gravity model of trade (https://en.wikipedia.org/wiki/Gravity_model_of_trade), and the diffusion and reciprocity sources above for information and trust.

## H. The Art of War, applied to an economy rather than a war

The game has no armies: conquest is economic. Sun Tzu's constants still map cleanly.

| Sun Tzu | In this model |
| --- | --- |
| ch.1, the moral law: the people in accord with the ruler | approval and the grievance set; a tax rise is scored as revenue against the people's accord |
| ch.2, no profit in protracted war; feed on the enemy | `runwayFit`: a recurring spend must fit the treasury's runway with room to spare; `r_reserve` buys surplus where goods are cheap and idle |
| ch.3, the best policy attacks alliances; know when you cannot win | `r_seek_pact`, `partnerFit`, and `b_close` as the honest exit |
| ch.10, terrain | the influence map decides *where* a build or a shop goes |
| ch.13, spies: information is cheap, mistakes are not | `r_probe` and the blackboard: knowing the shortage is worth paying for |

## I. Trust in the ruler is not the same number as satisfaction

These were one number in the first draft. They are two, because they answer different questions and they move different behaviour.

**Satisfaction** is the month you just had: wages against prices, whether the bread was there, whether you were hired. Its input is the material month, and it shows up in what people spend, how they speak, and how much they complain.

**Trust in the ruler** is a judgement about the man, not the month. Its inputs are what he does: whether his word held, whether he is present, whether a tax arrived without warning, whether his men took a cut. Its effect is the one that empties a kingdom: trust is what makes someone think about the road.

The model keeps them apart on purpose. `WorldView` carries `approval` (satisfaction) and `rulerTrust` separately, and `leaveSignalsOf` reads both with different weights: trust at 0.45, satisfaction at 0.25. A kingdom can be fed and still lose its people; a hungry kingdom with a trusted ruler keeps them. That is the sentence the two variables exist to make sayable.

This split is Hirschman's, from *Exit, Voice, and Loyalty*: dissatisfaction is answered by voice while loyalty holds and by exit when it does not, and the two responses are not the same dial. The migration literature adds the reason trust dominates: people do not leave because they are poor in absolute terms, they leave because they compare themselves to a reference group and feel the gap (Stark and Bloom, *Relative deprivation and international migration*, https://doi.org/10.2307/2061490; Stark and Taylor, https://doi.org/10.2307/2234433). A ruler who has lost trust is the reference group failing.

**Which behaviour feeds which, written down once:**

| Input | Feeds satisfaction | Feeds trust |
| --- | --- | --- |
| wages, prices, shortage, being hired | yes | no |
| tax raised above what people expected | a little (the month is worse) | yes, and it does not heal on the same clock |
| the ruler present and governing | small, steady gain | the main gain |
| the ruler absent | small drain | the main drain |
| a promise kept, a favouritism seen | no | yes |

## J. Two lines people do not cross, and one good that is the ruler himself

Gradients alone make a world of slow averages, where a household at the edge behaves like a household in the middle. Two thresholds carry the behaviour that only appears once a line is crossed.

**The poverty line: one month of the larger of the household's cost of living and 60% of the kingdom's median monthly income, in hand** (`povertyLineOf`; at 12 silver of expenses and no median supplied, 12 silver).

| Side | What changes |
| --- | --- |
| Near side | you keep a little, you can choose: saving, an evening out, and giving to the poor are all open to you |
| Far side | saving stops (you cannot save what you do not have), the evening out and the alms stop, any work at any wage becomes attractive, a shop cuts to the cost or closes rather than wait, and the wish to leave rises by a step |

The measured difference, from the toy run (section 8 of the calibration script): above the line, 46% of person-months were spent staying put, 34% saving, 8% giving, 7% opening a business, 3% at leisure; below it, 86% were spent looking for work and 14% staying put, and saving, leisure and alms did not appear at all. That is the line doing what it is for: below it there is one thing to do.

**The dissatisfaction line: approval below 60% of the kingdom's own norm** (0.35 at the default norm; `dissatisfactionLineOf`).

| Side | What changes |
| --- | --- |
| Near side | a bad month is a grumble: people cut spending, hold on, and grumble to each other |
| Far side | a grumble becomes a demand: petitioning and speaking to the ruler become live options, and the wish to leave gains a step |

A line is smooth around itself (0.5 at the line, about 0.01 a hair under or over it), so a small cause on the near side still moves the outcome; see section M for why. The line itself is derived: 60% of the kingdom's own recent average approval (the people judge against what they have been used to), which is 0.35 at the default norm.

**The ruler's presence is itself a good.** Not a login bonus: a consequence of governing. `measurePresence` reads three things about the last month: an advisor briefing given (0.4), money actually spent on the kingdom (0.4), and a fax acted on in the last two months (0.2). At or above `PRESENCE_ACTIVE = 0.5` the ruler earns at the full rate; at or below `PRESENCE_ABSENT = 0.2` he loses at the full rate; in between the effect is proportional, from nothing at 0.35 up to the full rate at 0.5 (no dead zone: a half-present ruler earns a little).

| | trust | satisfaction | reputation |
| --- | --- | --- | --- |
| per month present | +0.010 of the remaining gap | +0.004 of the remaining gap | +0.30 of the remaining gap |
| per month absent | -0.008 | -0.003 | -0.25 |

Measured from 0.50 / 0.50 / 50 (calibration section 9): two years of governing every month reaches 0.61 / 0.55 / 53. Then two years away takes it to 0.42 / 0.47 / 47. Fourteen months of absence give back twenty-four months of governing, and one month back at the desk recovers 0.005 of trust. Slow enough that a player can leave for a fortnight, real enough that a player who stops governing loses the kingdom's trust inside two years.

## K. The road out: how a kingdom empties, and how it does not

Leaving is not a mood, and it is not a single decision either. `leavePressure` weighs four separate signals and the culture's attachment to home:

| Signal | Weight | Why |
| --- | --- | --- |
| trust in the ruler | 0.45 | the main spring, and the reason the two variables are separate |
| general satisfaction | 0.25 | a poor month adds pressure, it cannot cause a departure |
| knowing somewhere to go | 0.20 | you cannot leave for a place you know nothing about, so the uninformed leave last |
| means to move | 0.10 | about three months of expenses, so the poorest want out first and manage it last |
| attachment to home | up to -50% | the culture's own weight against the road |

Above the line crossings (poverty +0.12, dissatisfaction +0.10), pressure becomes a **wish to leave** (`leaveResolve`), and the wish is where the bound lives:

- it builds only while pressure stays above `LEAVE_PUSH = 0.45`, at 0.35 a month at full pressure;
- it **cannot exceed what the present situation supports** (a ceiling set by how far over the line the pressure is), so a run of ordinary bad months never adds up to a departure;
- it must reach a per-person barrier (`leaveBarrier`: the cost of the road against what they have, never below the settling rate) before leaving is even a candidate;
- when the pressure eases it fades at 0.2 a month, and the whole thing is reversible.

Measured, in the toy (calibration section 10, 120 households, 60 months):

| Scenario | Share gone |
| --- | --- |
| left alone | 0% at 60 months |
| trust collapses to 0.10, economy untouched | 0% at 60 months |
| trust collapses **and** a famine (harvest at 40%) | 0% at 24 months, 4.2% at 36, 37.5% at 60 |
| one famine month | 0% |
| six famine months | 0% |
| twelve famine months | 0% |

In the full crisis the first household leaves in month 27, half of all who ever leave are gone by month 41, and approval bottomed at 0.159. After twenty-four months of crisis followed by a ruler who earns trust back and a harvest that returns, the mean wish to leave fell 0.49 to 0.39 to 0.22 to 0.00 over two years, and nobody left after the recovery began.

Two things in that table are worth saying plainly. A hated ruler with a full market loses nobody: trust is the main spring, but it is not the only one, and the model will not empty a kingdom over a grudge alone. And a single bad month, or a single bad year, empties nothing at all, which is what the bound is for.

Sources: Hirschman (exit and voice, above); the new economics of labour migration and relative deprivation (Stark and Bloom; Stark and Taylor, above); Massey on cumulative causation, that networks lower the cost of the road so early leavers make later leaving easier (https://doi.org/10.2307/3644186); Granovetter's threshold models for why a step, not a slope, is the right shape (cited in section D).

## L. Index: every piece, why it is there, where it is explained

| Piece | What it is for | Why (source) | Section |
| --- | --- | --- | --- |
| Utility scoring with a softmax over every live option | one rule for every actor and every choice, with a logged reason | Simon (satisficing), Kahneman and Tversky | B, C |
| Needs, loss aversion, prospect curves | people weigh losses more than gains | Kahneman and Tversky | C |
| Blackboard, perception noise | each actor sees a blurred, dated picture | Simon; Sun Tzu ch.13 (information) | B, H |
| Influence map and place rules | where to build or open a shop | Sun Tzu ch.10 (terrain) | H |
| Culture | taste, anger and spending that grow from events | Hofstede, Gelfand | E |
| Era | practices that spread unevenly | Comin and Hobijn, Bresnahan and Trajtenberg | F |
| WorldLayer | goods, gold, people and news between kingdoms | Massey, Stark, Granovetter | G |
| Peers and trust updating | copy partners who cooperated | Axelrod | D |
| Trust separate from satisfaction | leaving follows trust in the man, not the month | Hirschman | I |
| Poverty and dissatisfaction lines, derived | behaviour changes on either side of a line with no jump | Eurostat 60% convention | J, M |
| Presence stock (drive), trust accrual | governing builds, absence wears away | Atkeson and Kehoe; owner's 14-for-24 figure | J, P |
| Leaving: resolve, per-person barrier | leaving needs sustained pressure and a way out | Hirschman, Stark, Kahneman and Tversky | K |
| Governing law audit | every cause reaches its outcome | owner's rule | M |
| Trust drag on commitment | low trust punishes the economy before anyone leaves | Knack and Keefer, Guiso et al., Slovic | O |
| Adaptation rate | how fast people get used to a change | Di Tella et al. | M, N |
| Caretaker rule | an absent ruler's kingdom runs, makes no new policy | NZ Cabinet Manual, Oireachtas note | M |
| Speech built from intent and state | a line is the output of what he wants, fears, knows and who he is talking to, never a stored line | Mairesse and Walker 2010; Brown and Levinson 1987; Brown et al. 1992 | NOOR-BRAIN-THOUGHT |
| Thought order learned over phrases | the shape of a clause is learned from text and filled with words learned to fit both sides | Brown et al. 1992 (class n-gram models) | NOOR-BRAIN-THOUGHT |
| Meaning checks beside the pair test | a line must mean what it is for, not only use words that have sat together | measured: six times more data did not lift the pair test (thought document, wave 2) | NOOR-BRAIN-THOUGHT |
| Closeness as its own axis | how well two people know each other is not trust and not respect, and it fades without contact | Altman and Taylor 1973; Roberts and Dunbar 2011; Brown and Levinson 1987 | NOOR-BRAIN-LANGUAGE |
| What a character can bring up | he may only raise what he still holds, and how firmly depends on whether he was in it, saw it, or was told | Wixted and Ebbesen 1991, via Memory.ts | NOOR-BRAIN-LANGUAGE |
| Length against the owner's own typing | written messages are a ceiling on register, not a target for how long a spoken line runs | the owner's own counts, 224 messages | NOOR-BRAIN-THOUGHT |
| The objectives chain | one objective's consequence is the next one's cause, and a wrong is not settled by walking away | the owner's governing law; measured in the objectives self-check | NOOR-BRAIN-OBJECTIVES |
| Externally generated lines as a labelled source | more everyday speech, kept apart from the owner's voice and never shipped as text | provenance recorded per source | NOOR-BRAIN-LANGUAGE-SOURCES |

What was deliberately left out, with reasons, is in the integration document sections 8 and 8b. Section N below is the honest account of what this model does not yet do.

## M. The governing law: every cause reaches its outcome

Ahmed's rule, in his words: everything has an effect even if it is 0.01; every action has a reaction, with balance, not something we manufacture. Read as five rules, and checked against the code.

1. **Nothing is scripted at the outcome level.** Every outcome is computed from causes. There is no "at month 30" anywhere in the five model files.
2. **Small effects propagate, in both directions.** A threshold may change what people do on either side, and it must not stop a cause reaching its outcome.
3. **Lines are derived, not constants.** The poverty line is the larger of the household's cost of living and 60% of the kingdom's median monthly income (the relative at-risk-of-poverty convention, Eurostat uses 60% of median income). The dissatisfaction line is 60% of the kingdom's own recent average approval. Neither is a fixed number: both move as wealth, prices and mood move, and they differ between kingdoms.
4. **Balance is emergent where a mechanism can produce it.** See the table of numbers below.
5. **A drift is fixed in the mechanism, and the number moved is named.**

**Where a small effect was dying before it reached an outcome (found by audit, fixed):**

| # | Absorber | What it did | Fix |
| --- | --- | --- | --- |
| 1 | Lines as 0/1 inside a geometric mean | a household 0.01 above the poverty line or approval at 0.36 contributed exactly nothing, and a zero factor dragged the whole score to the floor | smooth lines (0.5 at the line); the near side keeps a floor of 0.3 so other causes still reach the score |
| 2 | Availability gates on saving, leisure, charity | below the line these options vanished, above it they were untouched, so wealth near the line did nothing | a margin consideration that falls continuously as the line approaches; only deep below (past 95%) does it veto |
| 3 | Shortlist: top 3, nothing under half the best, nothing under the aspiration when something met it | a rising grievance (petition, voice, leaving) had zero chance until it overtook the leader | every live option keeps a probability that moves with its score; satisficing is kept as a sharper temperature, not a closed door |
| 4 | Tax bite clamped to 0..1 around a 0.1 swing | any rise over ten points read the same | smooth tanh, no saturation |
| 5 | The tax bite only fed the voice and exit choices | approval itself never moved | `taxApprovalPenalty`: approval falls in proportion to the rise, scaled by how thin the household margin above its cost of living is; a cut gives it back |
| 6 | Adapter never supplied the tax change | the bite was always zero in the real wiring | adapter tracks what people expect (a 1/12 monthly average) and feeds the rise above it |
| 7 | Presence dead zone between 0.2 and 0.5 | a half-present ruler did nothing | proportional between neutral 0.35 and 0.5 |
| 8 | Leaving pressure steps (+0.12, +0.10) as booleans | crossing the line was a jump with nothing before it | the same steps, scaled by the smooth degree |
| 9 | Dissatisfaction line fixed at 0.35 | a kingdom used to misery or luxury was judged against someone else's norm | derived from the kingdom's own recent average |

**Still deliberate, and not absorption:** the veto when an action is plainly unaffordable (a household with nothing cannot give alms); the resolve gate on leaving (the cause does reach the outcome, through the accumulated wish, which builds and fades continuously; this is what bounds an exodus, and it is Ahmed's own requirement); the 0.05 floor in the scoring (so one zero factor cannot make a score undefined).

**Which numbers are preference, and which are supposed to be emergent.**

| Preference (what people care about, chosen) | Emergent or derived (must come from a mechanism) |
| --- | --- |
| consideration weights, the 0.45/0.25/0.20/0.10 leaving weights, the 60% shares for the two lines, how much approval a thin-margin tax costs (`TAX_APPROVAL_PREFERENCE`), trait and culture seeds | the poverty line, the dissatisfaction line, prices, who is poor, who leaves and when, how fast a practice spreads, gold balances, trade volumes and migration (all from supply, need, cost and crowding), what counts as a normal tax |
| presence rates (trust +1%, absent -0.8% per month) and the 0.35 break-even, authored and **not** measured | |

Two authored bounds from the last round were replaced by mechanisms. The leaving ceiling (`over * 1.4`) is gone: the wish to leave is now a leaky integrator that moves 10% a month toward what the present pressure supports, so its ceiling is the pressure itself (one authored settling time, `LEAVE_RATE`). The bar to act is per person (`leaveBarrier`): the cost of the road (three months of expenses) against what they hold, so the poor need more resolve and the comfortable less, and nobody decides in one month. The 1/12 adaptation is gone: `ADAPTATION_RATE` is measured, 65.2% of an income effect lost in four years (Di Tella, Haisken-De New, MacCulloch; https://www.nber.org/system/files/working_papers/w13159/w13159.pdf), which is about 2.2% a month.

**The caretaker question, answered from reality.** When a ruler is away, real governments do not stop and do not start new things: a caretaker government keeps routine business going and restrains significant decisions, because it has no fresh mandate (New Zealand Cabinet Manual 6.21, https://www.dpmc.govt.nz/our-business-units/cabinet-office/supporting-work-cabinet/cabinet-manual/6-elections-transitions-and-government-formation/caretaker-convention; the Oireachtas research note on caretaker conventions, https://data.oireachtas.ie/ie/oireachtas/libraryResearch/2021/2021-03-23_l-rs-note-caretaker-governments-and-caretaker-conventions_en.pdf). Medieval regents and lieutenants held delegated authority but under a council, for a defined purpose (Brown, Politics of Counsel, https://research-repository.st-andrews.ac.uk/bitstream/handle/10023/16597/Brown_2016_PoliticsOfCounsel_Chapter2_AAM.pdf). The game already has the same answer by its own law, offline equals survival, not growth. So: **a caretaker kingdom keeps routine running and makes no new policy** (no tax change, no new concessions, no pacts, no spending drive), which is exactly what the guard does today, and absence costs the ruler through the presence mechanism rather than through a penalty. No switch is added. Where reality has several answers (a council with real power), this game fits the narrow one, because the player is a king and nobody else should be able to spend their treasury.

## N. What is honest about this model today

- Weights are hand-set and **uncalibrated**. Section 9 of the integration doc says how to calibrate them, in what order, and against what.
- It is **not wired in**. It compiles on its own, runs on its own, and passes its own self-check, and that is all.
- Three actions (`c_charity`, `r_reserve`, `b_stock_up`) are scored by the model but have **no game function** to call. They are disabled in the adapter, with the reason written next to each one, not deleted from the model.
- Culture and era numbers are a mix of measured and authored, labelled as such in the code.
- The weights have been **run, not tuned**. `tests/noor-brain-calibration.ts` builds a toy society (120 households, 10 shops, one NPC ruler, a basket, a treasury, a culture and an era) and puts the model through it month by month. Last run: 19 of 21 measures inside the band I set in advance, 2 outside it. The two are named in section 9 of the integration doc with what I think the cause is, and in both the toy is the likelier cause. Nothing was adjusted to move a number into its band; where a run showed a real flaw in the model, the flaw was fixed and the fix is listed there too.
- The toy needed fixing before it could measure anything, and those fixes are labelled `TOY FIX` in the calibration script: mood is a level that drifts, not a stock that accumulates; the unemployed take odd jobs instead of earning nothing; wealth starts low enough that some households begin below the poverty line; opening a shop needs more capital than a month's savings; and a famine can be forced. A toy that cannot show both sides of a line cannot measure a line.
- Parts of the game the model does not cover (health, marriage, inheritance, housing, festivals, seasons, embassies and others) are listed one by one, with the reason, in the integration doc section 8b. Of the actions it does cover, only the tax decision is applied today; the rest are proposals until a hook is applied.
- The self-check is 128 checks, all passing, and it runs without the game.

## O. Low trust is a punishment before it is an exodus

The owner's rule: low trust is itself a punishment, it affects economic life, and it can lead to migration. So the model puts the economy first and the road second.

**Mechanism.** Trust in the ruler is lagged into *confidence* (`stepConfidence`): it falls quickly and climbs slowly, with the ratio taken from the loss aversion already in the model (2.25), so there is one asymmetry, not two. Confidence then charges a cost on every option that binds the actor (`trustDrag`): hiring, expanding, borrowing, starting a business, long pacts, upskilling, and big purchases (a burden of 0.3). The cost is `TRUST_DRAG` x (1 - confidence) x how binding the action is (months committed plus a third of months of spending, over 8). Actions that bind nothing (holding, saving) pay nothing, so people move toward liquidity, which is what distrust does. The drag shows in the choice's reasons as `low_trust_drag`. The ruler is exempt (nobody distrusts himself).

**Source for the link.** Knack and Keefer 1997, "Does Social Capital Have an Economic Payoff?", Quarterly Journal of Economics 112(4): 1251-1288, trust and civic norms are associated with better economic performance, in 29 market economies (https://doi.org/10.1162/003355300555475, abstract read). Guiso, Sapienza and Zingales 2008, "Trusting the Stock Market", Journal of Finance 63(6): a general lack of trust cuts stock market participation, because investors factor in the risk of being cheated (https://onlinelibrary.wiley.com/doi/abs/10.1111/j.1540-6261.2008.01408.x, abstract read). The mechanism, fear of being cheated, is what a ruler's broken promises are to a subject. The asymmetry (trust destroyed faster than built) is Slovic 1993, "Perceived Risk, Trust, and Democracy", Risk Analysis 13(6); I did not open it in this run, so that one is cited from memory and unverified. Atkeson and Kehoe 2005 (section P) is likewise unopened, and the link between trust and the size of the drag is a design choice, not a measured elasticity.

**Not double counted.** Satisfaction reaches spending through discontent (mood). The dragged options read no satisfaction or approval term, only margin, backlog, capital and the like, and the drag reads trust only, and not at all when the game supplies no separate trust signal. The self-check proves it: approval alone leaves the score of expanding a business unchanged, trust alone moves it.

**What is authored.** `TRUST_DRAG` (0.3) and `CONFIDENCE_RATE` (0.1) are preferences, not measured. The *size* of the loss below is therefore a design choice and a property of the toy, not a finding about real economies.

**Run (toy, seed 2024, months 12-60 of a held trust level).** Commitments per month lost against trust 0.90: 9.5% at 0.70, 27.1% at 0.50, 46.1% at 0.30, 50.3% at 0.10 (a 0.01 change moves it). Employment 0.425 at 0.90 falls to 0.384 at 0.10, businesses 13.0 to 11.9. Approval did not move (0.571 everywhere): in the toy mood does not depend on trust, which is the no-double-count property, and it also means the toy cannot show the satisfaction side of the chain. Order of events after trust collapses from 0.90 to 0.10: commitments fall by a quarter in 3 months, the wish to leave first rises above 0.2 in month 40, the first household leaves in month 76. Reversibility: commitments fall halfway in 2 months and climb back halfway in 7 after trust returns; confidence is 0.18 one month after trust returns and 0.67 after twelve, but 0.14 one year after trust collapses.

**Honest limits.** Employment and approval barely move in the toy because it saturates (output beyond need is idle); the toy is the problem there. Lending has no option of its own in the model (the bank is stack-only), so only the borrowing side and trade pacts carry the drag. Departures in the famine run first dropped from 1.7% at 60 months to 0 after the drag went in. I checked whether a distrusted kingdom could now never lose anyone and found two real faults, both mine. (1) The drag was charging the leaving option itself, so distrust made leaving harder. Leaving is an exit from the ruler's realm, not a commitment to it, so it now carries no drag (`burden: 0`, with a self-check). (2) The bar to act (`leaveBarrier`) was set by the cost of the road against savings, so a destitute household needed more resolve than pressure could ever supply: the poorest could never go. People below the poverty line are in the domain of losses and take the gamble (Kahneman and Tversky, risk seeking for losses), and migration is a household strategy that runs on credit and kin, not only on savings (Stark, https://doi.org/10.2307/2061490). So the bar now falls toward 1/2.25 of its height as poverty deepens, using the loss aversion already in the model, so no new constant. Result, same toy, trust 0.10 plus a famine at 40% of the harvest: 0% through month 36, first departure in month 38, 14.2% (17 households) gone by month 60, half of them by month 48. One, six or twelve famine months still lose nobody, because resolve needs sustained pressure.

**Low approval without a famine, end to end (section 13 of the calibration).** Toy, 120 months, no famine. Fair ruler (trust 0.9, tax 10%): approval mean 0.593, lowest 0.538, 25 businesses, nobody leaves. Distrusted only (trust 0.1, tax 10%): approval unchanged (0.591), employment 0.635 falls to 0.530, businesses 25 to 20, 11 households leave. Taxing only (trust 0.9, tax 50%): approval mean 0.355, lowest 0.336, nobody leaves. Distrusted and taxing: approval mean 0.347, lowest 0.326, businesses 12, 73 of 120 households leave. So approval does reach a low state without a famine (through the tax), and the whole chain is observable: trust falls, commitments fall, employment and businesses fall, then people leave, and only when both distrust and hardship are present do they leave in numbers. Caveat: the share employed in the last run (0.777) is higher only because the unemployed are the ones who left. The calibration band "approval low" still reads as drift in the plain left-alone run, which is correct: a fair ruler's kingdom should not be unhappy.

## P. The king present multiplies, absent subtracts

The owner's rule: presence lifts morale and performance by up to 100%; absence subtracts, so the kingdom declines and collapses on its own, and a returning king finds it weaker.

**Mechanism.** One stock, `drive` (0 to 1, 0.5 an ordinary governed kingdom), read two ways: morale (the game's satisfaction moves by exactly the change in drive) and output (`outputMultiplier` = 2 x drive: 1.0 ordinary, 2.0 at the top, the owner's 100%). It is organisational capital in the perpetual-inventory form (built, and worn out in proportion to what exists; Atkeson and Kehoe 2005, "Modeling and Measuring Organization Capital", Journal of Political Economy 113(5)). A seen king adds a share of the room left (`DRIVE_GAIN` 0.04, authored, diminishing returns). Absence wears a share of what exists (`DRIVE_WEAR` 0.0341, **derived**: the value at which 14 months away undo 24 months of governing, the owner's own figure). It runs every month because the stock simply is what it is, so the decline needs no event and the collapse is automatic.

**Not double counted.** The old separate satisfaction accrual was removed, so morale and output are one cause with two readings. Trust (a belief about the man, which drives leaving and the trust drag) keeps its own accrual and is a different mechanism.

**Run.** Seen every month: drive 0.61 at 6 months, 0.81 at 24, 0.96 at 60 (output x1.22, x1.62, x1.91). Absent from an ordinary kingdom: 0.41 at 6, 0.22 at 24, 0.06 at 60 (x0.81, x0.44, x0.12). A king who governed 24 months and then left for 24 finds drive 0.354 instead of the 0.81 he left, and needs 30 months of governing to get back, longer than the 24 he was away. Self-check: 14 months undo 24, never negative, a 0.01 absence still subtracts, a returning king finds less, recovery takes longer than loss.

**Honest limit.** In the toy, doubling output changes nothing (drive 1 and 0.5 give identical results) because the toy already feeds everyone; halving it matters (drive 0.25: approval 0.574 to 0.184, employment 0.377 to 0.333). The upside of presence needs a game where output is scarce. "Has to spend to recover" holds only through time here (governing months); a cost in silver would need the game's own budget, so I did not invent one.
