> **Correction, same day. This note presents as new something the series already knew, and that is wrong.** Two notes
> written earlier on 2026-12-11 measured exactly this: `NOBODY-DIES-IN-THE-SHADOW` recorded the same comparison (6,705
> and 15,343 against 803 and 1,458, the treasury, the wage, the inequality) and `DOES-THE-CONCENTRATION-STORY-SURVIVE-DEATH`
> measured what it does to the concentration numbers, and the choice is item 10 on `OPEN-DECISIONS.md`, "Does the shadow
> kill its own people?". `THERE-IS-A-HUNDRED-AND-FIFTY-YEAR-OLD-IN-THE-KINGDOM` and `THE-BIRTH-RATE-IS-NORMAL-NOBODY-DIES`
> say it again from the age structure and the birth rate. What is actually new here is narrower: fifteen notes written
> after those two report population-scale numbers without saying which kingdom they came from, and this note's own
> arithmetic was checked against the model's source rather than taken on from the earlier note. The rest of this note
> stands as a re-measurement, not as a discovery.

# Nobody dies until the game kills them

**This is a correction to the whole series.** Every number measured so far was measured on a kingdom where nobody dies,
and that was not a choice I made: it is the model's default, and my harness has no game to supply the deaths.

## The seam

`Economy.ts` sets `mortality: options?.mortality ?? 'game'`, with the comment "one death model, and the game owns it".
In `game` mode the year's death draw is skipped entirely: no probability is computed, no draw is made, and
`deaths_from_layer` is recorded as zero on purpose. The model's own mortality only runs when a run asks for
`mortality: 'layer'`, which parity runs do and my live runs did not.

So the kingdom I have been measuring grows without a single death. Its oldest man at year 120 is a hundred and fifty one
years old.

**My own error on the way to this.** My first comparison of the two settings passed the option in the wrong argument and
came back with two identical runs. The setting was silently ignored. I only caught it because identical output from a
change that should move a population is not a result.

## What the two settings give

Both runs identical in everything except who kills, seeds 5 and 13, years 60 and 120, arrays checked against the roster
before reading.

| | seed 5, deaths off | seed 5, model's own mortality | seed 13, deaths off | seed 13, model's own mortality |
|---|---|---|---|---|
| people at year 60 | 419 | 145 | 849 | 223 |
| people at year 120 | 6,705 | 803 | 15,343 | 1,458 |
| firms at year 120 | 108 | 13 | 444 | 24 |
| oldest person at year 120 | 151 | 92 | 148 | 93 |
| inequality of wealth at year 120 | 0.423 | 0.363 | 0.402 | 0.327 |
| share held by the rich class at year 120 | 0.494 | 0.210 | 0.387 | 0.146 |
| crown's purse at year 120 | 748 | 55 | 846 | 100 |
| town wage at year 120 | 3.042 | 1.882 | 2.343 | 1.520 |

**The kingdom with deaths is between a fifth and a tenth the size of the kingdom without them, and its rich class is
half the size.** The difference is not a rounding: eight times fewer people on seed 5, ten times fewer on seed 13.

## What this means for the earlier notes

The mechanism findings stand, because they were about how a rule behaves, not how big a number is:

- a lever that reads an empty array does nothing whatever the population is;
- the migration gate needs a town wage above the farm wage times 1.35, and that is arithmetic;
- a workshop needs a town address, and the destitute are rural;
- the farms need thousands of hands and the landless rural adults number in the tens;
- the person-only household is a household of one.

The magnitude findings have to be re-read as belonging to a kingdom that never dies: every population figure, every
firm count, every treasury figure, every wage, every inequality number in the series so far. On the two seeds I ran,
mortality changes all of them by a factor of two to ten.

## What to do about it

The honest position is that neither setting is "the model". The model as the game will use it has the game's deaths,
which the game supplies through its own layer and which I cannot see from here. Until that seam is wired to the game,
every measurement in this series should say which setting it was taken on, and the two settings should be reported side
by side for anything that matters.

I have taken the model's own mortality as the better stand-in from here on, because it is the only death the model can
show by itself, and I will say so on each number.

Nothing in the working copy was changed and nothing was tuned.
