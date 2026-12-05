#!/usr/bin/env python3
"""How a game calls the economy layer. Nothing here reaches inside it."""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from kingdom_economy import Economy, Society, Culture, Authority, Freedom


def main():
    # 1. A world. Same seed, same numbers, every time.
    eco = Economy(seed=20261205)

    # 2. Grow to the size the game needs. One year per call, or all at once.
    snap = eco.run_to_population(100_000)
    print(f"year {snap.year}  people {snap.population:,}  households {snap.households:,}")
    print("classes: " + "  ".join(f"{k} {100*v:.1f}%" for k, v in snap.classes.items()))
    print(f"median income {snap.median_income_ratio:.2f}x essentials   "
          f"income Gini {snap.gini_income:.2f}   wealth Gini {snap.gini_wealth:.2f}")
    print(f"bread {snap.prices.food:.2f}  town wage {snap.prices.wage_town:.2f}  "
          f"land {snap.prices.land:.2f}  firms {snap.firms}")

    # 3. The game asks about one person it already knows.
    for c in eco.citizens(limit=3):
        print(f"  citizen {c.index}: age {c.age:.0f} {c.sex}, {c.class_name}, "
              f"income {c.income:.2f}, wealth {c.wealth:.2f}")

    # 4. The game asks what class any income would be, on the same bands.
    basket = snap.prices.basket
    print("  an income of 3 baskets per head is:", eco.class_of(3 * basket, basket))

    # 5. The game changes the rules: a heavier tax, a closed border, a thrifty culture.
    eco.set_society(Society(
        culture=Culture(thrift_norm=1.3),
        authority=Authority(tax_rate=0.14, tax_threshold=1.5, relief_share=0.5),
        freedom=Freedom(may_move=False, permit_cost=0.5),
    ))
    snap = eco.advance(40)
    print("after 40 years under the new rules: "
          + "  ".join(f"{k} {100*v:.1f}%" for k, v in snap.classes.items()))

    # 6. Saving and loading a game.
    eco.save("/tmp/kingdom_economy_example.json")
    again = Economy.load("/tmp/kingdom_economy_example.json")
    assert again.population == eco.population and again.year == eco.year
    print("saved and reloaded:", again.year, again.population)


if __name__ == "__main__":
    sys.exit(main())
