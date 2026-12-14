**Kingdom: competitive** (a private shop trades against the crown's cafe). Crown-revenue figures here would read very differently in a kingdom where the crown's own business works; see `WHICH-KINGDOM-EVERY-NUMBER-CAME-FROM.md`.

# CORRECTION, same hour: the daily pay path, and the recorded 59.7 does not reproduce

Two things measured after this note was first written, both of which change what it says. The numbers below stand as
measured; what follows corrects the reading.

**1. The daily pay path gives 40.8, not 36.7.** This note used the monthly harness. The game's own pay path is daily
settlement (`sandbox-tests/chain5-trading-kingdom-daily.ts`, the harness the round-eight report names for the honest
counter). On it, the six certification seeds settle at **40.8%**: 22.2, 66.7, 28.6, 33.3, 41.1, 52.8, one seed in the
band. So the monthly harness understates the settled share by about four points and the shape is the same.

**2. The recorded 59.7 does not reproduce today, and it is not my work that moved it.** The Dec-7 seed set
(4242, 777, 13, 17, 5, 20261205) run today on that same harness gives **37.1%** (33.3, 50, 25.6, 20, 38.1, 55.6). Run at
`e48e732`, the baseline that predates this session's two economy changes, it also gives 37.1. Run at `ebf15c0`, the Dec-7
commit that recorded 59.7, the same harness and seeds give 53.4 and the construction is visibly different: no private
shop sales at all (0 against 720 today) and no shop share taken (574 gold of crown takings against 2,796). So the Dec-7
figure came from a trading kingdom that was not building the shop this harness builds now. **59.7 and today's 37 are not
the same measurement, and the honest counter's reading today is 37 to 41, not 59.7.**

What that does to the band: the gap is 25 to 30 points, not 30 to 40, and it is a gap against a historical reference
from a dying kingdom rather than against a live figure. The band is not what this model should be measured on from here;
today's 37 to 41 on the honest counter is the number to hold, and any future run is compared to that.

**3. The recorded 59.7 has no reproducible command in the repo.** The committed daily harness has two switches only:
monthly pay, and `daily` (the crown's own day-by-day settlement). It always builds the shop and the share. So its `daily`
switch is the doc's "duty + DAILY wages" side, the side that recorded 59.7. Run at the commit that recorded it
(`ebf15c0`), that switch gives 53.4 and, in that build, the shop sells nothing at all: 0 private shop sales, 0 food
revenue, 100 gold of crown takings. Run today it gives 37.1 with the shop trading 720 gold. So the four sides in the
Dec-7 document came from a modified copy that was not committed, and the 59.7 cannot be reproduced from what is in the
repo at any commit I tried. The nearest reproducible figures on the committed harness are 53.4 at Dec 7 and 37.1 today.

That matters for how the record is read, not for what the model does: the 59.7 was a real run of something, but the
something is not in the repo, and a number nobody can re-run should not be the reference a band is judged against.

Nothing was tuned. The monthly harness's one honest limit is worth stating plainly: it pays at month boundaries and counts
only money that arrived, so it can express arrears only as absence, never as a promise. The daily harness settles through
the game's own engine, so it can. Use the daily one for anything about his band.

# Round eight measured again: the band is nowhere near

His round eight, as he set it: recurring crown revenue, a share of the shop, measured on six seeds across thirty-six months
with wages paid only, until poverty settles in a band he named of sixty-six to seventy-two percent. This is that
measurement, run today on the harness the round-eight report itself names
(`sandbox-tests/chain5-trading-kingdom.ts`, `36 wages`), on the six certification seeds and then on thirty.

## Where it lands

| side | six seeds, settled | thirty seeds, settled | in his band |
|---|---|---|---|
| crown wages paid, share of the shop taken | **36.7%** | **31.0%** | **1 of 6, then 0 of 30** |
| share of the shop taken, no crown wages | 100% | 100% | 0 of 6, 0 of 30 |

Per seed with wages, six seeds: 22.2, 66.7, 28.6, 33.3, 31.7, 37.6. One seed (42) sits inside his band, and it is the one
that kept the most adults, nine.

The crown's takings over the thirty-six months: 2,841.7 gold with wages paid and 1,113.5 without, on the six seeds. The
wage circuit is what makes the shop worth taxing, which is the round-eight report's own finding, reproduced.

## How far it is from the band, and what that means

**The model lands thirty to forty points below the band with wages paid, and the band sits between the two sides**: no
wages leaves everybody poor at 100%, wages paid leaves a third to a half poor, and his band of 66 to 72 percent is in
between, where this harness has no side.

Three readings are possible and none of them is a reason to tune anything:

1. **The band came from a different scale.** It was set on a kingdom with wages that exist but are small or partial, which
   is neither of these two sides; the harness only runs "no wages" and "wages", not "a wage the crown can barely afford".
2. **The model is missing something large** that would keep two thirds of people poor even when wages are paid: the
   candidates are a rent on the ground, a price of food that outruns the wage, or a crown wage so small against a family's
   need that it barely moves the line.
3. **The line itself has moved.** Poverty here is the game's own line: the larger of one month of living and sixty percent
   of the kingdom's median monthly income. If the median has risen with the wage, the line rises with it and the share
   should not fall as far as it does; the fact that it falls to 31% says the distribution, not the line, is doing the work.

Nothing was tuned to move any of these numbers, and the harness, the line and the seeds are named so the run can be
repeated.

## What is honest about it

- **The kingdom is a construction, not a played save**: a privately owned food shop and a crown cafe on empty ground, one
  adult seated in each, shelves stocked, forty gold each at the start. The round-eight report says the same, and the same
  limit applies.
- **The band is his, and it is not a defect to fail it.** A gap of thirty points on thirty seeds is a fact about the model
  or about the band, and which one it is cannot be settled by moving a number.
- **Thirty seeds is enough to say "not in the band" and not enough to say where the band should be.**
