# Noor Brain: what is here, and exactly where to wire it

New files only. Nothing in the existing game was edited, moved or reformatted. The model compiles on its own, runs on its own, and passes its own self-check.

## What the game must hand over

Read this section alone and you know what to change in `main`. None of these stops the model from running: each has a stated placeholder, and the line says what stays wrong until the field arrives. Names are real files on `main`.

1. **Place to apply the output factor.** `standing.outputMultiplier` (0 to 2, 1 ordinary) must multiply the pace of production. The one place pace multipliers already combine is `combinedPaceFactorForWorkers` in `src/game/health.ts` (living x health x skill). Multiply it in there, passing the factor in from the monthly pass. Until then: the presence stock rises and falls and morale moves, but output does not, so a king's absence costs morale and trust and not production.
2. **Per-household monthly spend.** One number per household: silver spent per month on staples (`computeFoodUnitCost` in `src/game/spending.ts` times meals per month) plus rent where it exists. Until then: `livingShare` stays at 0.7 and the tax bite on thin-margin households is understated.
3. **Per-job wage.** Each employed adult's real wage (`minimumWageGold` times `wageFactorFor` in `src/game/wagePressure.ts`). Until then: every employed adult counts at the minimum wage, so `medianIncome` is flat and the poverty line cannot see wage differences.
4. **Per-business stock and unmet orders.** Two numbers per private business: units in stock, and orders it could not fill this month. `main` exposes neither. Until then: the adapter feeds neutral values, so `b_raise_price`, `b_cut_price`, `b_stock_up` and the backlog reasons of `b_hire` run on defaults, not on the shop.
5. **Season index.** A 0..11 index per month with what it does to output. `main` has none (its 12 x 30-day calendar only picks prayer times in `calendarMonthForDay`). Until then: nothing in the model reads a season and nothing is lost; the model's own Nile preset is not tied to the game's calendar.

Also needed to apply anything beyond tax: a way to hand the model's chosen citizen to `APPLY_VISA_DEPARTURE` (section 8b, migration), and the adapter memory persisted between months (section 8b, last row). The full list with units and sources is `GameInputs.ts`.


## 1. What is on the repo

| File | What it is |
| --- | --- |
| `src/ai/noor-brain/NoorBrain.ts` | the decision model: blackboard, needs, utility scoring, bounded choice, influence map, memory, the ruler guard, advice |
| `src/ai/noor-brain/Culture.ts` | culture as a **grown state**: seeds, dimensions, traits with a lifecycle, a dated history, contact between kingdoms |
| `src/ai/noor-brain/Era.ts` | the prevailing current: new practices entering the world and spreading unevenly |
| `src/ai/noor-brain/WorldLayer.ts` | the world between kingdoms: goods, gold, people, news |
| `src/ai/noor-brain/GameInputs.ts` | the input contract: every reading the game must supply, its unit, source symbol, availability and fallback, plus the things the game must build |
| `src/ai/noor-brain/noorBrainAdapter.ts` | turns `GameState` into the model's inputs and the model's output into game effects; written against `main`'s types |
| `tests/noor-brain-test.ts` | the self-check: 128 checks, no dependencies, prints `RESULT: N passed, M failed` |
| `tests/noor-brain-calibration.ts` | the calibration harness: a toy society the model runs month by month, with the acceptance bands from section 9 |
| `docs/NOOR-BRAIN-RESEARCH.md` | the research and the reasoning behind every rule |

Run the self-check: `npx tsx tests/noor-brain-test.ts`

## 2. The correction that shapes everything: the ruler is the player

Every player is king of their own kingdom. So the game is a set of kingdoms, and the model must never play a human's ruler.

This is a **hard guard in code**, not a comment:

- `ActorView.rulerMode` is `'player'`, `'npc'` or `'caretaker'` (absent means `'npc'`, which keeps tests simple).
- `decide()` returns a **blocked no-op** for any ruler whose mode is not `'npc'`: `applicable: false`, `guard: 'player_ruler'` or `'caretaker'`, score 0, no ranked candidates.
- `recommend()` returns what the model *would* do, as advice: action, hook, score, signed reasons, and an optional cell. It is `advisory: true` and carries no effect.
- The adapter refuses to emit any effect for a blocked decision (`toEffect`), and `assertApplicable()` throws if a whitelisted ruler action ever arrives from a non-NPC ruler.

What this means in play: the player's kingdom is theirs to run. The model runs the subjects, the businesses, and every kingdom nobody is playing. When the player asks "what would you do", they get the same ranking an NPC ruler would have acted on, with the reasons visible.

**Inactivity (open product decision).** A player who goes away gets `'caretaker'`: the ruler's decisions are refused, subjects keep living, and the kingdom does not grow (the design law is "offline is survival, not growth"). Handing a long-absent kingdom to an NPC ruler would be a *product* decision, not a technical one, because it changes what a player returns to. It is not implemented; the enum value exists so it can be switched on in one place.

## 3. Where every one of the 32 actions goes

