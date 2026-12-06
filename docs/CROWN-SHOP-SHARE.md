# The crown's share of the shop

Working file for problem one. It states what exists, what I propose to add, why the size is the size, and what has
been measured. Nothing here is wired into the game by me: the change goes out as a patch for Biro to review.

## What he asked for

The crown must have recurring revenue of its own, a share of the shop, so the throne is not living off one-off
windfalls. It has to pay every month on its own, wired into the game's own turn, with its size named as a design
choice and its effect measured.

## What exists today, as measured in the tree

Every retail purchase a citizen makes is split the same way: thirty per cent goes to the palace as a fee, seventy per
cent goes to the seller. The seller is the treasury when the shop belongs to the crown, and the private owner when it
does not. So the crown takes a share of trade only where the crown owns the shop. Private trade pays the palace fee
and nothing else to the throne.

The monthly business tax is a dead field: the code marks it as a legacy value that is zero since an earlier change,
and it is zero in every month of every run I have made.

In a fresh kingdom nobody trades at all. Over thirty-six months on six seeds the takings from food were zero, the
takings from leisure were zero, the business tax was zero, and the kingdom never held a single private business. The
only money that moved was five gold a month of upkeep leaving the treasury.

## The mechanism

A duty on every sale at a privately owned shop: a fixed share of the seller's seventy per cent is paid to the
treasury instead of to the owner, at the moment of the sale.

Why the seller's share and not the buyer's: the buyer already pays the thirty per cent palace fee. A duty charged to
the buyer would raise the price he feels, and a raised price shows up as hunger and as dissatisfaction, so the throne
would be paid by making its own people hungrier. The seller's margin is where the surplus of the trade actually sits,
and taking a share of it is what a market duty is.

Why per sale and not a monthly levy on the shop: a levy on the shop is a fixed bill that a bad month cannot pay, and
it becomes arrears the moment trade is thin. A duty on the sale is exactly proportional to the trade that happened,
so it can never be owed on trade that did not happen. It recurs with the shop, which is what he asked for.

Conservation: the duty is a transfer, not a creation. The citizen's money moves to the treasury instead of the owner.
No gold is minted, nothing is absorbed, and the sale's three parts (palace fee, seller's net, crown duty) always sum
to the price paid.

## The size, and why

Ten per cent of the seller's share, which is seven per cent of the ticket. This is a design choice, not a measured
result. Its anchor is the classical tithe on trade, the ushr: a tenth of the merchandise, collected in the market.
The number is not chosen because it lands the poverty figure in his band; that would be tuning, and a number chosen
that way stops meaning anything the moment the world changes.

I will measure it at two and a half, five and ten per cent, and report all three, so the size is chosen against a
measured shape and not against one lucky run. The chosen size stays ten unless a measurement shows it doing something
the design does not want, such as pushing citizens under the poverty line by itself.

## Where it lands in the code

Four places in the spending engine split a retail payment: food at a shop, leisure at a venue, clothing, and shoes.
Each does the same thing - thirty per cent to the palace, seventy per cent to the seller - and each has the same
branch for a private owner against a crown one. The patch adds the duty inside the private branch at all four, so no
purchase escapes it and no crown shop pays it twice.

The change is a patch file, not an edit: the mirror is the live game and I do not touch it in place.

## What is measured, and what cannot be yet

The before number on the honest counter is measured: six seeds, thirty-six months, poverty by money in hand at 86,
67, 100, 50, 78 and 89 per cent, in a kingdom of five to nine people that empties out within six to nine years.

The after number cannot be measured on that kingdom, because it never trades and a duty on trade collects nothing
from nothing. Measuring the effect needs a kingdom with shops and customers: either a save from the live game, or a
kingdom I build and staff myself, which I will label as my construction and not as a player's.
