# Next run: the relief wiring, the two parked rules, then the crown cafe

Written so the next run starts where this one stopped, with the handles already found.

## The harness to use

`sandbox-tests/chain5-trading-kingdom-private.ts`, thirty-six months, `daily`, the six certification seeds. It is the only
kingdom with a private employer that survives the run: shop built at the end on six of six seeds, employing on six of six,
owner starting with 200 gold. Mean poverty there is 22.2 per cent.

## What has to be wired for the two rules

The relief rule lives in the Noor Brain economy module `src/ai/noor-brain/economy/EconomyMeasuredRelief.ts`, one entry point:
`measureAndPayRelief(input: MeasuredReliefInput): MeasuredReliefResult`, with the household list, the crown purse and the
config in `EconomyConfig.ts` (`relief_enabled`, `relief_per_poor_ae` at 0.25, `relief_treasury_share` at 0.35). The trading
harness does not call the economy module at all today, so the wiring is: build the household list from the kingdom's
citizens each month, call `measureAndPayRelief` with the crown's purse, and apply the returned transfers to the same state
the harness threads. That is the only new code the rules need.

## The two rules, as they were parked

1. **Asset-tested relief** (candidate three): relief paid only to households below the asset line. Parked as not
   established because it was rejected on a poverty rate this kingdom produces arithmetically.
2. **Record-tested relief** (candidate five): relief conditioned on a household's record rather than its current state.
   Parked for the same reason.

Both are judged on the poverty share, and the share here is no longer adults-minus-three-over-adults, so the test is now
meaningful. **Sixty to a hundred seeds with the direction counted**, per the parent's rule: thirty is enough to reject,
not enough to choose.

## Then the crown cafe

On five of six seeds the crown's own cafe takes 2.40 gold over three years while the private shop takes four to six hundred.
Either the private shop takes the whole food trade or the cafe fails for its own reason. A rule about crown revenue measured
on a crown that does not trade is not a measurement, so this comes before any crown-revenue rule.

## Two open items that are not blockers

- The gold check still shows thirteen to twenty gold unaccounted over three years: my supplier accounting plus the minting
  the patch describes.
- The single-sale test that would close the minting claim to one transaction is written down and not yet run; the five-line
  `purseAdd` probe already proves the minting itself.