No action was deleted. The ten ruler actions changed meaning: they are now **NPC-ruler decisions and player recommendations**, not "the model plays the king".

### Ruler actions (10)

| Action | For an NPC ruler | For the player's kingdom | Hook (what must exist) |
| --- | --- | --- | --- |
| `r_hold` | decides to wait | advice: wait | no-op |
| `r_probe` | decides to read the books | advice: get a briefing | `advisorBriefing(state)` in `advisor.ts` (main-valid) |
| `r_cut_tax` | dispatches the tax cut | advice only | `SET_TAX_POLICY` via `normalizeTaxPolicy` (`taxPolicy.ts`) |
| `r_raise_tax` | dispatches the tax rise | advice only | same; the only action on the apply whitelist |
| `r_subsidize` | decides | advice | `SET_KING_LEVERS` startup subsidy (`concessions.ts`, stack-only) |
| `r_stipend_floor` | decides | advice | `SET_UNEMPLOYED_FLOOR` (`centralBank.ts`, stack-only) |
| `r_reserve` | decides (disabled in the adapter) | advice | needs a treasury purchase path; see §8 |
| `r_invest_place` | decides, with a cell | advice, with a cell | `BUILD` on the chosen cell (`construction.ts`) |
| `r_grant_concession` | decides | advice | `GRANT_CONCESSION` (`concessions.ts`, stack-only) |
| `r_seek_pact` | decides | advice | `contracts.ts` (stack-only, not wired) |

### Business actions (10)

All decided by the model for a private business. `b_hold`, `b_raise_price`, `b_cut_price`, `b_hire`, `b_reduce_crew`, `b_expand`, `b_seek_pact`, `b_borrow`, `b_close` keep their hooks exactly as listed in `ACTIONS`; `b_stock_up` is scored but disabled in the adapter (see §8).

### Worker and citizen actions (12)

`w_stay`, `w_ask_raise`, `w_switch_job`, `w_voice`, `w_upskill`, `c_save`, `c_seek_work`, `c_leisure`, `c_charity`, `c_start_business`, `c_petition`, `c_defect`. All decided by the model. `c_charity` is scored but disabled in the adapter (see §8).

Subjects now also feel the ruler's hand: `c_petition`, `w_voice` and `c_defect` carry a `tax_bite` consideration read from `WorldView.rulerTaxDelta`, so a tax rise shows up as complaints and exits **before** it shows up in any approval number.

## 4. The single hook

One function, called once a month, from the monthly heartbeat:

```ts
const res = runNoorBrainMonth(state, adapterMemory, { citizenSlice: 10 });
// res.effects   -> reducer effects (whitelisted) and shadow output (logged, not applied)
// res.advice    -> what the player's ruler would do, for the advisor panel
// res.blocked   -> how many decisions the guard refused
// res.world     -> the world step, when kingdom data was supplied
```

- **Where**: `gameReducer`, case `'TICK'` in `src/game/gameState.ts` (around line 2325-2340 on `main`), after the month's economy has run and before the ledger is closed.
- **Offline**: `simulateOfflineProgress` in `src/game/save.ts` (~line 1466 on the stack tip). Run it per simulated month, not once for the whole gap, or memory and culture will step once instead of N times.
- **Persistence**: add `AdapterMemory` to the save next to the experiment flags. It must be handled in all three places those flags are (`hydrateGameState`, `serializeGameState`, and the `simulateOfflineProgress` rebuild), and be absent by default so the default state hash stays byte-identical (`c34fe645`).
- **Cost**: `citizenSlice` decides how many citizens are asked per month. At 10, a 200-citizen town asks 20 citizens + every business + the ruler. That is the performance dial; nothing else needs tuning.

## 5. Culture: where each number comes from

`buildConditions(state, memory)` maps the game's own numbers to the culture layer. Every entry is either measured or a named placeholder:

| Condition | Source on `main` | Status |
| --- | --- | --- |
| `hardship` | hunger flag, jobless share, unmet food share | measured |
| `prosperity` | 1 - hardship, less the month's price move | measured |
| `inequality` | gini of citizen wealth | measured |
| `stability` | inverse of the price shock, less if the hunger flag is up | measured |
| `taxBurden` | tax percent / `TAX_POLICY_MAX_PERCENT` | measured |
| `promisesKept` | no decree log exists | placeholder 0.6 |
| `generosity` | no grant history exists | placeholder 0.3 |
| `tradeContact` | the bourse is local until `src/net` is live | placeholder 0.25 |
| `outsiderShare` | no migrant count on `main` | placeholder 0 |
| `voiceHeard` | `conversations.ts` is stack-only | placeholder 0.5 |
| `institutions.market` | number of private businesses | measured proxy |
| `institutions.*` (courts, schools, waqf, guilds, roads, records) | no state yet | placeholders |

Each placeholder is a place to wire a real number later, and each is marked in the code. Replace them one at a time; the culture keeps working with a mix.

