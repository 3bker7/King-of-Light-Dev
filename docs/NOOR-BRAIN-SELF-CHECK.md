# The self-knowledge layer, checked against the design material (D06)

The design material's section on a character who knows himself was written after this layer was built. So it was used as a check, not
as a brief: read it, compare it to what shipped, and record where they agree, where they differ, and what the difference costs.

## Where they agree

1. Six dispositions, and the same six: fear, greed, loyalty, pride, patience, temper (the layer calls the last one anger).
2. Traits are stable, seeded per person, and reproducible for the same person and seed.
3. A private hope is not an urgent objective, it belongs to the character alone, and ownership does not transfer. The layer's dream is
   that hope.
4. Personal tasks carry three states: meant, doing, done. Same three, same order, in the layer's agenda.
5. The preferred memory is a choice among memories the character already holds, not a new store, and it is a candidate for speech and
   not a line that gets spoken.
6. The self-model enters before the action is chosen, not after.
7. Nothing in the layer bypasses the existing gates, and the register stays with the register layer.
8. Money does not move in this layer at all.

## Where they differ, and what it costs

| design material | the layer | cost of the difference |
|---|---|---|
| traits on a 0–100 scale | 0..1 | none; the same thing in different units |
| traits seeded from family 0.20, experience 0.30, history 0.50 | three traits derived from the traits that already exist, three drawn from a personal residual of at most 0.15, and no prior from family or history | the layer has no family inheritance and no history prior; two men from the same house are not made similar by it |
| traits updated by recorded events, at most 5 points each | traits fixed for life | a man cannot become more patient through what happens to him. This is a real gap, and it is the one worth closing next: it needs an event log with a reason and an author per change |
| up to three hopes, each with strength, urgency and feasibility | one dream, with a target and progress | no two wants competing inside one man |
| hope may move a decision by up to 15 points | the dream does not enter the decision at all; it reaches speech only | the dream changes what he brings up, never what he does. The owner asked for both |
| goals may move a decision by up to 25 points | the agenda does not enter the decision | as above |
| decision score is a sum of base, traits, hope, goal, relationship and memory, with a cap on each | five acts, each scored from the dispositions and the situation only | the layer's decision is narrower: it has no base utility and no relationship term, because those are owned elsewhere |
| named dialogue signals (fear, gain, loyalty, pride, patience, anger, goal state, memory reference) | the act and the state are passed; the act carries the decision, the state carries fear, urgency and need | no goal state and no memory reference reach the line intent as fields |
| a memory returns by a probability per decision, with a cooldown | the heaviest memory he may raise with this listener and that the listener was part of, with a small decay for age | the layer's rule is stricter (the listener must be in the story) and is not probabilistic |

## Two faults the check found, and what was done

**Loyalty decided nothing.** Counterfactual runs over 2,000 drawn situations: fear changed the decision 1,113 times between a low and a
high value, patience 1,264, anger 743, pride 663, greed 350, and loyalty 0. It only stretched how much a man said, never what he did.
The design material's own line is "loyalty should favour protecting an ally, not force it", which needs the situation to say whether
someone he has taken on is in it. The situation now carries that, and loyalty is a term in agreeing and in warning. Measured after: 875
of 2,000 decisions change between a low and a high loyalty when an ally is in it, and 0 of 2,000 when nobody is. Silent where it should
be silent, loud where it should be loud.

**One act won by counting.** Refusing carried three terms and asking carried two, so the sum handed refusing most situations: the
neutral man refused 1,208 of 2,000 and asked in 17. An act with more terms is not a better fit, so each act is now scored by the mean
of its terms. Measured after: refusing 592, pleading 824, agreeing 223, asking 202, warning 159. No act takes more than half.

Both changes are in the layer's own file and its own test, which is now 27 checks. The decision distribution moved for every state, so
any number recorded before this change about what a character decides is superseded.

## Still open

- Trait drift from events, and with it the family and history priors. Needs an event log with a reason and an author per change.
- The dream and the agenda entering the decision. This is the largest remaining gap against the owner's requirement that all of it
  feeds both decisions and speech.
- Named signals from the decision to the line intent, so a line can say why it says what it says.
