# Proved one transaction at a time, and one half of the claim withdrawn

**The minting half is proved, in a five-line probe against the tree's own helper.** A payer with an empty purse and a payee
with an empty purse, a price of five silver, both legs through `purseAdd` exactly as the private sale path uses it:

| leg | before | after |
|---|---|---|
| payer, −5 silver | 0 | **0** |
| payee, +5 silver | 0 | **5** |
| net across the two legs | | **+5 silver, created** |

So when a payer cannot cover a purchase, the sale still credits the seller in full and takes nothing from the buyer. Five
silver out of nothing, per sale, every time a household buys something it cannot afford.

**The other half is withdrawn.** I claimed the same clamp also destroys silver when it reads the other way. That probe does
not show it: a fractional sale of a third of a silver through both legs nets exactly zero, because the helper rounds the
same amount on both sides. **Only minting is proved.** Whether anything destroys silver is still open, and the drift that
runs in both directions month to month may be entirely the minting plus the crown's silver remainder moving between
fields.

**What Biro can act on today:** route citizen-to-citizen payments through `transferSilverExact`, which reports an unpaid leg
instead of truncating it. That removes the minting. It may not remove the whole residual, and the note says so.


# For whoever owns the game tree: private-to-private payments do not go through the conservation primitive

**What I found, and how.** I instrumented a scratch copy of the tree at the two conservation primitives (`transferGold`,
`transferSilverExact`) and ran the trading kingdom with a private shop. With every purse counted, including the crown's
silver remainder and the palace's silver, the world total holds to the copper **when the only payments are the ones that go
through those primitives**. When a private shop is trading, ten to fourteen gold goes missing over thirty-six months, and
the amount follows how often the shop sells rather than how much: a shelf of fish, rarely bought, leaves 0.39 unaccounted,
while a shelf of fruit, bought most months, leaves 12.41.

**Why.** A private sale between two citizens does not call `transferSilverExact`. It rewrites both purses directly with
`purseAdd` (`spending.ts`, the citizen-to-citizen branch, for example the bakery/blacksmith fuel purchase at the `oil`
block, and the same shape wherever a `privateOwnerId` is paid). `purseAdd` (`silver.ts`) computes
`Math.max(0, purseValueSilver(purse) + roundToCopperStep(delta))`:

- the `Math.max(0, …)` **truncates an overdraft on one side only**. A payer whose purse cannot cover the delta loses what he
  has and no more, while the payee is credited the full amount, which creates silver.
- the same truncation in the other direction, where a purse is credited and then read back through a path that floors, can
  destroy it.

The two effects are small per transaction and they do not cancel. Measured month by month in the world total, they run
+0.57, −0.91, −0.64, −1.12, −0.06, −0.05, +0.95, −0.25, +0.99, −1.57, +0.75, −0.21 on one seed over twelve months, which is
why a single month never shows it and a year does.

**The fix, for the owner of the tree to decide.** Every citizen-to-citizen payment goes through `transferSilverExact`, which
is already written for exactly this and already refuses to mint on malformed input. The citizen-to-citizen branch that
rewrites both purses with `purseAdd` is the one to replace. If a leg cannot be paid, `transferSilverExact` reports it
instead of truncating at zero, and the caller books it the way the rest of the model books arrears.

**What it is worth.** Small in gold, large in meaning: it is the difference between a kingdom whose money closes and one
whose totals drift by a gold a month in whichever direction the month's sales fall. Every poverty and tax figure the game
produces rests on the total, and the total is only exact when nothing in the month bypassed the primitive.

**What is not claimed here.** I have not proved the truncation is the whole of the residual, only that it is the one path
that can both create and destroy and that its shape matches the measurements. The single-sale test that would prove it one
transaction at a time is written down and not yet run.
