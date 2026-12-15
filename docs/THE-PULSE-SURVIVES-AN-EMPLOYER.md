# The pulse survives an employer: six seeds, ten game years, a village with a private shop and a crown cafe

**What the kingdom is made of, first line as the rule says:** the game's own fresh state first, which already carries a
mosque, a mill, a palace, a diamond shop, a signal tower, a wheat farm, a house and a well on its grid. On top of that this
construction places a well, a sea, a farm and a house on the plots the plain reading used, and then replaces the diamond
shop with a privately owned shop and the mill with a crown cafe, seats one adult in each with the shop's owner as employer,
and sets the tax policy to take fifteen per cent.

**Units, checked against the engine's clock constants before any figure.** One tick is 24 game seconds; one game day is
3,600 ticks; the offline path simulates at most 90 real hours per call and the game counts one real hour as one game day. So
one step of the probe is 90 game days, four steps are one game year of 360 days. Every step reports `wasCapped` false.

## Population at each whole game year

| seed | y1 | y2 | y3 | y4 | y5 | y6 | y7 | y8 | y9 | y10 |
|---|---|---|---|---|---|---|---|---|---|---|
| 4242 | 36 | 32 | 21 | 26 | 19 | 34 | 33 | 23 | 26 | 28 |
| 11 | 39 | 51 | 45 | 27 | 18 | 31 | 33 | 26 | 17 | 19 |
| 42 | 28 | 29 | 34 | 26 | 39 | 37 | 30 | 22 | 31 | 39 |
| 101 | 40 | 39 | 36 | 40 | 42 | 40 | 38 | 31 | 20 | 39 |
| 7777 | 18 | 14 | 37 | 39 | 28 | 21 | 22 | 30 | 37 | 26 |
| 20261209 | 32 | 41 | 40 | 27 | 29 | 22 | 28 | 40 | 32 | 29 |

## The three moves are still there

Every seed still falls with births absent for long stretches, still floods back in one or two quarters, and still holds
before falling again:

- **4242**: down to 16 people at game year 3.75, back to 34 at 6.0.
- **11**: down to 18 at year 5.0, back to 31 at 6.0, then down to 17 at 9.0.
- **42**: down to 20 at 4.25, up to 41 at 4.75, down to 22 at 7.75, up to 35 at 8.25.
- **101**: holds forty for six years, then falls to 20 at year 9.0 and returns to 39 by year ten.
- **7777**: falls to 14 at year 2.0, jumps to 37 at 3.0, falls to 16 at 6.5, jumps to 31 at 7.5.
- **20261209**: falls to 19 at 4.5, holds the twenties, jumps to 40 at 8.0, falls to 21 at 9.75.

**Deepest lows: 16, 17, 20, 20, 14, 19.** On the plain village the six deepest lows were 19, 20, 23, 13, 16, 17. The employer
does not lift the floor and does not stop the falls.

**The period still scatters**: median gaps between pulses are 1.25, 0.625, 0.75, 0.75, 1.0 and 1.875 game years, against
1.75, 2.375, 1.0, 1.375, 0.5 and 1.0 on the plain village. Different numbers, same scatter.

## What changes with an employer

**The peaks are higher.** Seed 11 reaches 51 people at game year two, where the plain village's highest point on any seed was
44. Seed 101 holds between 36 and 42 for six years. An employer buys a bigger boom, not a steadier kingdom.

**And the crown's gold behaves differently**: on the plain village it rose on every seed; here it still rises through most
falls, but the employer seeds start higher and end higher, 12262 to 14872 rather than 9492 to 13700.

## What this does not establish

**Nothing here is a birth rate**, and the pulse is still the honest unit: births arrive in single quarters and a rate
averaged across a boom and a bust describes neither.
**And this is one construction of an employer**: one private shop, one crown cafe, two adults seated. A larger employer, or
wages paid at a different level, is a different test.
