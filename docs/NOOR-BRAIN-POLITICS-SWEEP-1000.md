# A thousand years of politics, fourteen kingdoms, before and after one change

Every number here is printed by a run on this machine. Nothing is tuned, and nothing is
estimated.

The single line: answering a townsmen crisis with a permanent share of the crown's own take
raises the highest standing the crown reaches and cuts flight and war. It does not raise the
standing the crown ends on, it does not reduce riots, and the crown holding more money at
the end is not explained yet and is chased, and left open, at the end of this document.

## What was run

Fourteen kingdoms: seven seeds, each run twice, one thousand years each.

    seeds 7, 13, 17, 5, 777, 4242, 20261205

The two sides are the same runner, the same machine, the same seed, and the same world
rules (price free, ground rules on, fallow worked at 0.015). They differ in exactly one
thing: what the crown does when the townsmen raise a crisis.

  * old side: the crown halves the base tax rate, which is the answer the game's politics
    layer already had.
  * new side: the crown gives up a permanent share of its own take, 25 per cent at the
    first crisis and 50 per cent at the second, and that share never comes back.

## Proof the two sides really are the same run until that moment

For every seed the two logs are identical, value by value, up to the year of the first
townsmen crisis, and the first difference appears in that year:

    seed 7      year 113      seed 5        year 102
    seed 13     year 119      seed 777      year 92
    seed 17     year 115      seed 4242     year 83
    seed 20261205  year 613

The lowest standing each kingdom reaches is identical on both sides in all seven seeds
(0.320, 0.175, 0.212, 0.246, 0.187, 0.322, 0.335), which could not happen if the runs
had drifted apart earlier.

## The table, per kingdom, at year one thousand

    seed      side   people   standing final   lowest  highest   treasury   riot  flight  voice  war years
    7          old    87052       0.604        0.320   0.697      9169      545    312    120      4
    7          new    95261       0.701        0.320   0.705      5199      545    307    125      4
    13         old   116133       0.553        0.175   0.692     12895      425    341    203     15
    13         new   105937       0.597        0.175   0.710     12801      378    257    325     15
    17         old    97915       0.707        0.212   0.707      3667      383    262    336     13
    17         new    96168       0.706        0.212   0.749      8044      416    215    347     12
    5          old   102563       0.674        0.246   0.717      6505      226    196    561     11
    5          new   101991       0.697        0.246   0.740      5252      291    191    504     11
    777        old   104284       0.537        0.187   0.728     11157      224    280    485      9
    777        new    97400       0.569        0.187   0.750     29581      242    231    512      9
    4242       old    95433       0.583        0.322   0.719     14913      570    343     82     26
    4242       new   107917       0.536        0.322   0.731     27818      535    299    160     13
    20261205   old   118041       0.441        0.335   0.739     15401      480    305    174      6
    20261205   new   115527       0.426        0.335   0.726     33444      486    334    139      6

"standing" is the people's opinion of the crown, "lowest" and "highest" are its floor and
ceiling across the thousand years, "war years" counts years the crown carried a war cost,
"riot", "flight" and "voice" count the years each channel fired.

Means over the seven seeds:

    people            103,060  ->  102,886     -174
    standing, final      0.586 ->    0.605    +0.019
    standing, highest    0.714 ->    0.730    +0.016
    years below 0.45       174 ->      157      -17
    treasury end        10,529  ->   17,448   +6,919
    riot years           408   ->     413       +6
    flight years         291   ->     262      -29
    voice years          280   ->     302      +22
    war years             12.0 ->     10.0      -2.0
    tribute demanded      78.4 ->     73.4      -5.0

## What the run found, in plain words

**The old answer takes effect a year late, and my first reading of it was wrong.** The
crisis line in the log prints the tax rate the kingdom actually charges, before the answer
and after it, and in all nine old-side crises those two numbers are identical (0.099 to
0.099, 0.036 to 0.036, 0.072 to 0.072). I first read that as the answer doing nothing. It is
not. The answer writes the kingdom's base rate, and the rate the kingdom actually charges is
that base times the ruler's own take, which is set at the start of the next year. Read one
year later, the charge has halved and stays halved: seed 7, year 474, 0.099 in the crisis
year and 0.049 in the year after, still 0.049 ten years on; the same at seed 17 year 675,
seed 4242 year 462, and every other old-side crisis.

