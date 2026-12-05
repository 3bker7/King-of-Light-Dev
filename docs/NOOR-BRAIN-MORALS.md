# Morals, respect, boldness and candor

New file. Code: `src/ai/noor-brain/Morals.ts`, used by `Dialogue.ts` and `Speech.ts`. Self-check: `tests/noor-brain-morals-test.ts` (34 checks).

Legend: **cited**, **measured** (a run), **authored** (design choice, not a measured result).

## 1. Four mechanisms, kept apart

| Mechanism | What it is | Source | Authored parts |
|---|---|---|---|
| Moral profile | five weights: care, fairness, loyalty, authority, sanctity | Moral Foundations Theory, Graham, Haidt, Nosek et al. 2011, https://ncbi.nlm.nih.gov/pmc/articles/PMC3116962/ | how each weight is derived from existing traits and culture, the 30% personal residual, the topic-to-foundation table |
| Respect | per listener, = authority weight x listener's standing + (1 - authority weight) x conduct appraisal | Darwall 1977, Two Kinds of Respect, https://public.websites.umich.edu/~sdarwall/Two%20Kinds%20of%20Respect.pdf | the linear mix |
| Reputation as he knows it | per person, per foundation, a running mean of conduct he saw or was told, hearsay weighted by trust in the teller, wrongs count 2.25x | loss aversion already in the model | `PRIOR_N` 1, `HEARSAY_WEIGHT` 0.3 |
| Boldness and candor | dare = boldness + 0.5 x outrage - fear; fear = power distance x listener standing x (1 - 0.5 x trust) | Morrison 2014 https://doi.org/10.1146/annurev-orgpsych-031413-091328; Detert and Edmondson 2011 https://doi.org/10.5465/amj.2011.61967925 | `OUTRAGE_PUSH`, `TRUST_RELIEF`, softness and guilt formulas |


## 2. How these join the traits already there, and where they must not double-count

| Existing | New | Rule that keeps them from double counting |
|---|---|---|
| honesty (trait) | candor | Honesty decides whether a pleasing lie is possible and whether it hurts him. It is not boldness. A bold liar and a timid honest man are different men. |
| stubbornness | boldness | Stubbornness is resistance to being persuaded. Boldness is willingness to speak up. A stubborn timid man keeps his view and keeps quiet. |
| trust (Axelrod ledger) | respect | Trust moves on cooperation outcomes. Respect moves on witnessed conduct and on the office. Trust enters fear once (eases it). Respect never enters fear. |
| culture power distance | authority weight | Power distance drives fear and formality only. It is not used in the moral derivation. The authority weight is derived from tightness and a little piety. |
| piety | sanctity | Piety feeds sanctity (70%) and a little authority; the "pious" speech marker also reads piety. That is a deliberate double use: one is what he holds sacred, the other is how openly he sounds devout. |

## 3. What the self-check measured

- Seeing wrongdoing lowers respect and leaves trust unchanged. A cooperative dealing raises trust and leaves respect unchanged. One man trusts the king and does not respect him; another respects the king and does not trust him.
- Two men who saw different things hold different views of the same king. Hearsay moves a view less than sight. A report from a distrusted teller counts for nothing. The tenth wrong moves the view less than the first. A wrong weighs 2.25x a right (exact).
- The same deeds are judged by his own values: a fairness-minded man and a loyalty-minded man reading the same record disagree about the same king.
- One man speaks to the king, a merchant and a beggar in three registers. The insolent man is insolent to the king he has judged and not to the merchant he respects. A respectful man's respect spreads over more than 0.3 across listeners. Across ten men, insolence toward one king spreads by more than 0.15.
- Same trust, different values, opposite things: an authority-minded man defends the tax, sincerely; a fairness-minded man calls it unjust.
- Four men, four candors: honest and bold says it plainly; honest and timid softens it or says the pleasing thing with guilt; a very timid honest man says the pleasing thing and knows it; the dishonest man says it with no guilt. A forced pleasing answer leaves an honest man with resentment toward the listener (dissonance, Festinger 1957; size authored).
- Taboo: an authority-minded man will not insult the king back, even in anger; a man with little regard for rank will.
- Moral weights rise with the traits and culture they derive from, and identical-trait people still differ (residual).

## 4. Known weaknesses

- The words do not yet show guilt or lying. Guilty, smooth and sincere pleasing answers read the same (see NOOR-BRAIN-LANGUAGE.md). The meaning carries the difference.
- A first version of the ledger let one report settle a view outright; the check "the tenth wrong moves less" caught it and `PRIOR_N` was added (authored).

## 5. Futility: the learned sense that speaking up is pointless

Sources: Hirschman 1970, Exit, Voice and Loyalty (https://www.hup.harvard.edu/books/9780674276604); Milliken, Morrison and Hewlin 2003 (https://onlinelibrary.wiley.com/doi/10.1111/1467-6486.00387), who report "it would make no difference" as a main reason people stay silent upward; Seligman and Maier 1967 (https://doi.org/10.1037/h0024514); Maier and Seligman 2016 (https://pmc.ncbi.nlm.nih.gov/articles/PMC4920136/), who show passivity is the default and what is learned is that control exists, so being heard again undoes it.

Mechanism (code: `futilityOf`, `learnVoice`, `futilityToward`, `candorOf`). Each man keeps, per listener, a count of times he spoke up and was heard (answered with a concession, promise, agreement, offer or thanks) and times he was brushed off (refused, insulted, threatened). Futility is ignored / (ignored + heard + 2). It lowers daring by 1.5 x futility. A share (0.3) carries to others above him. Counts fade 2% a month, so left alone, hope slowly returns. It is separate from fear: fear is expected punishment, futility is expected nothing.

Authored (design choice, not a measured result): prior 2, weight 1.5, spread 0.3, decay 0.98.

**Measured, and not what was hoped.** Asked for: a bold man ignored three times quieter than a timid man heard once. Run (`tests/noor-brain-voice-test.ts`): the bold man's daring goes 0.73, 0.38, 0.20, 0.10, 0.03, -0.02 over zero to five brush-offs. Three brush-offs cut it by about 85% but he still speaks plainly. He stops speaking plainly after five, and falls below the timid man heard once at the same point, five. Being heard again lowers futility (checked). Not tuned to hit three.

## 6. Respect fades unless refreshed

Hollander 1958 (https://doi.org/10.1037/h0042501) supports that standing is kept by being seen to act well, but no source gives a month-scale decay constant, so those numbers are authored. Each man has a freshness per person (1 = just refreshed). Respect = floor 0.2 + (respect - 0.2) x freshness. Each month freshness falls by exp(-(1 + 3 x violation)/12), where violation is how much of his own values (weighted by what he holds dear) the person has visibly broken. Refreshers: presence in a talk +0.10, a public word +0.15 (scaled by how many watched), a fair act (a kept promise) +0.25, a favour to someone he respects +0.20 x his respect for that person. Authored: floor, 12 months, 3, the four gains. Checked: a year without refreshing lowers respect but not below the floor; fresher decays faster after a violation; a fair act refreshes more than a public word and a public word more than presence; presence in a talk refreshes.

Where it overlaps: trust does not fade by this mechanism, and the conduct ledger itself is not erased. Only how much of the respect is currently felt.