**Wiring order**: `stepAdapterCulture(state, memory)` once per month, before `runNoorBrainMonth`, so the month's decisions read this month's culture. Pass `contacts` from the world step so a neighbour's example can pull on this kingdom's habits.

## 6. The era layer: where it touches the game

`stepAdapterEra(state, memory)` once per month. Then read the effects **at this kingdom's adoption** and apply them:

| Effect | Where it lands |
| --- | --- |
| `prices` | `pricing.ts` price index, as a multiplier, inside the existing clamp |
| `wages` | wage settlement / `minimumWageGold` pressure |
| `workWorth` | what a job pays by kind of work (`laborOffice.ts`, `wagePressure.ts`) |
| `taxBase` | the ruler's assessable income in the ledger, so a wider base is a real number |
| `conditions` | fed straight into `buildConditions`, so a current changes culture slowly |
| `spendShift` | the culture's spending weights, so extra money goes somewhere new |
| `newJobs` | the labour office's openings |
| `rulerOptions` | the advisor panel, and the NPC ruler's candidate list |

Nothing here is a popup. The player sees the *effects*: cheaper bread, busier scribes, a new complaint. `named()` only becomes true once `visibility` passes 0.35, which is when the world's chronicle may use the name.

## 7. The world layer: what it needs to exist

`runWorldMonth(memory)` runs trade, migration, news and reputation. It needs `memory.kingdoms` (a `KingdomSummary` per kingdom) and `memory.knownness`. `buildKingdomSummary(state, memory, id, nameEn)` builds the player's own kingdom with the same function as everybody else's, which is what keeps the world symmetric.

- **Neighbours**: `src/net` world data on the stack; a hand-built list in tests.
- **Applying a trade**: the goods movement is the game's own market; the gold movement must go through `transferGold`, with the trade id as the ledger label.
- **Cross-border gold needs a money path that does not exist yet.** `src/net/worldMarket` is dormant and there is no settled cross-account transfer. Until it exists, cross-border trade is shadow-only: computed, logged, not applied. Do not invent a second money path in the reducer.
- **Migration**: `visas.ts` / `provinces.ts` on the stack; a move must move a whole household, not a single citizen.
- **Reputation**: there is no reputation number on `main`. `reputation: 50` in `buildKingdomSummary` is a placeholder; the embassy data on `src/net` is the real source.

## 7b. Trust, presence and the road out: what the game has to supply

These are the newest parts of the model and the ones that need the most care at the wiring point, because two of the three need a number the game does not keep yet.

**The ruler's standing** (`RulerStanding`: trust 0..1, satisfaction 0..1, reputation 0..100) lives in `AdapterMemory.standing`. `runNoorBrainMonth` steps it and returns `standing` in its result. The caller applies the two deltas it returns (`satisfactionDelta`, `reputationDelta`) to whatever the game uses for mood and reputation, so the game stays the owner of its own numbers and the model never writes them.

**What "present" means**, in `measurePresence(memory, month)`, on main-valid data only:

| Input | Weight | Where it comes from on `main` |
| --- | --- | --- |
| an advisor briefing was given this month | 0.4 | `advisorBriefing` (GameState, ~line 1951) |
| money was actually spent on the kingdom | 0.4 | the month's ledger spend (`computeMonthLedgerSummary`) |
| a fax was acted on in the last two months | 0.2 | `OfficeFax.status === 'acted'` with `month` (types.ts 1004-1013) |

`trust` is read back as `memory.standing.trust`; if the field is absent (old save, first run) the adapter falls back to `reputation / 100`, so a save that has never had the model run still produces sane behaviour and the field is created on the next step.

**Somewhere to go** (`knownElsewhere`) is read from the knownness matrix the world layer already keeps (`memory.knownness[home][other]`, the best-known neighbour). If the matrix is empty, 0.5 is used: a person who has heard nothing knows a rumour, not nothing.

**The wish to leave** (`leaveResolve`, 0..1 per citizen) lives in `AdapterMemory.leave`, keyed by citizen id. It is stepped once a month inside `runNoorBrainMonth`, at the same place the actor's memory is written, and reset to 0 for the month a citizen actually leaves. The map must be **absent by default** so the default save hash stays `c34fe645`; `createAdapterMemory()` makes it empty and it fills on first use like the rest of `AdapterMemory`. It is per citizen, so it is the one part of the adapter that scales with `citizenSlice`, and it should be capped the same way.

`c_defect` is the only action in the model with **no `main`-valid function**: `visas.ts` and `provinces.ts` are stack-only, so `toEffect` returns it as `kind: 'proposed'` with the note `shadow: STACK-ONLY hook, not applied`. On `main` the decision is computed and logged and nothing moves. On the stack the move goes through `visas.ts`, and a move must take a whole household, not a single citizen.

## 7c. The input contract

