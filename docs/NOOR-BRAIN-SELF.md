# A character who knows himself: dispositions, a dream, his own tasks, and the memory he likes to bring up

NEW FILE `src/ai/noor-brain/Self.ts`, test `tests/noor-brain-self-test.ts`, nothing else changed.

This layer answers a question the others could not: who is this man when nothing is being asked of him. Everything before this measured what he does with a situation. This measures what he carries into it.

## What he has

**Six dispositions, 0..1, seeded per person, fixed for life.** How afraid he gets, how much a gain pulls him, how firmly he holds to people and promises, how much being above others matters, how long he will wait, how fast he goes from calm to hot. Three are derived from the traits the game already gives a person (greed from generosity, loyalty from honesty and piety, pride from ambition) and three are new, because the existing record has no axis for fear, patience or anger. A seeded personal residual of at most 0.15 moves each one, so two men with the same traits are still not the same man.

**A dream.** One want for himself that no one asked for and no transaction covers: land of his own, a shop, learning, a name people respect, a household, a pilgrimage, health. It is drawn once from his state (his wealth against his ambition, his age, his piety, his greed) and his seed, and it does not change from month to month. It has a target where a target means something, and a progress figure.

**His own tasks.** The steps of the dream, each with a state: meant, doing, done. Carried, not listed. Nothing shows them to the player, and nothing punishes him for leaving one undone.

**The memory he likes to bring up.** Not a new store: a choice over the episodes he already holds, in the memory layer that already exists, among those he is allowed to raise with this listener and that this listener is actually part of. The heaviest one wins, with a bonus when the listener was in it.

## How it reaches a decision and a sentence

- `decide(dispositions, situation)` weighs five things he can do about a demand (refuse, ask for time, agree, plead, warn). Each weight is a disposition meeting the situation: pressure against patience, gain against greed, insult against anger and pride, risk against fear. A patient man under pressure asks for time; a hasty one with the same everything refuses.
- `stanceFor(dispositions, base, listenerStanding, trust)` is what speech reads. Fear is a product, never a replacement: how afraid he gets, times how frightening this listener already is to him (the existing fear calculation from the power gap, the listener's standing and his trust). Patience calms the hurry he speaks with; anger sharpens it. Closeness and rank pass through untouched, so the length and register rules already in place keep working.
- `idleSubject(dream, lastTold, month)` gives him something to bring up when there is nothing to answer: his dream, unless he has said it to this man in the last half year.

## What was measured

The test runs 24 checks, all passing. The ones that matter:

- the same man gets the same dispositions every time, and two men with identical traits get different ones;
- a patient man and a hasty man, identical in everything else, decide differently, and specifically the patient one asks for time while the hasty one refuses;
- they also speak differently: 33 of 40 identical situations give different lines, and the patient one says more (8.2 words against 7.7), not less;
- a timid man is more afraid than a bold one before the same lord (0.22 against 0.08), and the same timid man is calmer before someone below him (0.18 against 0.22): the disposition scales the situation instead of replacing it;
- the memory he brings up is one he is allowed to raise, is the heaviest of those, and is never a story about what he did to a third person who is not in the room;
- nothing in this layer writes to the person it reads, and no money moves anywhere.

Across 400 people seeded from the same world seed: fear 0.50, greed 0.51, loyalty 0.51, pride 0.50, patience 0.55, anger 0.43 on average, all seven dreams appearing (faith 53, trade 81, learning 62, health 27, land 66, household 71, standing 40), and flipping only patience changes the decision in 963 of 1,600 situations. That is the answer to the question Ahmed set: patience is visible in what the man does, not only in how long he talks.

## What is authored and what is learned

Authored, and named as such: the seven kinds of dream, the weights that decide which one a man carries, the five weights in `decide`, the shape of the three steps, the six-month rule for repeating a dream. Nothing here is learned from text, because there is no text to learn a man's private hopes from. What is *not* authored is which man gets what: that comes from his traits, his state and his seed.

## Where it hooks in

- `decide` replaces the direct choice of an act where a demand is answered: stack-only until wired (nothing imports this file yet).
- `stanceFor` sits between the situation and the speech call, at the point where a stance is built for the line: stack-only until wired.
- `preferredMemory` and `idleSubject` feed the choice of subject when the conversation has nothing to answer: stack-only until wired.
- Nothing here is main-valid yet. Every hook is a call from an existing dialogue step, which the owner's rule does not let me edit; the file is written so that wiring is one line at each point.

## What it does not do yet, said plainly

- It is not wired into the running game. The numbers above are from the layer's own test and a 400-person sweep, not from a played session.
- Dreams do not yet become objectives. The objective system's law is that no objective exists without a cause, and a dream has none; the bridge is a step of the dream becoming possible, and that bridge is the next layer.
- The dispositions are fixed for life. Nothing in a man's life yet changes them, which is the honest limit of a first version.
