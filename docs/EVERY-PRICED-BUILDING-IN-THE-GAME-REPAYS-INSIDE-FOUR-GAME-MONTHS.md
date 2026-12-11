# Every priced building in the game repays its build inside four game months

Computed 2026-12-12 on the same arithmetic as the farm and bakery notes: the game's constants, a three thousand six
hundred tick game day, base bourse prices, and every wage paid.

The arithmetic is in `scripts/arithmetic/building-payback.ts`.

## All twenty-five of them, fastest first

|---|---|---|---|---|---|---|---|---|
| well | 20.1 | 0 | 28800 | 3456 | 0 | 0 | 3456 | 2.1 days |
| flax farm | 35.1 | 2 | 17280 | 6221 | 691 | 240 | 5290 | 2.4 days |
| cotton farm | 35.1 | 2 | 14400 | 6048 | 576 | 240 | 5232 | 2.4 days |
| forest | 20.0 | 1 | 17280 | 2765 | 0 | 120 | 2645 | 2.7 days |
| wheat farm | 30.1 | 2 | 14400 | 3888 | 576 | 240 | 3072 | 3.5 days |
| farm | 30.1 | 2 | 14400 | 3888 | 576 | 240 | 3072 | 3.5 days |
| sea | 40.0 | 2 | 21600 | 4320 | 0 | 288 | 4032 | 3.6 days |
| bakery | 70.4 | 1 | 21600 | 8640 | 3888 | 144 | 4608 | 5.5 days |
| orchard | 55.1 | 2 | 8640 | 3629 | 0 | 240 | 3389 | 5.9 days |
| quarry | 50.2 | 2 | 12960 | 3110 | 0 | 288 | 2822 | 6.4 days |
| pasture | 45.1 | 2 | 10800 | 3456 | 972 | 240 | 2244 | 7.2 days |
| iron mine | 110.2 | 3 | 9257 | 3703 | 0 | 504 | 3199 | 12.4 days |
| mill | 60.4 | 1 | 17280 | 4838 | 3110 | 144 | 1584 | 13.7 days |
| copper mine | 130.2 | 3 | 8640 | 3456 | 0 | 504 | 2952 | 15.9 days |
| tannery | 80.2 | 1 | 14400 | 4032 | 2304 | 144 | 1584 | 18.2 days |
| gem mine | 300.3 | 2 | 4985 | 5982 | 0 | 360 | 5622 | 19.2 days |
| gold mine | 220.3 | 3 | 6480 | 3888 | 0 | 540 | 3348 | 23.7 days |
| shoe workshop | 110.5 | 1 | 14400 | 5760 | 4032 | 144 | 1584 | 25.1 days |
| oil well | 180.2 | 2 | 7200 | 2880 | 0 | 360 | 2520 | 25.7 days |
| blacksmith | 130.5 | 2 | 10800 | 4320 | 2160 | 336 | 1824 | 25.8 days |
| weaver | 55.2 | 1 | 17280 | 5530 | 4838 | 144 | 547 | 36.3 days |
| jeweler | 200.3 | 1 | 5400 | 11880 | 9720 | 180 | 1980 | 36.4 days |
| clothing factory | 110.5 | 1 | 14400 | 5760 | 4608 | 144 | 1008 | 39.5 days |
| carpenter | 90.2 | 1 | 12960 | 2592 | 2074 | 144 | 374 | 86.7 days |
| workshop | 160.6 | 3 | 8640 | 3456 | 2419 | 504 | 533 | 108.5 days |
--- WAGE SHARE TABLE ---
| building | surplus a year | wage bill a year | the wage as a share |
|---|---|---|---|
| well | 3456 | 0 | 0.0% |
| bakery | 4752 | 144 | 3.0% |
| flax farm | 5530 | 240 | 4.3% |
| forest | 2765 | 120 | 4.3% |
| cotton farm | 5472 | 240 | 4.4% |
| gem mine | 5982 | 360 | 6.0% |
| orchard | 3629 | 240 | 6.6% |
| sea | 4320 | 288 | 6.7% |
| wheat farm | 3312 | 240 | 7.2% |
| farm | 3312 | 240 | 7.2% |
| shoe workshop | 1728 | 144 | 8.3% |
| jeweler | 2160 | 180 | 8.3% |
| mill | 1728 | 144 | 8.3% |
| tannery | 1728 | 144 | 8.3% |
| quarry | 3110 | 288 | 9.3% |
| pasture | 2484 | 240 | 9.7% |
| clothing factory | 1152 | 144 | 12.5% |
| oil well | 2880 | 360 | 12.5% |
| iron mine | 3703 | 504 | 13.6% |
| gold mine | 3888 | 540 | 13.9% |
| copper mine | 3456 | 504 | 14.6% |
| blacksmith | 2160 | 336 | 15.6% |
| weaver | 691 | 144 | 20.8% |
| carpenter | 518 | 144 | 27.8% |
| workshop | 1037 | 504 | 48.6% |
--- counts ---
n 25 under 30 days 20 under 120 25
capital 2371 kept/yr 68520 takings 117497 inputs 42545 wages 6432

Two more buildings produce goods the bourse does not price (the cafe's drink and the restaurant's meal), so their
takings are set at the till rather than by a bourse price. This arithmetic cannot measure them; they are unmeasured
here, not unprofitable.

## What it says

**There is no ordinary asset in the game.** Twenty of the twenty-five repay inside thirty game days and all
twenty-five inside a hundred and ten. The slowest is the game's own workshop, a hundred and sixty gold with three hands
at fourteen a month, and even that repays in a hundred and eight days: a third of a game year.

**The slow ones are slow for one reason: a thin margin per batch.** The carpenter keeps 374 gold a year on a ninety
gold build because tools sell for twenty silver and the wood in them costs sixteen; the weaver keeps 547 on a fifty-five
gold build because cloth is sixteen silver against fourteen of cotton. The fast ones either need no input (the well, the
forest, the quarry) or make a wide margin on a cheap input (the bakery, the jeweller).

**Nothing in the table is a loss.** Every building that produces a priced good pays for itself, so a player who builds
anything at all cannot lose money by building.

## What it means for the wiring

The model's farm repays in ten and a half years and its workshop loses twenty-two percent. **The game's slowest
building repays in a third of a game year, thirty-five times faster than the model's farm, and the game's fastest in
two days, eighteen hundred times faster.** There is no single number that closes that gap: it is the calendar (see the note on the game's calendar
being the mint), and it is the same decision as the farm's output, one level up.

Nothing in the working copy was changed and nothing was tuned.