`src/ai/noor-brain/GameInputs.ts` lists every reading the game must supply: key, unit, range, source symbol, availability (`main-valid`, `stack-only`, `missing`), fallback and consumer. `checkInputs(partial)` returns what is missing, what stands on a fallback and what is stack-only. `GAME_REQUIREMENTS` lists what the game must build that does not exist anywhere yet: moving a household (stack-only), a real rival-attraction reading, a petition sink (stack-only), a saved trust field (missing), and a poor-relief path (stack-only). Leaving is on that list as R1, not a footnote. The source symbols in the table are from the earlier repo reading and should be rechecked at wiring time. The adapter does not yet import this file.

## 7d. Two new outputs the game must apply

- `standing.outputMultiplier` (0 to 2, 1 ordinary) comes out of `stepAdapterStanding` every month. The game multiplies production pace by it, in `combinedPaceFactorForWorkers` (`src/game/health.ts`), where living, health and skill factors already combine; never by writing state in the adapter. `standing.satisfactionDelta` already carries the morale half and replaces the earlier separate accrual.
- `world.confidence` (lagged trust) is produced by the adapter and consumed inside `decide`; nothing to wire except that the adapter memory must persist `confidence` between months.
- `approvalIncludesTax` is now set true by the adapter: verified in the repo that `computeNeedsAndSatisfaction` (src/game/people.ts) adds `taxMoodDelta` from `computeTaxMoodDelta` (src/game/taxPolicy.ts). The three inputs named as unwired:
  - `medianIncome`: now wired by the adapter (main-valid): median monthly income over all adults, the unemployed at 0. Every employed adult counts at the minimum wage until the per-job wage (`minimumWageGold` x `wageFactorFor` in `src/game/wagePressure.ts`) is read. If over half the adults are jobless the median is 0 and the poverty line is the household's own cost of living.
  - `rivalAttraction`: now read from the world step (`stepWorld` result, stored by `runWorldMonth` in `AdapterMemory.rivalAttraction`). It needs summaries of other kingdoms (`AdapterMemory.kingdoms`), which offline main does not have, so it stays 0 there, correctly: there is no rival. Stack-only.
  - `livingShare`: NOT wired. The game exposes no per-household monthly spend. The game must hand over one number per household: silver spent per month on staples (`computeFoodUnitCost` in `src/game/spending.ts` times meals per month) plus rent where it exists, in the same unit as income. Until then the model uses 0.7. That is a design choice, not a measurement, and it understates the tax bite on thin-margin households.

## 8. What was deliberately not added, and why

| Not added | Why |
| --- | --- |
| A large learned model | the game needs legible, cheap, deterministic decisions; a black box cannot explain a month or be tested against a save |
| New dependencies | the four model files import nothing at all; the adapter imports only existing game modules |
| Money movement inside the model | money must stay on one path (`transferGold`); the model returns decisions, the game applies them |
| Any edit to an existing file | the hard constraint from Ahmed: new files only |
| Playing the player's ruler | the player is the king; the model advises and is blocked in code |
| A global "era switch" | adoption is per kingdom and driven by fit, resistance and contagion |
| War, armies, weapons | the design law: conquest is economic |
| `c_charity` effect | zakat/sadaqa (plan row B32) is not built; a transfer would have to go through `transferGold` with a conservation test |
| `r_reserve` effect | no treasury purchase path for staples from private holders exists |
| `b_stock_up` effect | no discretionary business stock-purchase order type exists |
| Automatic NPC handover for an absent player | a product decision, not a technical one; it changes what a player returns to |

The three disabled actions are still **scored** by the model (it should know they are good ideas). The adapter substitutes the next best enabled action and labels the substitution `~substituted_for_<action>`, so the reason survives in the log.

## 8b. Coverage: every part of the game as it exists on `main`

Read from `src/game` (70 modules), `src/net` and the reducer cases in `gameState.ts` on `main` at commit cfcf65d. Three answers per row: **covered** (a part of the model decides or feeds it), **not covered** (nothing in the model touches it, with the reason), or **needs a field** (the game must hand over the exact thing named). "Wired" means decisions are produced and the adapter can emit them; today only the tax decision is applied (`SET_TAX_POLICY`), everything else is a shadow proposal until a hook is applied.