So the defect is in my log line, not in the game's answer: the log should read the charge
one year on, and this document's earlier claim that the answer changed nothing was wrong.
What is true is narrower, and it is why the crisis comes back: the relief arrives a year
after the townsmen have already been counted as aggrieved, and the ruler's own take keeps
growing afterwards, so the charge climbs again. The old-side crises therefore recur across
the whole millennium while the new-side ones do not.

**The old crisis keeps coming back and the new one stops.** The nine old-side townsmen
crises land at years 474, 668, 938, 675, 900, 713, 462, 849 and 612: a mean of year 699,
spread across the whole millennium. The twelve new-side crises all land before year 166:
years 82 to 165, mean 113. After the second concession no further townsmen crisis fires in
the remaining eight centuries, and the townsmen's political standing never returns to the
level it was at when they rose: its lowest value after year 200 is 0.44 to 0.65 across the
seven kingdoms, against 0.26 to 0.45 at the crises.

**The crown holding more money is real but not explained, and it is not the crisis.** Chased
below; the short version is that the difference does not appear when the crisis is answered
and does not appear for a century or two afterwards, so it is not a price the crown avoids
paying. It emerges late.

**The change does not buy what it was hoped to buy.** Final standing moves by less than two
points on the mean and is actually lower in three of seven seeds. Riots are flat. What it
buys is the ceiling, the flight years and the war years.

## Chasing the crown's money

The difference is real enough to need an answer: over the years 501 to 1000 the new side's
treasury is higher than the old side's in 2,338 of 3,500 paired years (67 per cent), and the
mean gap is positive in all seven kingdoms, +3,298 gold.

Two explanations were put up and both fail on the evidence.

**That the concession changes what the crisis costs the crown, so it never pays the old
price.** It does not, because neither answer costs gold. The old answer spends nothing and
halves a rate; the concession spends nothing and gives up a share of a rate. And the money
in the treasury is not what the crisis touches: at the old side's crises the treasury holds
between 4,078 and 35,795, and at the new side's between 0 and 189, so if the crisis were
spending money the two sides would part company in the crisis year. They do not.

**That a kingdom which avoids its later crises keeps the years it would have spent
recovering.** The new side has no later crises to recover from, so those years do not exist
to be kept, but the size is wrong by an order of magnitude: the new side spends 17 fewer
years below the 0.45 line on the mean, and 3,298 gold does not fall out of 17 years.

What the logs actually show is when the gap opens. Measured from the first crisis year, the
gap between the two treasuries, in gold:

    seed  crisis   at crisis  +10   +50   +100   +200    +400
    7     112          0        0     0     +133   +503  +19,473
    13    118          0        0     0      0      0      0
    17    114          0        0     0      0      0      0
    5     101          0        0     0      0      0     +794
    777   91           0        0     0      0      0      0
    4242  82           0        0     0      0      0    +8,389
    20261205 613   +1,403   +57  +5,874 +7,262 +4,256   (no new-side crisis at all; the old
                                                        side had one the new side never had)

For six kingdoms out of seven the two treasuries are the same to the gold for the first
century and more after the crisis. The gap opens in the late centuries, and by then the two
kingdoms are different places: their populations differ by up to 21,000 people in one
direction and 17,000 in the other. That is divergence, not a price.

So the honest state of it: the two histories separate at the crisis and then amplify
differently, and the new side more often ends up holding more money.

### The account, and what it names

The log only carries the purse, so I built an account that records every money movement the
world makes, by cause, year by year (it wraps the world's own payment call from outside; no
game file is touched). Run for seed 7 on both sides to year 600, the account says this.

Cumulative to year 600, in gold:

    side    tax collected   relief paid   land permits   net into the crown
    old         861,836       160,299        39,619          741,157
    new       1,124,319       256,097        51,107          919,329

    purse at year 600: old 7,373, new 11,308

