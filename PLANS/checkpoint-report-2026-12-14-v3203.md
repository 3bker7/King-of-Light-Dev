# V3.203 launch economy fixes (dev only, public V0.07)
- Silver mint fixed: citizen-to-citizen payments route through transferCitizenToCitizenExact (moves only held silver, reports moved); all raw purseAdd pairs removed from spending. Empty payer + 5-silver sale now mints 0 (Instinct proof closed).
- Producer founding: oil_well signalled when shop+bakery/blacksmith stand, jeweler when shop+goldOre+gem stocked, even when substitutes cover the need (unmet stayed 0, producers never signalled). Beginning gates unchanged.
- Monopoly: one shop + >=20 citizens + food revenue + waiting adult signals competing second shop.
- Measure 12mo seed11+42 no-tax/welfare: cert 58/64 (was 57/64), silver delta 0, arrears 0, poverty 13.33/26.32 seed11, 27.27/25.00 seed42 (seed42 welfare was 45.83), employment 86.67-100, decision-private similarity 10% both seeds, second shop founded both no-tax cells (HHI 0.5), welfare HHI still 1.
- Honest open: old similarity families still fail (path ~78, building 62.5, job 25-26, class 65-87, outcome 66-80, overlap 75-82; outcome <15 impossible if both succeed, Ahmed metric decision pending), rich/investor still 0%, oil well/jeweler signalled but not yet founded in 12mo cells, economy not certified, phone proof owed.
Tests v3203 8/8, v3200 20/20.