| Part of the game | Where it lives on `main` | Covered by | Status and what is missing |
| --- | --- | --- | --- |
| Work, hiring, jobs | `laborOffice.ts`, `privateJobs.ts`, `payroll.ts` | `b_hire`, `b_reduce_crew`, `c_seek_work`, `w_switch_job` (model section 3) | Covered. Crew sizing (`crew.ts`) is stack-only, so `b_reduce_crew` is a proposal. Needs a field: a per-business unmet-order and stock number, which `main` does not expose (the adapter uses neutral values). |
| Wages | `wageSettlement.ts`, `wagePressure.ts`, reducer `SET_MINIMUM_WAGE`, `SET_SALARY_SYSTEM` | `w_ask_raise` (worker side); the wage level feeds `medianIncome` and the poverty line | Partly. **Not covered:** the ruler setting the minimum wage or the salary system. None of the ten ruler actions maps to those two reducer cases. Needs a field: per-job wage (minimum x `wageFactorFor`) so `medianIncome` is not flat. |
| Prices and the single price law | `pricing.ts` (B22), `economy.ts` bourse, `marketStory.ts` | Price level feeds `priceChange`, `livingShare` placeholder; `b_raise_price`, `b_cut_price` | Not covered on `main`. A business cannot set its own price under the single price law; those two actions have a stack-only hook (`npcMarket.ts`) and stay proposals. Needs a field: none until the price law admits a per-business ask. |
| Trade and the bourse | `economy.ts`, reducer `TRADE_RESOURCE`, `BUY_MATERIALS`, `src/net/worldBourse.ts`, `worldMarket.ts` | WorldLayer models goods and gold between kingdoms (model section 7) | Not covered for the ruler as a trader: no action trades on the bourse. WorldLayer is **not wired** to `src/net`; it needs kingdom summaries (`KingdomSummary`) built from net data, which is dormant offline. |
| Production and chains | `production.ts`, `chains.ts`, `toolService.ts`, `foodChannel.ts` | `outputMultiplier` from the presence stock scales output (section 7d); no production-mix decisions | Output scale covered. **Not covered:** what to produce, chain choices, tool recipes. The game's own rules decide these and nothing in the model proposes changes. Needs a field: the apply point for `outputMultiplier`, which is `combinedPaceFactorForWorkers` in `src/game/health.ts` (see the top of this document). |
| Food, famine, shortage | `needs.ts`, `people.ts`, `foodChannel.ts`, `mizanDetectors.ts` | `shortage` and `shortageTrend` inputs; `r_reserve`, `r_probe`; famine runs in the calibration | Covered as a signal. `r_reserve` is disabled (no treasury purchase path). Upgrade path: read `computeMizanGauges` / `runMizanDetectors` instead of the adapter's shortage proxy; not done. |
| Health and disease | `health.ts` (diseases, clinics, and `combinedPaceFactorForWorkers`), `institutions.ts` (clinic modifiers) | Nothing decides health; `combinedPaceFactorForWorkers` is where the presence output factor applies | **Not covered as a decision.** No decision in the model is about health, and the model reads no health field. Reason: health is rule-driven in the game (constitution, incubation, clinic capacity) and offers the player no choice the model could make. Needs a field only if a health-aware choice is wanted: a per-citizen sickness flag (`computeHealthView`). |
| Education and skills | `skills.ts`, `schedules.ts` (school shift), `institutions.ts` (school modifier) | `w_upskill` (a proposal) | Not applied. `skills.ts` grows skill by practice months only and there is no training reducer action, so `w_upskill` has nothing to call. Needs a build: a training action, or the model's choice is advice only. |
| Building and expansion | `construction.ts` (istisna), `privateLand.ts`, reducer `PLACE_THEME`, `BUY_CUBE`, `RESOLVE_LAND_REQUEST` | `r_invest_place` and `b_expand` with a cell from the influence map; `c_start_business` | Covered as proposals with a chosen cell. `concessions.ts` (`r_subsidize`, `r_grant_concession`) is stack-only. The trust drag and presence stock act on these choices. |
| Credit and banking | `bank.ts` (qard hasan terms, bank trust), reducer `TAKE_LOAN`, `REPAY_LOAN_FULL`, `insolvency.ts`, `closureSale.ts` | `b_borrow`, `b_close` (hook `closureSale.ts`, main); bank trust is a single king-level number | Covered for the borrower. **Not covered:** the lender side (no lending option exists in the model; the bank is a rule). Private banks and the central bank are stack-only. |
| Taxes and the treasury | `taxPolicy.ts`, reducer `SET_TAX_POLICY`, `advisor.ts` ledger summary | `r_raise_tax`, `r_cut_tax`, tax bite on approval, `taxApprovalPenalty`; the only action on the apply whitelist | Covered and wired. Verified that main's satisfaction already includes the wage tax, so the adapter sets `approvalIncludesTax` true. `livingShare` is a named placeholder (0.7). |
| Laws, decrees and policy | `decrees.ts` (decree log), `advisor.ts` faxes, reducer `SET_FAX_STATUS` | `r_probe` (read the books); the decree log is where an applied decision should be recorded (`logDecree`) | Partly. **Not covered:** no action creates a decree or law. Wiring note: log any applied model decision through `logDecree` so the ruler can see it. |
| Housing, camp and arrivals | `housingOffice.ts`, `arrivalCamp.ts`, `livingAllowance.ts` | Nothing | **Not covered.** These run by fixed rule (queues, capacity grants, the living allowance with its cap). The model's `r_stipend_floor` maps to `centralBank.ts` (stack-only), not to `livingAllowance.ts` on `main`; mapping it there is possible but not done. |
| Religion, prayer, charity | `prayer.ts` (times, mosque capacity, efficiency bonus), reducer `PRAYER_CITIZEN_COMPLETED` | Culture trait `piety`; `c_charity` (disabled) | Prayer is not covered: fixed table, no choice. Charity is scored but disabled until zakat/sadaqa (plan row B32) exists. Halal mechanics are respected by omission: the model never moves money and has no interest-bearing option (`b_borrow` is qard hasan). |
| Festivals | not found in `src/game` or `src/net` | Nothing | **Not covered, and the game does not have them.** Nothing to attach to. If festivals are built, they belong in the Culture inputs as an event that moves `generosity` and `voiceHeard`. |
| Calendar and seasons | `clock.ts`, `prayer.ts` (`calendarMonthForDay`: 12 months of 30 days) | Culture and Era run on month counts | **Not covered for seasons.** The game's calendar drives only prayer times; no module models a harvest or flood season. The Nile preset in `Culture.ts` is the model's own and is not read from the game. Needs a field: a season index per month, if production should vary. |
| Marriage and children | `marriageOffice.ts`, `family.ts`, `aging.ts` | Nothing | **Not covered.** Marriage runs by an eligibility gate and a monthly cap; births and ageing are rule-driven. The model has no marriage or family decision. Needs a field only to make leaving a household decision: household membership (`getHouseholdMembers`). |
| Death and inheritance | `mortality.ts`, `inheritance.ts`, `faraid.ts` | Nothing | **Deliberately not covered.** Inheritance follows faraid shares exactly (a religious rule with no discretion), deaths are probabilistic rule. A decision model must not choose here. |
| Migration between kingdoms | `visas.ts`, reducer `APPLY_VISA_DEPARTURE`, `APPLY_VISA_ARRIVALS`, `SET_BORDER_OPEN`, `provinces.ts` (internal regions) | `c_defect` with resolve, the per-person barrier and rival attraction; WorldLayer migration | The mover **exists on main** and is dormant offline (needs neighbours from `src/net`). The game's own picker (`pickVisaApplicants`) uses fixed triggers (satisfaction under 45, a destination 15 reputation points higher, 3 a month). Needs a field: a way to hand the model's chosen citizen to that reducer. `SET_BORDER_OPEN` is not covered. |
| Reputation and diplomacy between rulers | `GameState.reputation`, `src/net/worldEmbassies.ts` (alliances, fees), `worldVisas.ts` | Ruler-side `r_seek_pact` (stack-only hook); reputation read into the world summary; WorldLayer news and reputation travel | Partly. Own reputation is read from `GameState.reputation`. **Not covered:** embassy plots, alliance proposals and fees (`SET_EMBASSY_PLOTS`, `APPLY_EMBASSY_FEE_PAYMENT`). Nothing in the model decides them and it needs neighbour data that is dormant offline. |
| War | none by design | Nothing | **Not covered, on purpose.** The design law is no war, weapons or army; enmity is economic only. |
| Social classes | `classes.ts` | Nothing | **Not covered.** Classes are derived from income and businesses. The model reads wealth and `gini` directly and does not use the class labels. |
| Conversations and the why-line | `conversations.ts` (seed), `decisions.ts` (mood, `explainCitizenDrive`), `priors.ts` (`appendDecisionLog`) | `Decision.reasons` and `ranked` carry the signed why for every choice | Complementary, not replacing. `explainCitizenDrive` stays for its own card. Wiring: write each applied decision through `appendDecisionLog` so the game's "why?" line and audit trail show the model's reasons. Petitions have no sink on `main` (R3). |
| Existing health of the economy | `mizanGauges.ts`, `mizanDetectors.ts` | Read-only; the model reads none of them | Not covered. They are the better source for several adapter proxies (shortage, access gap, class inflation). Replacing the proxies is a clean follow-up. |
| Saves, networking, graphics, audio | `save.ts`, `goldenSave.ts`, `cloudSync.ts`, `world3d`, `audio.ts`, `wardrobe.ts`, `themePackages.ts` | Nothing | Not covered, not decision logic. Wiring note for saves: `AdapterMemory` (blackboard, leave resolve, confidence, drive, norms, culture, era, knownness) must be persisted between months or nobody ever leaves and the presence stock resets. |