Two things follow. First, the term that carries the difference is tax: the new side collects
262,483 more over six centuries. It also pays 95,798 more relief, so the net is +178,172.
Second, the purse does not grow by that much because relief is a share of the purse itself,
taken every year, so the purse settles at a level set by the yearly surplus rather than by
the total: a surplus of roughly 890 a year more settles about 2,500 to 3,500 higher, which
is the size of the gap actually seen.

Why does the new side collect more tax? Not because its rate is lower. At year 400 the old
side charges double (0.084 against 0.042) and still collects more (3,159 against 2,739), so
there is no simple "charge less, collect more" rule here. The difference is the taxable base.
At year 500 the two sides charge the same rate, 0.049, and the new side collects 6,819
against the old side's 2,461, nearly three times as much. By then the two kingdoms are not
the same place: the new side's landless share is 46 per cent against the old side's 16.

So the account rules out both explanations and names the term, and it also shows that the
term itself differs because the kingdoms diverged. The concession is what starts the
divergence, and the divergence is what makes the tax base different eight hundred years
later. I am not going to dress that up as a mechanism for the concession making the crown
richer; what is established is that the difference is in tax collected, that it comes from a
different tax base, and that the tax base differs because the two histories are different
places by then.

### The second seed, and why the effect is latent

The same account on seed 4242, to year 600, gives the same answer with bigger numbers:

    side    tax collected   relief paid   land permits   net into the crown   purse at 600
    old         869,584       306,703        43,099          605,980              20,688
    new       1,223,682       510,518        43,257          756,421              28,880

Tax again carries it, +354,098 over six centuries, with relief +203,815 the other way.

And this seed shows something the first could not, because its crisis came at year 82 and the
kingdom still behaved exactly as the old side for three hundred years afterwards. At year 200
the two sides charge 0.099 and 0.049 and collect the same tax, to a tenth of a gold: 267.1
both. At year 400 they charge 0.084 and 0.042 and again collect the same, 2,872.7 both, with
the same people to the man and the same land share. Halving the rate changed nothing at all
for four centuries.

That is the shape of a tax that is capped by what households hold rather than by the rate.
The kingdom's own rule takes the smaller of the rate's share of taxable income and the cash
the household actually has, so while households are poor the rate is not the binding number
and a concession on it is a no-op. The two histories only part company when the kingdom is
rich enough for the rate to start binding: by year 500 the new side collects 6,644 against
the old side's 2,018, holds 110,589 people against 94,083, and is 27 per cent landless
against 13.

So the concession does not buy the crown anything early, and it does not cost it anything
early either. It sits latent for centuries and then, once the tax stops being cash-capped,
it is the difference in the base, not the rate, that decides who collects more. That is what
the two accounts show, on two seeds, and it is as far as the evidence goes: nothing here
says the crown is richer *because* of the concession, only that the two histories diverge
once the cap stops binding, and that the divergence lands in tax first.

## What is not measured here

  * The concession is permanent and one-way. Nothing in the run tests buying it back, and
    the model has no route to do so.
  * The new-side crisis only ever fires with the cause "obligations" and only while a
    neighbour demand is being paid. Whether that is the mechanism working or the mechanism
    being narrow is not settled by this run.
  * One seed (20261205) raised no townsmen crisis at all on the new side, so its two rows
    differ only through the magnates crisis. It is in the table as it came out.
  * Only seven seeds. One kingdom's worth of difference in either direction is noise.

## How it was run

    sandbox-tests/politics-old-side.ts     the old answer
    sandbox-tests/politics-new-side.ts     the standing concession
    sandbox-tests/politics-sweep.sh        drives every kingdom toward year 1000

Each runner stops itself at 110 seconds and saves where it stopped, so a sitting that runs
out of time never repeats years. A kingdom at year 700 carries about a hundred thousand
simulated people and costs roughly a second a year, which is why fourteen kingdoms of a
thousand years took several hours of computing rather than minutes.
