**Kingdom: competitive.** The same two rules were later run on the crown-only kingdom and hold there too; the numbers are in `WHICH-KINGDOM-EVERY-NUMBER-CAME-FROM.md`.

# The two parked rules on a kingdom that has an employer, and the crown cafe that earns nothing

Sixty seeds, thirty-six months, the trading kingdom with a private employer that survives every run and an owner who can
afford his shelf. The harness is new (`sandbox-tests/chain5-trading-kingdom-relief.ts`) and every construction choice in it
is written at the top of the file.

## The households, and why they are one adult each

In this kingdom every citizen lives in the same house (measured: six adults, homes `[131,131,131,131,null,null]`), so a
home-based household is a single household of six and the two rules cannot differ. The relief rules are therefore applied
to one adult per household, which is also the unit the poverty measure reads. That is my choice and it is stated in the file.

## The two rules, sixty seeds, direction counted

| rule | median poverty | better | worse | same | gold paid, 36 months | per seed |
|---|---|---|---|---|---|---|
| none | 28.2% | — | — | — | 0 | 0 |
| asset-tested (three baskets of money in hand) | 20.7% | **43** | 8 | 9 | 7,264 | 121.1 |
| record-tested (poor two months running) | **12.8%** | **49** | 5 | 6 | 12,624 | 210.4 |
| record against asset | 20.7% → 12.8% | **40** | 13 | 7 | — | — |

**Both rules now clear the bar the earlier rejections failed.** The asset test improves the median on 43 seeds of 60 and
worsens it on 8; the record test improves on 49 and worsens on 5. On a kingdom whose poverty share was the ratio of posts
to adults, the asset test was "better on 11 of 30, worse on 19" and the record test "better on 8, worse on 22". The
difference is the kingdom, not the rule.

**The cost sits beside the gain as it must:** the record test pays 210 gold a seed against the asset test's 121, so it costs
74 per cent more to buy 7.9 points more of median poverty. Both are large next to the crown's own revenue, which is the
next section.

**What this does not establish:** that either rule should be adopted. Sixty seeds with the direction counted is the bar the
parent set for a rule to be called better, and both clear it here, but the kingdom is my construction, the household unit is
my choice, and the asset line of three baskets and the record line of two months are mine as well. A rule that survives on
my kingdom still has to survive on the game's.

## The crown cafe earns nothing

| measure | value over 60 seeds |
|---|---|
| crown takings, 36 months | median **20.9** gold, min 2.4, max 375 |
| crown payroll, 36 months | **1,296** gold, thirty-six a month, three posts |
| seeds where crown takings are under 10 gold in three years | **29 of 60** |
| private shop sales, 36 months | median **546.8** gold |

**The crown earns about one and a half per cent of its own wage bill.** Its cafe is staffed, its theme is intact, and it
sells almost nothing while the private shop sells five hundred gold. Month by month on seed 4242 the cafe's takings are
0.24 gold in the first months and 0.00 from month thirteen.

That is why the relief rules are being tested against a crown with almost no money of its own: the treasury in these runs is
the kingdom's opening balance draining at thirty-six gold a month. Any rule about crown revenue, and any relief line, is
being measured on a crown that does not trade. Whether the cafe loses to the private shop or fails for its own reason is
not settled here, and it comes before any crown-revenue rule.
