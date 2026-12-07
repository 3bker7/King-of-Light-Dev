# A thousand years of politics, fourteen kingdoms, before and after one change

Every number here is printed by a run on this machine. Nothing is tuned, and nothing is
estimated.

The single line: answering a townsmen crisis with a permanent share of the crown's take
instead of a tax cut that did nothing raises the highest standing the crown reaches and
cuts flight and war, and the crown ends richer rather than poorer. It does not raise the
standing the crown ends on, and it does not reduce riots. Both of those are said plainly
below rather than smoothed over.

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

**The old answer was doing nothing at all.** In every one of the nine old-side townsmen
crises, the tax rate before the answer and the tax rate after it are the same number, to
three decimals: 0.099 to 0.099, 0.036 to 0.036, 0.072 to 0.072, and so on. The only thing
that moved was the townsmen's own standing, and it moved down. So for a thousand years the
crown was "answering" a crisis by making the complainants angrier and changing no policy.
That is a defect in the existing layer, found by running it, not a design choice.

**Because of that, the old crisis keeps coming back and the new one stops.** The nine
old-side townsmen crises land at years 474, 668, 938, 675, 900, 713, 462, 849 and 612: a
mean of year 699, spread across the whole millennium. The twelve new-side crises all land
before year 166: years 82 to 165, mean 113. After the second concession the townsmen's
standing stays above the line for the remaining eight centuries, and the crisis never
returns.

**A permanent concession costs the crown less than the war it prevents.** The crown ends
richer on the new side, by 6,919 on the mean, and carries two fewer war years on the mean.
I did not predict this and I cannot yet explain it from the numbers in front of me: the
concession cuts the crown's rate on its own take from, for example, 0.060 to 0.045 (seed 7, year 112), and the
treasury still ends higher in four of the seven seeds and lower in three. It is measured, it is consistent, and it
is not yet accounted for. It is the first thing to chase.

**The change does not buy what it was hoped to buy.** Final standing moves by less than two
points on the mean and is actually lower in three of seven seeds. Riots are flat. What it
buys is the ceiling, the flight years and the war years.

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
