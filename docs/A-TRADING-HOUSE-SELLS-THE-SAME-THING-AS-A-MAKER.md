# A trading house sells the same thing as a maker, only more of it

Read from the code and checked against the runs, 2026-12-10. No file edited, no number moved.

## What the code says

Every workshop's output is computed by the same formula, with the same three inputs: the kingdom's technology,
the workshop's capital, and its hands, plus a small bonus from the owner's ability. There is no term for the
sector anywhere in it. A trading house, a maker and a service all produce the same undifferentiated output, and
the town's demand for that output is spread across every workshop in proportion to what each one made.

So the sector is a label that decides how much capital a workshop tends to have, and nothing else.

## What the runs show

Sales per hand, at year 120:

| | seed 5 | seed 13 |
|---|---|---|
| makers | 2.25 | 2.43 |
| trading houses | 2.32 | 2.44 |
| services | 2.40 | 2.40 |

The three sectors sell the same amount per hand to two decimal places. What differs is size: a trading house has
four times the capital and seventeen times the hands of a maker on seed 5.

## What it means

The word trade in this model does not mean commerce. There is no merchant buying in one place and selling in
another, no margin, no goods moving. A trading house is a large workshop with a different label, and the label
comes from a rule about the founder's coin and school years.

That explains two things that looked odd in the notes before this one. The first is why the capital sits in
trade: capital accumulates in whatever is biggest, and trade is biggest because the rule sends the richest
founders there. The second is why the culture layer's deletion of trade matters so much: what it deletes is not
a different kind of business but the large end of the only kind of business there is.

If trade is meant to be commerce, it is not implemented, and that is a design gap rather than a balance number.
Nothing in the model would have to move for it to be true; something would have to be added.

Nothing was tuned. This note is a reading of the code plus sales per hand from the runs already made.