Modules on the stack tip but not on `main` (`judgment.ts`, `mind.ts`, `concessions.ts`, `centralBank.ts`, `npcMarket.ts`, `contracts.ts`, `crew.ts`, `board.ts`) are used only as named upgrade paths, never imported.

## 9. Calibration: what the run showed

The plan below was written before anything was run, with the acceptance bands set in advance so that a number could fail. It has now been run against a toy society in `tests/noor-brain-calibration.ts`: 120 households, 10 shops, one NPC ruler, a basket price, a treasury, a culture and an era, advanced month by month with the model making every decision. Last result: **19 of 21 measures inside band, 2 outside**.

| # | Measure | Result |
| --- | --- | --- |
| 1 | Determinism and cost | replay of 60 months identical; 0.059 ms per actor-month; 141 actors |
| 2 | Single-kingdom shape, 240 months | population 1.000x, basket 0.82-1.00, approval 0.538-0.594, gini 0.132, treasury low 50.6, 0 hunger months, 0 defections, 83 petitions, 32 shops |
| 3 | Action mix | w_stay 64.6%, b_borrow 10.5%, c_seek_work 7.6%, c_save 6.9%, b_hold 5.0%, c_charity 1.8%; 19 of 32 actions ever chosen (was 12 before the shortlist was removed) |
| 4 | The ruler's hand | mood gap vs baseline 7.08 during the rise, 13.18 twelve months after the cut; complaints+exits 8 in the 12 months of the rise against 6 in the same months without it (was 0 against 0) |
| 5 | Culture drift | largest one-month move 0.011; largest ten-year drift 0.764 (indulgence), 0.747 (uncertainty avoidance); 60 history entries |
| 6 | Era spread | advanced 1.00 by year 5, middle 1.00, resister 0.00; at 0.4x rate advanced 0.94 and middle 0.60 at year 5, 0.99 at year 10 |
| 7 | World balance | gold conserved to the unit (4350 to 4296 in treasuries, 54 moved to private wealth), population conserved, largest monthly move 0.000, largest trade lot 6.2, a barely-known kingdom judged 15.0 from neutral |
| 8 | Thresholds | above the poverty line: 48% stay, 31% save, 14% seek work, 4% give, 2% leisure; below it: 90% seek work, 7% stay, 3% save (a household with nothing to spare cannot give or take an evening). 2.9% of person-months below the line, 38.7% past the dissatisfaction line (a forced famine run; see below). Past the line: petitions and voice appear, and 1% of the poorest start to leave |
| 9 | Presence (new) | two years of governing: trust 0.50 to 0.61, satisfaction 0.50 to 0.55, reputation 50 to 53. Then two years absent: 0.42 / 0.47 / 47. Fourteen months of absence give back twenty-four of governing |
| 10 | Leaving (new) | see the curve below |
| 11 | The road out, bounded | left alone 0% gone; hated ruler alone 0%; hated ruler plus famine 0% through month 36, first departure month 38, 14.2% gone at 60 (the bar to act now falls with poverty and distrust never taxes leaving; research section O). Before those fixes it was 9.2% at 36 and 35.0% at 60 with a different bar; one, six or twelve famine months 0% |

