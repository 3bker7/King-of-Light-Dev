# The sector is chosen by regard, and that is the whole story

Read from the code and checked against the runs, 2026-12-10. No file edited, no number moved.

## The branch, in plain words

When an adult opens a workshop, the model first works out the sector he would pick by the rules: a trading
house if he has skill above 1.15, more than twelve units of coin and enough school years; a service if his
skill is below 1.05; otherwise a maker.

Then it asks whether the kingdom's culture has any opinion about the three sectors at all. If it has no
opinion, meaning every regard is exactly 1.0, the rules above decide and nothing else. If it has any opinion,
the sector becomes whichever the kingdom regards most, and the rules are discarded.

## What that means in the two worlds

Without the culture layer, every regard is 1.0, so the model has no opinion and the rules decide. Four
workshops in five end up as trading houses, which is what the rules produce when most candidates have the coin
and the skill.

With the culture layer on, the regard for trade is 0.55 plus 0.45 times the layer's norms, which is below 1.0
for every value of the norms below 1.0, and craft and service are held at exactly 1.0. So the model has an
opinion, the opinion is that trade is the least regarded sector, and every founder becomes a maker. Not one
trading house appears in either kingdom over a hundred and twenty years.

## What it means

The sector rules are the interesting part of the founding step and they are switched off the moment the culture
layer has any opinion at all. The culture layer's opinion is not a nudge on top of the rules; it replaces
them.

For the settings decision: if the culture layer is turned on as it stands, trade disappears. For the regard for
trade to stop deciding against trade, it would have to reach 1.0, which the formula only does when the layer's
norms reach their maximum. That is a number in the culture layer and it is Ahmed's to move or leave.

Nothing was tuned. This note is a reading of the code plus the sector counts already measured.
