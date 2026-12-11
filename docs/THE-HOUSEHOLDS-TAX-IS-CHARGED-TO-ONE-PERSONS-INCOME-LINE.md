# The household's tax is charged to one person's income line

Read 2026-12-11 from the model's own income step and confirmed by the count in the note before it. No run of its own.

## The rule

The tax is worked out on the household's income above a threshold per adult:

`taxable = household income − threshold × baskets × adult equivalents`
`tax = rate × taxable, capped at the coin the household actually holds`

Then it is taken from one person: `income[head] −= tax`, and the head's tax line is reduced by the same amount.

## What that means for a head

A head whose own income line is small, in a household that also has a wage earner, can be charged the whole household's
tax against his own small line. His income goes below zero while the household is comfortable. Measured on five kingdoms
at year 120: **four of the sixteen people with a negative income had paid tax that year**, and two of the sixteen were
heads.

## What it says

**The model taxes a household and books the charge to a person.** The purse is right, because the tax is capped at the
coin the household holds; the income line is not, because it belongs to one member.

**So a head can look poorer than his household is**, which is the mirror image of the finding that a household's income
sits on one man: the man carries both the household's income and the household's tax.

## What it means for the wiring

The game taxes buildings and businesses, not households and not people, so this line would not cross as it stands. If a
head tax is ever added to the game, the model's rule would charge it to one citizen and the player would see one citizen
go into debt while his neighbours in the same house are fine.

Nothing in the working copy was changed and nothing was tuned.