**The two that drifted, and what I think each one means.**

1. *Approval never goes below 0.538 when the kingdom is left alone* (band was 0.0-0.5). The toy cannot produce an unhappy kingdom by itself, which is the toy's limit. It was tested rather than assumed: a forced famine (harvest at 40% from month 12 to 60) takes approval to 0.153 and 38.7% of person-months past the dissatisfaction line, and past it petitions, speaking out and leaving appear. The far side of the line is shown by a run, with the caveat that it needed a forced famine.
2. *One action takes 64.6% of all actor-months* (band was 5-40%). The toy gives a person two states and few things to do, and `w_stay` is the idle action of a role whose employed workers have little to react to. **The toy is the likelier cause**; removing the shortlist raised the number of actions ever chosen from 12 to 19, which is the model doing what it should. If the mix looks like this after wiring, the model is being asked to choose in a world with too few options.

The third drift of the last run (a 15-point tax rise produced no complaints) is fixed in the mechanism, not the number. Before: complaints and exits 0 against 0 in the 12 months of the rise, because the shortlist excluded petitioning until it overtook staying put, and the tax bite never moved approval. After: the rise lowers approval directly (a 15-point rise at the default cost of living costs 0.0525 of approval; a household with a thinner margin loses more), the petition score rises about 10% (0.260 to 0.286 for a citizen at approval 0.55), and the toy shows 8 complaints and exits against 6 in the same months without the rise. Section M of the research doc lists the nine places a small effect was dying and what replaced each one.

**Model fixes the run forced** (each one a flaw the toy exposed, not a number tuned into a band):

- `peers_doing` read a missing measurement as 0, so a citizen in a new kingdom believed nobody else ever saved. It now reads 0.5, and the code says so.
- Early adopters needed a lottery win before a practice could spread at all; adoption now seeds continuously from how useful the practice looks, so a fit kingdom starts in months rather than maybe never.
- `stepCulture` and `stepEra` take a `rateScale` dial, used only by the calibration to measure how fast a culture or a practice can move, so the answer is a measurement instead of a guess.
- `impliedPrice` had the scarcity direction inverted; it is need over supply now.
- The thrift sign in `needsOf` was wrong.
- Gold settled from a trade into nothing; it lands in the destination's private wealth, and the world check now proves conservation to the unit.
- `c_defect` could be chosen on a single bad month; it is now gated by accumulated resolve.
- Resolve could ratchet upward from rare bad months and never come back down; it now cannot exceed what the present pressure supports, which is why a hated ruler with a full market loses nobody and a real collapse still empties a third of the kingdom in five years.

