# The market takes half a day to reach its floor on one farm's surplus

Computed 2026-12-12 from the game's price law and one farm's daily surplus, following from the note that the bourse still
pays five times the food bill at its floor.

## The arithmetic

- One farm puts **110 crops a day** on the bourse after the kingdom has eaten.
- The price law moves **one silver for every thirty net requests**, so one farm's daily surplus moves the price
  **3.67 silver a day**.
- Crops fall from nine silver to their floor of 7.2 in **1.8 silver**, which one farm's own surplus covers in **half a
  day**.
- The daily cap is thirty-five percent of the price, or 3.15 silver, so the floor is reachable inside a single daily
  rollover.

## What it says

**The kingdom's exports are worth the floor price from the first day.** There is no world in which a player's farm sells
its surplus at the anchor for long: half a day of selling takes crops to the bottom of their band, and there they stay.

**And that is a fact about the market's size, not its law.** Thirty net requests to the silver means the bourse's book is
sized for a kingdom that trades tens of units a day, while one farm alone offers a hundred and ten.

**So the market is a price-taker's market in both directions**: it cannot pay a premium for the kingdom's surplus, and it
cannot fall far enough to make the surplus worthless.

## What it means for the wiring

A model that trades with this bourse has to know it is dealing with a book that is small against the kingdom's output:
**the price is not a signal about the harvest, it is a floor that the harvest reaches in half a day.**

Which means the export income is a constant, not a variable, and a model that treats it as a variable will predict swings
that the game cannot produce.

Nothing in the working copy was changed and nothing was tuned.
