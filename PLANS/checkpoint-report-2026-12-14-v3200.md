# V3.200 checkpoint — oil/gas + jewelry real consumers (dev only, public V0.07 unchanged)
احمد: «متوقفش حاجه، كملها، اعمل استخدامات حقيقية: البترول والغاز لفرن
المخبز وبيوت الناس طبخ وتدفئة ويشتروه كغاز» + «ورش الحدادة تستخدم
البترول/الغاز للنار» + audit the rest, real links/benefits.

## What now consumes what (real, through the shop)
- **Oil/gas → homes**: household human-need (all-year cooking/heating
  gas), 1 unit/month from a staffed shop shelf at live price, above a
  200-silver purse reserve, coal declared substitute, comfort only on
  delivery. Hungry/poor households buy nothing and lose nothing but
  comfort — optional, never a basic gate, beginning unharmed.
- **Oil/gas → bakery ovens + blacksmith forges**: each staffed
  bakery/blacksmith buys 1 oil/month from a shop shelf and burns it
  as oven/forge fire; payer = workplace owner seat (private purse
  above reserve, else treasury), payee = shop owner seat; money and
  shelf stock move together or not at all. Optional fuel: no shelf
  oil, oil dearer than 2× coal, or empty purse ⇒ coal/wood that
  month, production untouched. Stats: oilOvenFuelUnits/oilForgeFuelUnits.
- **Jewelry → occasions/mahr**: seasonal (months 3,9) human-need at
  the real 220-silver rare price above reserve — only households
  with means buy; clothes substitute; bounded social comfort, no
  magical marriage bonus.
- **GoldOre/gem → jeweler → jewelry → occasions** (chain now ends in
  a real buyer, not only export).
- Shelf plumbing: oil+jewelry are BuildingStore/ChainResourceKey
  goods; warehouse→shop carried restock legs, storage distribution,
  closure sale, hydrate sanitize, Inspector shelf labels, transport
  barrel/case colours. Oil ash joins the loop returns (4→1 seeds).
- Founding (demand-gated, beginning protected): unmet gas signals an
  oil well ONLY with shop + (bakery|blacksmith) standing; unmet
  jewelry signals a jeweler ONLY with shop + goldOre + gem stocked.
  Early kingdoms keep founding food/broker first. No production was
  paused/stopped (احمد: متوقفش حاجه).

## Audit of the rest (36 resources, code-read 2026-12-14)
Real consumer = recipe input, human need, citizen spending,
construction/maintenance, or venue/tool service.
- Food/drink: fish, crops, wheat→flour→bread, fruit, dates, honey,
  tea, lamb, beef — eaten/bought, cafe/restaurant inputs. ✔
- Fiber/clothing: cotton, flax, wool→cloth→clothes (worn), hide→
  leather→shoes (worn), rubber (shoe alt + mobility need). ✔
- Building/industry: wood, stone, brick, glass, iron, copper
  (gears/tools), coal (steel/heat), steel (tools/gears), gears
  (carpenter), tools (tool service), water, seeds. ✔
- Were weak, fixed here: oil, jewelry, goldOre, gem (above). ✔
- Export (worldDemand neighbor need) remains an additional consumer
  for all, no longer the only one for jewelry/oil.
No other orphan found; no decorative use added.

## Tests / verification
- tests/v3200-oil-jewelry-uses-test.ts 20/20 (needs, reserve gates,
  oven+forge fuel integration with private shop owner paid, no-oil
  and dear-oil optional-fuel paths, founding gates, hydrate).
- v3147 10/10, v3149 15/15 (need counts 11→13), v3150 3/3,
  storage-distribution 71/71, tsc clean, build green, version gate
  V3.200.
- Pre-existing, unrelated: v3148 21/22 (tea signal deferred by
  V3.160 off-path rule in its own fixture); legacy suites importing
  ../repo fail module resolution in this tree layout.
- Limits: phone proof owed; economy still uncertified; cert cells
  not re-run for this slice (fuel/need demand is small, optional,
  reserve-gated — but similarity/poverty effect unmeasured).