**Toy fixes, labelled `TOY FIX` in the script:** mood is a level that drifts toward the month rather than a stock that accumulates (without this, approval pinned at 1.00); the unemployed take odd jobs instead of earning nothing (without this, two thirds of the toy sat at zero silver and the poverty line swallowed the kingdom); wealth starts low enough that some households begin below the line; opening a shop needs more capital than a month's savings; and a famine can be forced, which is the only way to see the leaving curve at all.

Run it with:

```
npx tsx tests/noor-brain-calibration.ts
```

## 10. Risks and flags

| Flag | Detail |
| --- | --- |
| main-valid | `advisorBriefing`, `computeMonthLedgerSummary`, `normalizeTaxPolicy`, `TAX_POLICY_MAX_PERCENT`, `SET_TAX_POLICY`, `priceIndex`, `ageYears`, `privateCubes`, `sellClosedBusinessStock`, `getStaffedWorkplaceSlots` |
| stack-only | `concessions.ts`, `centralBank.ts`, `crew.ts`, `judgment.ts`, `mind.ts`, `npcMarket.ts`, `contracts.ts`, `board.ts`, `conversations.ts`, `visas.ts`, `provinces.ts` |
| Placeholder numbers | `reputation: 50`, `borderCost: 0.4`, `capacity = population * 1.1`, all institution strengths, and the culture conditions listed in §5 |
| Save compatibility | `AdapterMemory` must be absent by default so the default state hash stays `c34fe645` |
| Determinism | no `Date`, no `Math.random` in the five model files; every draw is a seeded PRNG |
| Performance | `citizenSlice` is the only dial that matters; the world step is O(kingdoms squared) |
| Money | the model never moves gold; cross-border settlement waits for a real money path |
| Culture honesty | Egypt, Saudi Arabia and Lebanon have no Gelfand tightness score, so those values are authored, not measured |

## 11. Self-check

```
npx tsx tests/noor-brain-test.ts
...
RESULT: 128 passed, 0 failed
```

The checks cover: determinism, the ruler guard (player, caretaker, NPC, absent mode), advice, the tax bite reaching subjects, culture growth, trait death and birth, imprint fade, contact between cultures, era adoption spread, naming, effect scaling, resister squeeze, gold conservation, capped mutual gain, trade caps, two-way migration, news decay, reputation bounded by knowledge, price nudge limits, memory caps, **the two thresholds on both sides of each line**, **the ruler's presence accruing and decaying**, and **leaving: bounded, informed, costly and reversible** (including that ten unhappy years are not a departure and that resolve cannot exceed what the present supports).

## 8c. Where the speech, closeness, memory and recall pieces hook in

Added after 8b, for the pieces built later. Each row names a real file and function read from the live tree on `main` (default branch, `src/game`), and says whether the hook is **main-valid** (the file and function exist on `main` today) or **stack-only** (it lives on a branch that is not on `main`, so the hook is a proposal).

| Piece | Hook on the game side | Status |
| --- | --- | --- |
| A character's line when he speaks (`Thought.ts`, `Generator.ts`, `Gate.ts`, `GateMeaning.ts`) | `src/game/conversations.ts`, `generateMonthlyConversations(input: ConversationGenInput)`: the model decides what a citizen means and the words are built from that instead of the game's fixed topic strings. `CONVERSATION_TOPIC_KINDS` is the topic vocabulary to map onto. | **main-valid** for the pass; the text is not wired, so a line stays a proposal until that pass changes. |
| Closeness as its own axis (`Closeness.ts`) | `src/game/personality.ts`, `affinityScoreBetween(citizen, otherId)` seeds `Mind.closeness` on first meeting, and `applyAffinityDeltas` is where a meeting's effect is already written, so `meet()` belongs beside it. | **main-valid** |
| What was said, who was there, how it ended (`Memory.ts`, `Recall.ts`) | `src/game/conversations.ts`, `ConversationBookEntry` and `MAX_CONVERSATION_LOG` are the game's existing record of talks; the episode book is written from the same pass, and `formatConversationBook` is where a player-facing record is already rendered. | **main-valid** for the record; nothing consumes `Recall.ts` yet. |
| A character referring to the past in his own words | Needs the sentence-boundary work (thought document, wave 5). Until then `Recall.ts` supplies the facts and nothing phrases them. | **stack-only**: no phrasing step exists on any branch. |
| Names out of the vocabulary, topic density, the meaning checks | No game hook needed: they are checks on text before it is shown. | **main-valid** (no game file required) |
| Length from state, register from listener | `src/game/personality.ts` already holds trait and affinity numbers that map onto the stance fields (`urgency`, `fear`, `need`, `closeness`, `rank`); the mapping itself is not written. | **main-valid** hook, mapping missing |
| Objectives and their chain (`Objectives.ts`) | `src/game/decisions.ts` and `monthlyProcessor.ts` are where a month's decisions are taken; `src/game/advisor.ts` is where a decision reaches the player. The chain writes deeds through `Memory.recordDeed`, so it needs the same episode book as the conversations. | **main-valid** hook; no caller yet |
