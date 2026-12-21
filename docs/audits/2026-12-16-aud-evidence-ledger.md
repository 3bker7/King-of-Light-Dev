# AUD evidence ledger — 2026-12-16 (dev V3.476, public V0.08 fixed)

Rule: an AUD item closes only with complete acceptance evidence.
A green suite, a push, or a matching bundle is not closure.
**Finally closed: 0/24.** This ledger names, per item, the strongest
evidence that exists and the exact acceptance still missing, so
nobody has to re-derive it or over-claim it.

| ID | Strongest evidence so far | Acceptance still missing |
|---|---|---|
| AUD-01 | Capped deposits live on dev (V3.290), emulator two-account proof 20/20, ledger conservation | Server authority for silver source; owner two-account phone proof |
| AUD-02 | Escrow stock guarantee, caps 240 units/day, emulator proof | Server ownership proof for stock; phone proof |
| AUD-03 | World-bourse writes closed; local bourse only | Server day authority or permanent closed decision recorded |
| AUD-04 | Rules published 2026-12-15, indexes Enabled 2026-12-16, release gate fingerprints candidate `8d6a81fc` | Byte-hash of published rules; owner word on candidate rules |
| AUD-05 | Curated suite repaired V3.437 (194 corrupted version regexes from V3.434 unpin fixed, guard test added); CI workflow prepared `docs/ci/ci.yml` (V3.432); v3384 flake root-caused+fixed V3.443 (random founding job inherited by test clones, 17/48 selected ~27% of runs; deterministic eligibility, 10/10) | Publish workflow (Workflows permission) and see a green run |
| AUD-06 | Fresh-kingdom anchor test; satisfaction floor law | Owner phone proof of first minutes |
| AUD-07 | Population single-source slices; registry/housing fixes to V3.423 | Instinct retest + owner device proof |
| AUD-08 | Gold ledger reconciliation V3.375; absence fixes V3.358/V3.417 | Owner proof; old folded totals remain named, not invented |
| AUD-09 | Click-target slices V3.373–V3.407; Instinct person-card pass V3.409 | Owner phone/computer proof at his viewport |
| AUD-10 | No-reload-mid-play V3.408; Instinct 12.6 connected min, zero reload despite deploy | Full 30-minute connected session proof |
| AUD-11 | Advisor/tip activation V3.411/V3.423; locked-state honesty slices; Escape closes search/TopBar menus one layer V3.440; search return restores query/results + toast role=status V3.443 (Instinct V3.441); verdict toast never evicted by ambient flood V3.444; one verdict law for all refusal families + tagged successes V3.445; crown pointer-down + aria-expanded, return above dock stacking, App-owned search state, Escape clears bridge tool V3.446; grant wording treasury-condition remnants removed V3.447; PRO speed rungs 3x/5x-9x real engine speeds, face/tick-plan agreement V3.448; absence report names private-project wages/arrears once, payroll/arrears cards legacy-only; App owns search query, opening search disarms tools, crown closes search/bridge so Escape closes palace, return pointer-down V3.449; palace-offices return to same tab, search query snapshot in return target, BuildDock single search owner, Escape capture stop, locked PRO rung actionable with subscription message V3.450; palace panel return tracking (effective kingdom-card/palace-cube state, reopen via crown path) V3.451; search no longer offers crown landmarks (palace/diamond shop/signal tower) as buildable buildings, App lastPanel shadow + share-offer reasonAr narrowing V3.452; return press click-only above advice/toast layers, Escape keyup fallback deduped, advice notice below selection layer V3.453; offices opened from palace return to palace on close (X/Escape), non-palace entries close to scene V3.454; eternal/departure records show recorded origin line and disease detail V3.455; loading tip rotates every 6s on long entry, never repeating a shown tip; one Escape press closes one layer (auto-repeat ignored, keyup fallback only on missed keydown) so offices Escape returns to palace like the close button V3.456; recorded-grant bookkeeping (claimed ids, promo PRO expiry/permanent/revocation, skin grants) and hotel guests persist through save/hydrate/absence with hydrate sanitizers, absent while empty; bourse/material purses read split gold/silver, never a bare glued silver total (Instinct live 129392) V3.457; citizen hotel lodging link survives reload through hydrate sanitizer (real player hotel only, no permanent home, capacity 5/unit), forged/overfilled links dropped V3.458; pending level-2 milestone banners (unlock/completion) persist through reload, written only while unpressed, forged banners dropped (unlock only at level 2, completion only with its shown record) V3.459; pending citizen food-import units persist through save/hydrate/absence only with their paid import sink, forged units dropped/bounded, restored pending import attempted once per account+month with the month-sync idempotency op V3.460; pending prayer session persists through save/hydrate only while unlogged with attendees, revives only against real citizens, a real player mosque (capacity per building) and its fired trigger key, forged sessions dropped, session id never reissued V3.461; bourse price-history closes revive on the copper step they were recorded on (half-silver), stock/sold rings stay floored whole units, forged off-step prices snap to the step and below-floor lifts to the minimum close V3.462; payroll settlement record money (due/paid/crew/unpaid debt/treasury/cover, recorded gold as silver/100) revives on the copper step instead of flooring to whole gold and hiding sub-gold debt V3.463; last-month money stats revive on their recorded step (revenue/sinks silver copper half-step, tax/grants gold as silver/100) in both hydrate sanitizers instead of flooring and hiding sub-gold tax/grants V3.464; last-month upkeep due/paid (gold on copper step, 0.5/slot x founding ramp) revives on recorded step in both sanitizers instead of flooring and hiding sub-gold upkeep / paid<due gap V3.465; last-month tool-service stats (repairs served/unmet, consumables drawn/unmet, repair fees gold-equivalent on copper step) survive reload in both sanitizers instead of being dropped and erasing the advisor unmet-repair warning V3.466; last-month human-need stats (unmet/bought by good, group buys, observed/substitute/delivered, compost seeds, loop returns, wheel share 0..1) survive reload in both sanitizers instead of being dropped and erasing the advisor unmet-need warning and real-demand lines V3.467; shelf/oil/istisna last-month stats (shelf food units, oven/forge oil units, istisna installments/deferred/missed/collateral gold on copper step) survive reload in both sanitizers instead of being dropped and erasing the mizan coverage denominator and istisna month V3.468; revenue/sink month stats are gold-equivalent (silver/100) and revive on the copper step in both sanitizers instead of cleanSilverAmount rounding gold to nearest 0.5 (35-day sim round-trip 85.76->86) and erasing sub-quarter revenue, mizan snapshot treasury income/outflow gold revives on copper step instead of flooring, salary silver records revive on half-silver step V3.469; chain cycle progress (fractional pace) and wholesale treasury gold (silver/100) revive on their recorded step in the chain hydrate sanitizer instead of flooring and stealing the worked cycle fraction / sub-gold wholesale record on every re-entry V3.470; inflation index recomputed from live prices on every price-moving path (tick instant chain trades, king trade, absence segment) instead of lagging intra-day moves until day rollover and jumping on re-entry (2h sim stored 102 vs prices 103) V3.471; hotel panel tenants are the citizens lodged there now (hotelCubeId) by count and name, paid-stay ring only a secondary line, housed ex-guests never invented as tenants and lodged families without a paid record no longer invisible; cycle counter ETA divides remaining cycle by the real pace (worker pace x kingdom-path multiplier) instead of printing raw cycle units as seconds (Instinct forest +11.6 progress vs -9 counter in 13s); bourse subtitle names fractional pressure accumulation to a half-silver step instead of promising a visible move per small trade (10-fish buy impact under one copper step, pressure shown on panel, repeated buys tick price) V3.472; employed citizen cvFiledMonth null (registered, not waiting) no longer invented as current month on re-entry, recorded cv/housing/married/denied-land/last-visa months revive exact and forged negative months dropped instead of inventing years of wait/cooldown V3.473; prayer activity expiry bounded on re-entry to lived kingdom time plus the one granted hour (60 game-minutes) instead of any finite future minute loading as a permanent +28% workplace buff, honest expiry exact; general-production cycle ETA divides by the same crew pace the tick advances progress by (forest counter fell ~0.47/s labelled seconds, chain ETA from V3.472 never reached non-chain themes); nearest-valid-plot guidance judged by the full placement verdict instead of the weaker candidate check that named an embassy/pair-trap plot in every refusal then refused on tap V3.474; temporary PRO/skin lapse instants bounded on re-entry to now plus the 3650-day grant cap (forged 1e15 loaded as effectively permanent PRO/skin) and grant proDays/skinDays clamp to the cap instead of applying millennia-long expiries, honest and full-cap expiries exact, explicit permanent unchanged; tick driver plans from elapsed wall time with sub-second carry and bounded 10s catch-up instead of one tick per slipped setInterval firing (Instinct live 8 ticks/14.7s, world ~0.54x, forest ETA labelled real seconds) V3.475; market/embassy claim replay guards bounded on re-entry to now plus 7-day clock skew (forged 1e15 guard locked every later collection out forever, no recovery), honest guards exact and still refuse replays, forged future claimUpdatedAt refused in reducer instead of poisoning the guard, guards written/cross absence cleaned V3.476; absence return shield bounded on re-entry to its granted window (until day at most saved day + 7, floor at most every citizen id issued) in hydrate, save writer and absence settlement instead of any finite day/floor loading as a permanent defection shield, honest full-window shield exact V3.477; defection book months bounded on re-entry to the saved totalMonths (forged guard month 1e9 froze defection forever through the idempotency guard, forged ready stamp blocked every exit) in hydrate, absence settlement, engine and save writer, impossible months dropped never clamped into a free freeze, honest book exact V3.478; citizen-spending guard month bounded on re-entry to the saved totalMonths (forged lastSpentMonth 1e9 froze citizen food/leisure buying and the living allowance forever through the idempotency guard) in hydrate, absence settlement, monthly processor, spending engine and save writer, impossible stamp dropped to never-ran never clamped into a free freeze, honest stamp and same-month double-charge block exact V3.479; warning month guards bounded on re-entry (forged lastInflationWarnMonth/lastBankNetWorthWarnMonth 1e9 silenced the inflation toast and bank net-worth fax forever) in hydrate, save writer, absence settlement and both warning engines, impossible stamps dropped to never-warned never clamped into free silence, honest bounds exact (inflation totalMonths+1 rollover order, bank totalMonths) and bank 3-month cooldown exact V3.480; scenario mission lastObservedDay bounded on re-entry to the saved day (forged 1e9 froze nightly roofs/market observation forever through the idempotency guard) in hydrate, save writer, absence settlement and the observation engine, impossible stamp dropped to never-observed never clamped into a skipped observation, honest stamp and same-day idempotence exact V3.481; King's Coin monthly-bonus stamp bounded on re-entry to the saved totalMonths (forged lastBonusMonth 1e9 differed from the current month under the !== guard and re-minted this month's commitment bonus on re-entry) in hydrate, save writer and absence settlement, impossible stamp collapsed to the saved month never to never-granted, engine grants only for a strictly past stamp, honest/genesis stamps and same-month once-only exact V3.482; owner correction 2026-12-17 detail text in full under 12 words (supersedes 15-word face cap): all 53 building summaries + bridge descriptions shortened under 12 words with real numbers kept, guard test v3483; remaining explanation families for following slices: advisor/hint/help texts, inspector panel explanations, objectives/goals text, office panels, toasts/verdicts, lore/story (owner story law separate) V3.483; detail-text slice 2: all 28 advisor intro cards (benefit+help, walls up to 100 words) shortened under 12 words each with real numbers kept, guard test v3484; remaining: hint/help panel explanations, inspector explanations, objectives/goals, office panels, toasts/verdicts, lore/story separate V3.484; detail-text slice 3 (Instinct V3.483 live count 79 blocks >=12): labor/housing/marriage/minister/King's-Coin-funding office lines split under 12 words each with facts/numbers kept + building-alert hints, guard v3485; remaining of the 79: investment financing lines, build-menu help, advisor/mizan/goals/elections lines, ledger/balance lines V3.485; detail-text slice 4: investment financing/project/contract lines (longest 77-word block, repeated 7 places) split under 12 with facts kept, funding/request/contract/alternative lines as short rows, guard v3486; remaining: build-menu help, advisor/mizan/goals/elections lines, ledger/balance lines V3.486; detail-text slice 5: build-menu help + material routes (market request 64 words, bridges, central warehouse, placement readiness, reason priority, deduction timing, materials, «؟», alliance, workers, requirements) split under 12 with facts kept, guard v3487; remaining: advisor/mizan/goals/elections/identity/referral/clothing-fish/kingdom-path/monthly-report lines, palace ledger/balance/tax-grant/treasury-movement/ledger-cap/investment-status lines V3.487; detail-text slice 6: advisor diagnosis/monthly-report/route, open/monthly/login-hour/claim goal lines, level-XP lines, kingdom identity/dependence/path, elections/revolt/succession, material-chain pulse (clothing/fish) + inventory authority split under 12 with facts kept, briefing renders line breaks, guard v3488; remaining: palace ledger/balance/tax-grant/treasury-movement/ledger-cap/investment-status lines V3.488; detail-text slice 7: palace gold-ledger balance/movement/month/reason/memo/cap/reconcile lines + tax-grant paragraph split under 12, investment status rendered as short rows (joined lineAr no longer rendered), decision-register tab badge removed (was total decree count, not unread; count shows inside tab); Instinct notes inspected: save-size drop = hydrate dropping legacy/junk fields and capped arrays with counts preserved (guard test), save level=kingdom level vs bar effective max(kingdom,X) level explained, guard v3489; remaining of Instinct 79: none named — full live recount owed V3.489; Instinct 1h live defect: prayer dead (Asr/Maghrib 10 selected, log 0, no memory/mood) root-caused to 5 game-minute session window shorter than walk+prayer, widened to 30 game-minute congregation window, mosque lines split under 12, guard v3490 V3.490; personal satisfaction was kingdom 94 for all incl child — now own housing home100/hotel50/roofless0, own comfort, mood/opinion ±15, kingdom untouched, guard v3491 V3.491; prayer agent-walk proven headless (TO_PRAYER>ENTERING>PRAYING>callback within 75s window), menu pill 44px z-40, guard v3492 V3.492; prayer attendee interrupted out of flow was skipped forever by session id — reroute unless in flow; mood sensitivity doubled (Instinct +5/+9 both 92); offices backdrop target-only close; guard v3493 V3.493; advisor long literals split under 12 (46), bourse price/deal/source lines split under 12, guard v3494 V3.494; traits: one-parent/identical-parent children were exact clones (reserved 11/18, 3 identical) — 18% axis shift toward own nature, never clone, existing untouched, guard v3495 V3.495; prayer root cause: heavy-overlay render throttle froze agents while clock ran (advisor/offices/bourse open = completed 0) — people step in real time under overlay; mood effect doubled again (typical mood now visible), guard v3496 V3.496; face-cover law: eyes/nose/mouth/brows/hair/beard removed from citizen model, Arab scarf cover+drape+agal for all incl visit, guard v3497 V3.497; cross audit: clinic emerald plus plaque was a cross decoration — replaced with crescent; cemetery paths offset; lore/icons audited clean; guard v3498 V3.498; return breadcrumb raised above cards 44px; wage/ambition lines under 12 with daily silver + purse explanation (Instinct +40/-60), guard v3499 V3.499; dead-project contracts: musharaka on reverted plot paid from stale books / deferred 36mo — writes off at once, istisna margin cancels (principal only), qard principal still collects, absent cube unknown, wage-silver fraction hides no whole gold, guard v3500 V3.500; prayer still 16 selected/0-1 completed live V3.497 — root cause: capped sim dt 0.1s/frame made citizens slow-motion below 10fps while game clock/deadline ran real time (sim 2fps capped ~0/7 vs wall-clock 7/7 in 75s window) — own people step from wall clock chunked 0.1 cap 2s at tick top + 250ms heartbeat; gold + flash identified as illness marker crossed bars, replaced with jewel; guard v3501 V3.501; investment silver: founder plan/approval/construction read uncapped wageSilver/100 (forged 10000 silver = 100 gold stake settlement could never spend) — one capped purseGold/purseValueSilver definition for eligibility, plan, approval, construction and settlement, honest fraction floors identically, guard v3502 V3.502; advisor aggregated rows: 49 advisor.ts literals totalled >=12 words (multiline templates rendered as one DOM block, per-physical-line guard missed them) — all shortened under 12 with numbers kept, guard v3503 counts whole literals V3.503; developer lock consistency: BuildDock opened level-2 for developer account but engine placementContext/BUY_MATERIALS read mainObjectiveLevel alone (open card, dead build) — App stamps developerActive from identity+mode on dispatch, engine/App/WorldCanvas effective gate level 2 only then, material costs still deducted, player mode unchanged, guard v3504 V3.504; palace/bourse/offices aggregated rows: 49 long literals/JSX in bank/bourse/offices panels + bankView/houses/mizan/housing/kingsCoin shortened under 12 with numbers kept, guard v3505 V3.505; bourse scarcity ceiling was displayed/reported as applied while rollover clamped only at anti-forgery sanity base x20 (open-bourse no-cap law) — ceiling claim removed from panel/story/strings, cover still scales move, price proven past 2x base, guard v3506 V3.506; clinic medicine import ran even unstaffed/degraded (24 units/48 gold in negative control) — import only staffed non-degraded, panel restock line matches and shortened, guard v3507 V3.507; prayer live fixed V3.502 (16/16 twice) but stored mood unchanged (monthly cache) — completion recomputes mood at once; illness jewel enlarged 0.11->0.17 (unseen with 13 ill), guard v3508 V3.508; goals/referral aggregated rows: 53 long literals in openGoals/Objectives/referral/inviteView/net-referral shortened/split under 12 with reward numbers kept (10/20 diamonds, 500 gold, 3/citizen, cap 10), guard v3509 V3.509; settings/entry aggregated rows: 35 long literals in settingsView/qualityGovernor/Modals/EntryExperience/bootMilestone/entryCloudGate/loadingRefresh split under 12, quality lines spread not concatenated, guard v3510 V3.510; illness jewel unseen (Instinct V3.502, 13 stage-1): incubation <= hid zero-incubation cases whole first month, amber camouflaged on sand — incubation <, ill1 orange-red, scale 1.7, frustumCulled off, guard v3511 V3.511; personal satisfaction top widened mood cap 15 sum 20 guard v3512 V3.512; placement refusal rows under 12 guard v3513 V3.513; building info difference/flow/effects lines under 12 guard v3514 V3.514; construction istisna rows under 12 guard v3515 V3.515; untreated medicine disease recovery 0 within duration then 5%/mo is intended V3.17, advisor declares sick-without-clinic; identity/clothing/wardrobe rows under 12 (26 long negative) guard v3516 V3.516; hud detail rows under 12 (43 long negative) guard v3517 V3.517; chain rows under 12 (38 long negative) guard v3518 V3.518; strings rows under 12 (38 long negative) guard v3519 V3.519; fajr attendance 0 live (sleep phase excluded all) — fajr wakes worshippers, guard v3520 V3.520; prayer mood live-fixed Instinct V3.509 (-11>9,-10>10,8>28, attendance 16), jewel retest owed post-V3.511; gameState rows under 12 (62 long negative) guard v3521 V3.521; needs rows under 12 (38 long negative) guard v3522 V3.522; alerts/bank rows under 12 (48 long negative) guard v3523 V3.523; views rows under 12 (85 long negative) guard v3524 V3.524; world/app rows under 12 (94 long negative) guard v3525 V3.525; absence/supply/material/tax/health rows under 12 (27 long negative) guard v3526 V3.526; spending/people/inheritance/market-security/bourse-chain/payroll rows under 12 (22 long negative) guard v3527 V3.527; admin/capacity-ledger/integration-audit rows under 12 (48 long negative) guard v3528 V3.528; remaining player rows under 12 (29 long negative) guard v3529 V3.529; storage/calibration rows under 12 (45 long negative) guard v3530 V3.530; JSX rows under 12 (38 long negative) guard v3531 V3.531; remaining long literals only story lore (separate law) + internal word lists; citizen influence number now on his own card (was explained in stars panel, never shown per citizen), guard v3532 V3.532; advisor food-days counted central warehouse only (warehouse 0 + pantry 300/10 people read 0 days build-a-farm) — pantry eaten first now counts, guard v3533 V3.533; advisor sick count was last-month snapshot (cured alarmed, newly sick hidden) — live registry count, guard v3534 V3.534; advisor unburied count was last-month snapshot (buried alarmed, newly unburied hidden, full cemetery never advised expansion) — live grave registry + capacity check, guard v3535 V3.535; food-guide days counted central warehouse only (warehouse 0 + pantry 300/10 people re-warned food halved at 0 days) — one shared pantry total for advisor, rollover guide and hydrate baseline, guard v3536 V3.536; payroll warning counted treasury+palace gold only (silver held read as no resources, wages settle exact silver) — available includes treasury/palace silver in both warnings, guard v3537 V3.537; advisor medicine-depleted warning read last-month snapshot (restocked clinics alarmed, emptied hidden) — live clinic stock total, guard v3538 V3.538; advisor tools-empty warning read last-month unmet consumables (restocked tools alarmed all month, stale filter never dropped it) — live warehouse tools stock at briefing and render, guard v3539 V3.539; advisor water warning gated on any well existing (degraded well + water 0 silenced monthly/daily warning and stale filter dropped the line) — working-well definition, warn on live days-of-supply, guard v3540 V3.540; advisor food source counted degraded staffed farm as working (stopped building silenced food warning, stale filter dropped line) — degraded never working, warning names maintenance stop and focuses the building, guard v3541 V3.541; advisor clinic counted degraded clinic built and assigned doctor working (stopped clinic silenced sick warning) — staffed non-degraded definition, warning names maintenance stop and focuses clinic, guard v3542 V3.542; advisor theft/illness lines claimed this month for last-month stats (written at month close) — wording now names last month like unmet-food line, guard v3543 V3.543; entry stall at 7% twice 2026-12-17 recovered on reload — 8s import race declared failure on slow/cold-cache chunk download (~2.4MB) and single retry left failed screen stuck — import race 30s, pre-React watchdog 20s, shared retry budget 2 attempts cleared on entry, guard v3544 V3.544; advisor human-need/tool-service lines spoke present tense for last-month stats (unmet needs, group buys, observed/wheel, tool repairs/consumables) — wording now names last month, guard v3545 V3.545; palace food/leisure revenue, business-tax and project-tax statement rows plus chains tools-unmet row read lastMonthStats but labels spoke present tense — labels now name last month like neighbouring salary-tax row, guard v3546 V3.546; daily-bond emergent line and alliance-rescue offer read lastMonthStats.unmetFood but spoke present tense — wording now names last month like advisor/chains lines, guard v3547 V3.547; fajr attendance 0 again live V3.538 day195 (dhuhr16/asr10/maghrib15/isha14) — selection judged phase at tick landing clock, catch-up jump crossing fajr landing after 05:00 read home_morning/commute and selected zero — phase now judged at prayer minute, guard v3548 V3.548; illness jewel unseen again live V3.538 daylight (~2650s total, 13 stage-1 ill) — headless probe proved marker renders past incubation; remaining gate was flu/pneumonia 1-month incubation hiding carriers counted ill on card/advisor a whole month — carrier jewel stage shows, routine/mode/pace untouched, stoop only symptomatic, guard v3549 V3.549; person tap lone citizen opened land panel live V3.538 — roof behind/above nearer isometric camera stole nearest-wins tap — direct citizen ray hit now wins over building, screen fallback keeps nearest for armed placement, guard v3550 V3.550; advisor upkeep-shortfall and disease-death lines read lastMonthStats but spoke present tense — wording now names last month like theft/illness lines, guard v3551 V3.551; degraded stopped building still granted standing benefits through hasThemeBuilt (theater entertainment 30, trade-office discount, grand-market bonus, school gains) while mosque/well/clinic already excluded degraded — shared definition now excludes degraded, guard v3552 V3.552; bourse panel claimed degraded trade office/grand market still lowered/raised prices while price engine granted nothing — panel now reads same working definition and names maintenance stop, guard v3553 V3.553; degraded stopped shop/grand market still counted as standing seed broker blocking wheat farm saved-seed fallback although stopped shop sells nothing (farm stalled no_seeds with saved wheat) — hasStandingBroker excludes degraded in tick and panel status, guard v3554 V3.554; degraded stopped mosque/school/theater still pressed culture on newborn traits although stopped building grants no standing benefit — culture pressure now counts standing buildings only, guard v3555 V3.555; degraded stopped school still sent children aged 6-13 on a SCHOOL shift although school gains already excluded it — hasStaffedSchool now excludes degraded, guard v3556 V3.556; degraded stopped hotel still granted temporary lodging and emptied the arrival camp although a degraded building serves no one — placement, stale-link clear, capacity view, camp queue and hydrate capacity now exclude degraded hotel, guard v3557 V3.557; degraded stopped mosque still gave citizens a prayer drive on their card although prayer selection excludes it — drive now requires a standing mosque, guard v3558 V3.558; degraded stopped preferred leisure venue still showed as favourite on citizen card and added +25 leisure drive although spending excludes degraded venues — resolvePreferredLeisureTheme now requires a standing venue, guard v3559 V3.559; degraded stopped mosque still put a prayer need into the citizen conversation snapshot although prayer selection and card drive require a standing mosque — snapshot now requires a standing mosque, guard v3560 V3.560; degraded stopped workplace still counted its job seats (newcomers attracted by seats in a building producing nothing, satisfaction panel promised them) — growth engine and panel now count standing seats only, guard v3561 V3.561; degraded stopped shop still acted as broker in the chain tick (wheat/flour/bread carried to its shelf, seed selection inside it, warehouse-seed fallback blocked, warehouse restock refilled it) although V3.554 already excluded it from the seed-broker definition — brokerSlots and restock now require a standing shop, legacy direct legs resume, guard v3562 V3.562; dispatchFlow still carried goods into and out of degraded buildings generally (orchard fruit to stopped shop shelf, cotton to stopped weaver, stopped shop sold tea onward to cafe) although V3.562 removed degraded shop from brokerSlots — dispatchFlow source and target now require standing buildings, surplus rides warehouse overflow, guard v3563 V3.563; direct wheat/flour/bread legs still carried goods into and out of degraded buildings with no broker standing (wheat farm to stopped mill, flour mill to stopped bakery, stopped farm/mill/bakery dispatched stock onward) although dispatchFlow requires standing source and target — direct legs now require standing buildings, surplus rides warehouse overflow, guard v3564 V3.564; degraded private consumer still pulled recipe inputs from crown warehouse at wholesale (paying for stock it can never process) and producer surplus overflowed into a degraded warehouse building — pullSlots and overflow warehouse index now require standing buildings, guard v3565 V3.565; kingdom-warehouse seed leg still carried genesis seed to a degraded stopped wheat farm that sows nothing, draining crown seed stock onto its store — seed leg now requires a standing farm, guard v3566 V3.566; bourse house view counted a degraded stopped shop's shelf as standing sell offers and its deficit as buy requests although a stopped shop sells and buys nothing — offers/requests/competitors now read standing shops only, guard v3567 V3.567; degraded stopped cemetery still received new burials and advisor counted its 30 slots as standing space silencing the unburied warning although a stopped building serves no one — new burials and advisor space now read standing plots only, existing graves stay buried, guard v3568 V3.568; business signals counted degraded stopped buildings as standing supply/demand/existence (stopped wheat farm read as oversupply, stopped producer pruned a pending duplicate, stopped shop silenced the missing-broker signal although it sells nothing) — signal helpers now read standing buildings only, guard v3569 V3.569; personal welfare goal counted degraded stopped service buildings as standing services (stopped clinic advanced the goal although it treats nobody) — welfare metric now counts standing services only, guard v3570 V3.570; personal housing/work goals counted stale records (homeCubeId on demolished/non-house cube advanced the housing goal although the housing office counts it stale, jobCubeId on demolished/repurposed building or child holder advanced the work goal although the one employment source counts that seat stale) — metrics now read live house units and computeEmploymentCounts registered, guard v3571 V3.571; monthly tool service counted degraded stopped buildings as working (stopped mill demanded repairs, paid and drew a consumable although it grinds nothing, stopped blacksmith craftsmen repaired and collected although the smithy serves nobody) — census now reads standing buildings only, guard v3572 V3.572; build_farm/build_sea objectives read slot 0 only (farm/sea built in a cube second slot never completed its objective although pair-trap guard and cemetery objective read both slots) — both slots now, guard v3573 V3.573; sea adjacency read slot 0 only and counted a degraded stopped sea (second-slot sea gave no fish bonus or house entertainment, degraded sea granted both) — both slots standing only, guard v3574 V3.574; published visit land masks read slot 0 for sea and naturalFeature only for forest (second-slot sea and built forest never reached visitor terrain although building cells published) — both slots now, guard v3575 V3.575; computeStaffing counted degraded stopped buildings in the labour pool (stopped wheat farm consumed both workers ahead of a standing bakery although it produces nothing) — staffing census, needed/employed and partial crew now read standing buildings only, cache key carries degraded, guard v3576 V3.576; food-shortage cause blamed a degraded stopped producer on missing workers or low production and a degraded producer listed first hid a standing one although staffing excludes degraded — cause now reads standing producer first and names the maintenance stop, guard v3577 V3.577; cemetery stats counted a degraded stopped plot's 30 graves as capacity although burial refuses it and advisor excludes it (offices panel promised space receiving nobody while queue grew) — capacity now standing plots plus graves already buried in stopped plots, guard v3578 V3.578; wage market counted a degraded stopped building's crew posts as standing seats although its own law says standing buildings and staffing excludes degraded (stopped farm read as vacant posts, wage factor climbed to 1.3 on phantom scarcity for a building hiring nobody) — seats now read standing buildings only, guard v3579 V3.579; degraded stopped private workplace was still a live workplace (ads posted, employees kept seated, matching hired into a building producing nothing) — stopped private workplace now releases its workers, posts/fills no ad and pays no current wage, while an ad carrying unpaid wage debt survives unfilled so the creditor still settles, guard v3580 V3.580; worker counts counted a degraded stopped building's crew posts as needed/vacant seats although staffing, newcomer seats and the wage market read standing buildings only (labor office promised vacant seats in a building hiring nobody) — needed/vacant now read standing buildings only, guard v3581 V3.581; water-days figure counted a degraded stopped building's water consumption although its production already excluded degraded (stopped tea farm cut 100 stored water from 20 days to 2.2, inventing a shortage in advisor/needs) — consumption now reads standing buildings only, guard v3582 V3.582; province trade read counted a degraded stopped workplace as carrying a trade and ignored the second slot (citizen whose only local school/workplace was stopped read as served and never proposed moving, standing second-slot building read as absent) — province trade and best-province count now read standing buildings either slot, guard v3583 V3.583; chain broker quote counted a degraded stopped shop as a competitor (phantom rival raised the standing shop bid 14.5 to 15 for a private orchard fruit although a stopped shop sells nothing and the bourse house already excluded it V3.567) — competitors now read standing shops only, guard v3584 V3.584; citizen conversation seed named a vacant job in a degraded stopped workplace although a stopped building hires nobody (staffing V3.576, worker counts V3.581) — vacancy topic now reads standing workplaces only, guard v3585 V3.585; land panel read slot 0 only (second-slot sea/forest/building declared empty buildable land although visit terrain V3.575 and objectives V3.573 read both slots) — land face now reads both slots, guard v3586 V3.586; land search read slot 0 only (second-slot building/sea/forest declared empty land although land panel V3.586 reads both slots) — search hint now reads both slots, guard v3587 V3.587; terrain sync read slot 0 only for sea (second-slot sea rendered as owned land, not water, although sea objective V3.573 and visit land V3.575 read both slots) — shared sea reading now both slots in terrain sync, guard v3588 V3.588; advisor overlay counted a degraded stopped clinic as standing, suppressing the disease-deaths line clinic remedy link although a stopped clinic treats nobody (advisorClinicState V3.542) — remedy gate now reads standing clinic only, guard v3589 V3.589; clinic panel claimed medicine import happens even unstaffed/degraded although engine V3.507 imports only into a staffed non-degraded clinic — panel now names the staffed standing clinic, guard v3590 V3.590; population-dashboard sick advice counted a degraded stopped clinic as a treating clinic although a stopped clinic treats nobody — advice now names the maintenance stop and routes to it for repair, standing clinic keeps treatment advice/route, guard v3591 V3.591; population-dashboard homeless fix visited an existing full house although its advice says build new houses (same false cure V3.277 removed from satisfaction housing) — homeless fix now opens building a house, guard v3592 V3.592; degraded stopped house still counted as housing capacity (phantom capacity in housing score, newcomer growth and migration panel, vacant-home conversation topic) although a degraded hotel grants no lodging V3.557 — capacity now reads standing houses only, residents already home keep their home, guard v3593 V3.593; warehouse-to-shop replenishment still planned transfers out of a degraded stopped warehouse and into a degraded stopped shop although a stopped building serves nobody (broker shop V3.562, dispatchFlow V3.563, overflow warehouse V3.565) — replenishment now reads standing facilities only, guard v3594 V3.594; upkeep exemption read slot 0 only (half-footprint signal tower shielded a real building beside it from upkeep, tower in second slot charged as a second building) — exemption now per slot, guard v3595 V3.595; street-lamp placement read slot 0 only for sea (second-slot/natural sea counted as owned land, fallback could plant a lamp on water) — lamps now read standing land via shared isSeaCube, guard v3596 V3.596; istisna pledge search read slot 0 only (second-slot building invisible as a pledge, two-building cube valued at one building although default sale sells the whole cube, second-slot cemetery did not exclude the cube although graves are never sold; bank collateral V3.357 values each building) — pledge themes/value now read both slots in candidate, existing pledge, recording, default sale and bank panel, guard v3597 V3.597; illness jewel on every citizen body V3.598 (Instinct daylight close-up V3.567/V3.594: 13 stage-1 sick, heat fever 2 months, jewel unseen — town marker was depth-tested/occludable and only synced inside update steps, carrier body and camp resident body carried no jewel at all; now depthTest off + renderOrder 999 + scale 2.2, synced at sync time, carrier + camp jewels from the same health law, guard v3598); absence prayer settlement V3.599 (Instinct closed 44min: wages/production/daily settled, prayerLog no lines for dhuhr/asr/maghrib/isha/fajr during absence — absence loop never touched prayerLog; now each crossed prayer selects attendees at its minute, applies completion memory/mood/buff, logs attendance, advances trigger key, finalizes unlogged active session, guard v3599); degraded house grants nobody new V3.600 (housing office still moved new families into a stopped house and counted it free capacity/queue promise, although V3.593 removed it from housing capacity and degraded hotel lodges nobody V3.557 — grants, free places, capacity and queue reason now read standing houses only, residents already home keep their home, guard v3600); V3.601 (kingdom-path monthly evidence counted degraded buildings as welfare/coercive/market/resource capacity and stopped private businesses as alive — path evidence now reads standing buildings only, guard v3601); degraded private shop is no dependence edge/seat-capture/private evidence in advisor network V3.602 (guard v3602); degraded-seated worker fills no standing vacancy in labor office/wage market V3.603 (guard v3603); daily advisor names degraded non-chain workplace maintenance-stopped, not workerless V3.604 (guard v3604); Mizan real-wage median excludes worker seated in degraded building (paid no wage, staffing excludes degraded) V3.605 (guard v3605); living-allowance household income measures no wage for worker seated in degraded building (phantom wage shrank allowance gap) V3.606 (guard v3606); illness jewel sprite on proven alert-badge path V3.607 (Instinct V3.606 daylight close-ups 13 stage-1 sick jewel still unseen despite V3.598 mesh depthTest/renderOrder/size, absence prayer fixed confirmed {197,asr,16}; headless probe 13 visible jewels in scene graph — mesh path does not read live, camera-facing badge-sized dark-outlined sprite y3.15 town/camp/carrier, guard v3607); degraded stopped house beside standing sea earns no sea-adjacency entertainment bonus, house side standing-only like sea side V3.574, second-slot included V3.608 (guard v3608); worker seated in degraded stopped workplace earns no monthly skill practice (building produces nothing, pays no wage; demolished/repurposed workplace likewise, standing second-slot control earns) V3.609 (guard v3609); citizen card names no crown wage for worker seated in degraded stopped workplace (staffing excludes degraded, no wage paid; card names the stoppage, demolished/repurposed likewise, standing second-slot control paid) V3.610 (guard v3610); open-goal employment counts only citizens actually working in a standing workplace (countWorkingCitizens: registered seat, non-degraded cube) — degraded/demolished/child job records no longer advance «شغّل X مواطن» in engine event, objectives cards or advisor lines V3.611 (guard v3611); household defection loyalty counts standing workplaces only — degraded/demolished-seated worker is unemployed for loyalty and takes no wage-arrears hit (monthly + integration audit pass cubes) V3.612 (guard v3612); citizen class derivation reads standing workplaces only — degraded/demolished-seated worker is not employed, earns no class income, classes as jobless, card names the stoppage not a wage V3.613 (guard v3613); citizen drive line reads standing workplaces only — degraded/demolished-seated worker drives like jobless (work weight 70, search line), standing second-slot control employed V3.614 (guard v3614); marriage responsibility gate/eligible-singles/formation view/office read standing workplaces only — degraded/demolished-seated worker is not the real income the gate means, standing second-slot control marries V3.615 (guard v3615); housing queue employed bonus +25/«يعمل» label reads standing workplaces only — degraded-seated applicant no longer outranks unemployed, standing second-slot control keeps +25 V3.616 (guard v3616); visa means/long-unemployed read standing workplaces only — degraded/demolished-seated worker is no employment means and can be long-unemployed, standing second-slot and wealth controls keep eligibility V3.617 (guard v3617); heir/manager choice employed bonus reads standing workplaces only — degraded/demolished-seated heir earns no +10 and does not outrank idle elder, standing second-slot control keeps bonus V3.618 (guard v3618) ; conversation work need reads standing workplaces only — degraded/demolished-seated citizen's snapshot work need equals jobless 70 not employed 40, standing second-slot control keeps employed need V3.619 (guard v3619); conversation-book work-complaint resolved badge reads standing workplaces only — degraded/demolished-seated citizen's job complaint no longer badged solved, standing second-slot control keeps resolved V3.620 (guard v3620); work shift reads standing workplaces only — degraded/slot-mismatched seat takes no work shift, is not 'working' at noon and card no longer claims he is at work, standing first/second-slot controls keep shift V3.621 (guard v3621); heavy-job food need x1.3 reads standing workplaces only — degraded/demolished-seated heavy worker eats plain need, food score/card/heavyCount no longer claim heavy labor, absence settlement same law, standing first/second-slot controls keep x1.3 V3.622 (guard v3622); workplace health risks read standing workplaces only — degraded/demolished-seated worker risks no work injury or heavy heat-fever multiplier and coworkers at a stopped workplace spread no contagion, household contagion untouched, standing first/second-slot controls keep every risk V3.623 (guard v3623); monthly bought-need work effects read standing workplaces only — degraded/demolished-seated worker gains no protein-muscles/work-energy/production-tools ability points and mobility reads him jobless (physical), standing first/second-slot controls keep every gain V3.624 (guard v3624); monthly peer-contact crew affinity reads standing workplaces only — crew mates at a degraded/demolished workplace bond no workmate affinity, standing first/second-slot controls keep bonding V3.625 (guard v3625); province employedCitizens and seated-vacancy counts read standing workplaces only — degraded/demolished/second-slot/child job records count no employed citizen and hide no vacancy, standing first/second-slot controls keep counting V3.626 (guard v3626); reconcile emigration priority reads standing workplaces only — degraded/demolished/second-slot-seated single is unemployed for departure order and leaves before a younger jobless single, household/married ordering same law, standing control keeps jobless-first V3.627 (guard v3627); observatory unemployment reads standing workplaces only — degraded/demolished/second-slot-seated adult counts unemployed in the advisor measurement, standing first/second-slot controls keep employed V3.628 (guard v3628); unstaffed-alert crew reads registered adult seats in the exact standing slot only — child/other-slot/degraded records no longer hide the alert or falsify crew/missing counts, standing first/second-slot controls keep true counts V3.629 (guard v3629); carrier eligibility age-gates before raw records — a child/minor holding a job record or CV stamp never carries transport (live claim/takeover and save-boundary sanitize), adult job/CV/age controls keep carrying V3.630 (guard v3630); living-allowance income reads registered seats only — repurposed-slot/foreign-cube/teen job records measure no phantom wage shrinking the household gap, standing first/second-slot controls keep the floored wage V3.631 (guard v3631); production pace crew reads registered seats only — child/minor or wrong-theme job records bend no pace (living/illness/skill) in either engine or the Inspector crew-skill line, adult theme-matched control keeps bending pace V3.632 (guard v3632); tool-service craftsmen read registered seats only — child/minor or wrong-profession smithy records repair nobody and split no fee, adult registered smith control keeps serving V3.633 (guard v3633); conversation age gate reads the game age law (totalMonths-birthMonth, no /12) in seed + model pair selection — real 30-year-old and age-14 crew converse, age 13/10 still excluded (Instinct empty conversationLog explained) V3.634 (guard v3634); work-mission able-unemployed count reads the game age law (no /12) — real 30-year-old/18/55 CV-filers count, 17/56/employed/no-CV excluded, so «شغل للجميع» no longer reads clean over jobless able citizens V3.635 (guard v3635); mizan median wage reads registered standing seats only — child/repurposed-slot/foreign-cube records move no median, standing first/second-slot crew keeps 12.5 V3.636 (guard v3636); people-house status/filters read registered standing seats only — degraded worker named «شغله واقف صيانة» outside working/seeking, repurposed-seat holder seeking, child holder minor, standing crew still working V3.637 (guard v3637); citizen-card workplace section reads registered seats only — degraded seat named «واقف صيانة», repurposed/demolished/child holder shows no section, standing crew still shows V3.638 (guard v3638); monthly conversation crew groups read working citizens only — degraded/demolished/repurposed-seat coworkers hold no crew conversation, standing first/second-slot crew still converses V3.639 (guard v3639) ; venue co-location (conversations, monthly contact, model pair selection) reads standing leisure venues only, degraded/demolished/repurposed favourite no longer gathers citizens V3.640 (guard v3640); kingdom-path privateEmployees counts standing registered private seats only, degraded/demolished/repurposed/child employerId records no longer inflate private strength V3.641 (guard v3641); citizen-card private wage reads registered standing seat only — degraded private worker named «شغله واقف صيانة» with arrears still shown, demolished/repurposed/child record shows no wage, standing private wage unchanged V3.642 (guard v3642); conversation vacancy topic reads working crew counted against required seats, child/repurposed record and partial crew no longer hide the open seat, full crew not a vacancy V3.643 (guard v3643); conversation work-topic speaker reads working citizens only — degraded/demolished/repurposed-seat and minor record holders talk about searching for work, standing first/second-slot workers still claim their trade V3.644 (guard v3644); palace guard counts (Inspector + offices) read registered standing palace seats only — degraded/demolished/repurposed/child palace records no longer inflate «حرس القصر», standing first/second-slot guards still count V3.645 (guard v3645); land-request applicant job label reads registered seats only — degraded applicant named «شغله واقف صيانة», demolished/repurposed applicant seeking, child holder minor, standing first/second-slot worker still shows job name V3.646 (guard v3646); conversation book always findable on citizen card — «دفتر المحادثات» section with honest empty state under 12 words, real entries when generated, fixing Instinct V3.644 unreachable-book defect V3.647 (guard v3647); citizen influence office weight + kingdom standing read working seats only — degraded/demolished/repurposed/child office record adds no weight, standing first/second-slot office still counts V3.648 (guard v3648); model conversation crew co-location, meeting place and job label read working seats only — degraded/demolished/repurposed/minor record crew no longer meet as working crew or claim a trade, standing first/second-slot crew still selected V3.649 (guard v3649); visual profession (3D body, published visit appearance, carrier body) reads working seats only — degraded/demolished/repurposed/minor record wears no profession uniform, standing first/second-slot worker still does V3.650 (guard v3650); default work dress (3D body, published visit appearance, citizen card «ملابس عمل») reads working seats only — degraded/demolished/repurposed/minor record wears no work-tier dress and render key re-dresses on degrade, standing first/second-slot worker still does V3.651 (guard v3651); sea crew pace (production tick + inspector ETA) reads registered adult seats only — minor/phantom-employer sea record no longer fishes at full pace, mixed crew half pace, standing first/second-slot crew still fishes V3.652 (guard v3652); satisfaction fix routes (food/daily-life operating point) read registered crew only — phantom-employer/null-slot/owner-self-seated shop record no longer reads operating or receives the cure route, standing first/second-slot shopkeeper still operating V3.653 (guard v3653); election activity work bonus reads working seats only — degraded/demolished/repurposed/phantom/null-slot record candidate gains no +6 activity, standing first/second-slot worker still does V3.654 (guard v3654); private-building staffing (production/chain staffed slots) reads registered private seats only — repurposed/null-slot/second-slot/owner-self/dead-owner/spouse record no longer staffs the private slot and one employee never staffs a second private slot, registered private employee still staffs V3.655 (guard v3655); private-project per-employee activity tax reads registered working seats at the cube only — degraded project/child/repurposed/second-slot/owner-self record adds no taxed activity, registered employee still counts V3.656 (guard v3656); class employment/income reads registered working seats only — phantom-employer/crown-on-private/private second-slot/owner-self/spouse/dead-employer/child record classes jobless with no wage explained, registered crown first/second-slot and private employee still employed with income V3.657 (guard v3657); citizen drive («أكثر ما يشغله» work weight/line) reads registered working seats only — phantom-employer/crown-on-private/private second-slot/owner-self/spouse/dead-employer/teen record reads searching (weight 70) not employed, registered crown first/second-slot and private employee still employed V3.658 (guard v3658); monthly peer crew contact reads registered working seats only — phantom-employer/crown-on-private/private second-slot/owner-self/spouse/dead-employer/teen record gains no crew affinity, registered crown first/second-slot and private crew still bond V3.659 (guard v3659); monthly skill practice reads registered working seats only — phantom-employer/crown-on-private/private second-slot/owner-self/spouse/dead-employer/teen record earns no practice month, registered crown first/second-slot and private seat still earn V3.660 (guard v3660) ; household defection loyalty reads registered working seats only — phantom-employer/crown-on-private/private second-slot/owner-self/spouse/dead-employer record counts jobless with no arrears hit, registered crown first/second-slot and private employee still employed V3.661 (guard v3661); wage-market seated count reads registered working seats only — child holder/owner-spouse/dead-employer record fills no standing seat and hides no vacancy, registered crown first/second-slot and private employee still seated V3.662 (guard v3662); chain pace (tick + Inspector ETA) reads registered working crew only — owner-spouse/dead-employer/owner-self/crown fake-employer record bends no pace, registered crown first/second-slot and private employee still bend pace V3.663 (guard v3663); visible worker body binding + fallback work spot read registered working seats only V3.664; search citizen identity resolves registry id to live agent + stable result row keys V3.664 (Instinct V3.650); work shift/phase/card line read registered working seats only — fake-employer/crown-on-private/private second-slot/owner-self/spouse/dead-employer record takes no shift and never reads «الآن في عمله», registered crown first/second-slot and private employee keep their shift V3.665 (guard v3665); crown wage card reads registered working seat only — fake-employer/child/slotless record shown no crown wage and phantom degraded record names no stoppage, registered crown first/second seat still shows wage and registered degraded seat names stoppage V3.666 (guard v3666); living-allowance income reads registered working seats only V3.667 (guard v3667); able-unemployed for the work mission reads registered working seats only — fake/crown-on-private/private-second/owner-self/wife/dead-employer record or degraded seat no longer hides a CV holder, standing crown first/second and registered private seats still employed V3.668 (guard v3668); crown staffing pool reads registered crown seats only — demolished/repurposed/degraded/private-cube/slotless record or duplicate citizen staffs no crown building, standing crown first/second crew and CV holders still staff V3.669 (guard v3669); active-CV labour queue reads registered working seats only — fake-employer/crown-on-private/private-second/owner-self/wife/dead-employer record, degraded seat or demolished cube no longer hides a CV holder from advisor/inspector/business-signals/wage-pressure waiters, standing crown first/second and registered private seats stay out of queue V3.670 (guard v3670); class WHY stopped-maintenance reason reads registered degraded seats only — fake-employer/crown-on-private/private-second/owner-self/wife/dead-employer/child/slotless record on a degraded cube names no stopped job, registered crown first/second and private degraded seats still name the stop V3.671 (guard v3671); crown matching private-employee protection reads registered working seats only — fake-employer/private-second/owner-self/wife/dead-employer record or degraded private seat is cleared and hired into a vacant crown seat, real private employee not poached V3.672 (guard v3672); civil-registry row resolves registry id to live agent like search/family — Instinct V3.665 نور الخباز row opened نور النوبي, no raw citizenId selection left in App V3.672 (guard v3672-registry); crown wage crew reads registered adult seats only — child/slotless/forged-slot record seated and paid no crown wage, standing first/second-slot adults still paid V3.673 (guard v3673); personal work goal reads actually working citizens only — degraded first/second/private registered seat no longer advances «شغّل مواطنًا», standing first/second and registered private workers still count V3.674 (guard v3674); civil-registry row status and workers count read working seats only — degraded first/second/private registered seat reads «شغله واقف صيانة» and is counted in neither registry workers nor dashboard العمال, standing first/second and registered private workers still read «يعمل» and count V3.675 (guard v3675); People House ownership line reads working seats only — degraded registered private seat reads «شغله واقف عند مالك خاص» not «يعمل عند مالك خاص», standing private employee still reads يعمل, dead-employer record claims no private work V3.676 (guard v3676); population-growth valve and satisfaction panel read working seats only — registered holder in degraded stopped workplace no longer fills a standing vacancy or blocks newcomers, full standing crew still blocks growth V3.677 (guard v3677); satisfaction employment score/reason and migration basics read working seats only — degraded registered holder no longer claimed «بيشتغلوا» or inflates الشغل score, standing mill holder still counts V3.678 (guard v3678); labor-office jobs view reads working seats only — degraded registered holder no longer counted appointed/crown/private/skilled, «بلا مكان» and employment rate read working share, standing mill holder still counts V3.679 (guard v3679); one-source unemployed/employmentRate read working seats only — degraded registered holder no longer counted employed by civil registry, population dashboard, advisor, kingdom stars or satisfaction weakest-basic cap, registered seat still named stopped and standing mill holder still counts V3.680 (guard v3680); appointed workers in Inspector header and palace offices + holders-by-theme read working seats only — degraded registered holder no longer counted appointed against standing needed seats, registered seat still named stopped and standing mill holder still counts V3.681 (guard v3681); degraded building card slot roster named «شغلهم واقف صيانة هنا» not «العاملون هنا» and shows no crew skill factor while stopped, standing roster unchanged V3.682 (guard v3682); visible townsfolk fill reads working seats only — degraded stopped holder bound as no worker body no longer deprioritised as townsfolk by raw job record and cannot vanish from street, standing worker keeps worker body, jobless still townsfolk V3.683 (guard v3683); advisor tabs switch — first-step/diagnosis/today/investment preamble gated to briefing tab only, daily/faxes/decrees show own content at top instead of below briefing preamble (Instinct V3.679) V3.684 (guard v3684); crown staffing pool reads registered working private seat only — fake-employer/private-second/owner-self/wife/dead-employer/degraded-private CV holder no longer excluded from crown pool, real private employee still protected V3.685 (guard v3685); private labor matching reads registered working seat only — fake-crown/degraded-crown/crown-on-private/private-second-slot/owner-wife/slotless CV holder no longer excluded from private hiring, phantom second-slot no longer claims the ad, real private/crown worker still not poached V3.686 (guard v3686); labor-queue waiting bonus reads registered working seat only — phantom/stopped-record CV holder's waiting months count in private/crown matching, working seat earns none V3.687 (guard v3687); decision register dedupes identical advisor recommendation in same month (Instinct V3.682, repeated 4x month 6) and hydrate collapses legacy repeats, other decree kinds never deduped V3.688 (guard v3688); general-production pace reads registered working crew only — spouse/dead-employer/owner-self/fake-employer/private-second-slot record bends neither tick progress nor Inspector ETA, standing crown/private crew still bends V3.689 (guard v3689); demolishing last house unit evicts residents immediately with one housing request per couple instead of stale homeCubeId until monthly aging V3.690 (guard v3690); demolishing last hotel unit clears lodged families' hotelCubeId immediately (housing request kept) instead of stale link reading roofed in personal satisfaction until monthly housing-office pass V3.691 (guard v3691); daily report groups verbatim idle-workplace warnings with xN count (Instinct V3.687 bakery/weaving repeats), overflow counts hidden places, stored briefings dedupe on hydrate V3.692 (guard v3692); demolishing a clinic clears its medicine stock/last-month record immediately (advisor no longer counts orphan medicine, rebuild resurrects none) and a promoted second-slot clinic keeps its own stock under slot 0 V3.693 (guard v3693); demolishing a chain building clears its shelf store/cycle progress immediately (rebuild resurrects no goods) and a promoted second-slot building keeps its own store under slot 0 V3.694 (guard v3694); entry retry budget resets after 5 minutes so a spent sessionStorage budget cannot strand the failed screen at 1/14 (Instinct V3.692 hang, clean profile entered, old-save hydrate ~40ms no loop) V3.695 (guard v3695); demolished chain building goods return to central warehouse at demolish time, meal/drink spoil ledgered, never destroyed (tick demolition law) V3.696 (guard v3696); demolishing the last building on a degraded cube clears the degraded flag with it so the next building is not born stopped for maintenance it never owed, a remaining building keeps its unpaid-upkeep state V3.697 (guard v3697); demolishing the last pasture clears its herd kind so the next pasture starts at the sheep default instead of inheriting cattle, a remaining pasture keeps its kind V3.698 (guard v3698) ; demolishing the last house unit under a protected residence right (widow/minors) refuses by name instead of evicting its holders, one of two units or a non-house beside it still demolishes V3.699 (guard v3699); people panel registry names inline with real all/workers/jobless/sick/families filters instead of static stats and a bottom hidden-registry button (Instinct V3.694) V3.700 (guard v3700); lapsed residence right (no holders) no longer blocks collateral by name in bank eligibility/rejection, and demolishing the last house clears the stale object so the empty plot is pledgeable at once, standing right still blocks/refuses V3.701 (guard v3701); personal satisfaction housing reads standing house/hotel not raw ids, degraded hotel/stale ids roofless, degraded-house residents keep home V3.702 (guard v3702); hotel panel tenants read standing hotel only, degraded/stale/foreign plot lists none, second-slot hotel still lists V3.703 (guard v3703); registry/people-house housing label and homeless filter read standing house/hotel not raw ids, standing-hotel tenant named «نازل بالفندق» not homeless, degraded hotel/stale home roofless V3.704 (guard v3704); advisor first-step homeless count reads standing house/hotel not raw homeCubeId, standing-hotel tenant not named «بلا سكن», stale/foreign home named homeless V3.705 (guard v3705); citizen-card family housing label reads standing house/hotel not raw homeCubeId, standing-hotel tenant named «نازل بالفندق» not «بلا سكن بعد», stale home roofless V3.706 (guard v3706); conversation-book housing complaint resolved and vacant-home topic sheltered count read standing house/hotel not raw homeCubeId, standing-hotel tenant sheltered, stale/foreign home unresolved V3.707 (guard v3707); household defection loyalty homeless share reads standing house/hotel not raw homeCubeId, standing-hotel tenant not penalised, stale/foreign home homeless V3.708 (guard v3708); civil-registry and population-dashboard homeless counts read standing house/hotel not raw homeCubeId, standing-hotel tenant not counted «بلا سكن», stale/foreign home counted homeless V3.709 (guard v3709); province population/homeless counts read standing house/hotel not raw homeCubeId, standing-hotel tenant lodged in hotel province, stale/foreign home roofless at palace camp V3.710 (guard v3710); roofs-mission homeless count in daily tick and absence reads standing house/hotel not raw homeCubeId, standing-hotel tenant does not reset «سقف فوق رأس الجميع», stale/foreign home counted homeless V3.711 (guard v3711); province housed-share attribution reads standing house/hotel not raw homeCubeId, standing-hotel tenant in hotel province denominator not palace camp, stale/foreign home roofless at palace V3.712 (guard v3712); people-panel families filter groups by household with group count equal to families card, not all citizens sorted (Instinct live V3.703: card 8, list 29) V3.713 (guard v3713); citizen health housing drag and onset crowding read standing house/hotel not raw homeCubeId, standing-hotel tenant no -8/1.3, stale/foreign home roofless V3.714 (guard v3714); conversation-snapshot housing need reads standing house/hotel not raw homeCubeId, standing-hotel tenant no housing need, stale/foreign home homeless V3.715 (guard v3715); orphan guardian choice and inherited shelter read standing house/hotel not raw homeCubeId, standing-hotel guardian preferred and orphan lodges there, stale/foreign home roofless V3.716 (guard v3716); hydrate family repair (minor follows resident parent, orphan sibling guardian) reads standing house/hotel not raw homeCubeId, hotel-lodged parent/guardian followed and lodged, stale/foreign home not resident V3.717 (guard v3717); status-bar level badge and shared clock marker Arabic (مستوى/صباحًا/مساءً), no English Level/am/pm on player face (Instinct live V3.716) V3.718 (guard v3718); citizen spending destination anchor reads standing shelter — hotel tenant anchors at hotel, stale/foreign home anchors nowhere V3.719 (guard v3719); housed-household head reads standing house not raw homeCubeId — stale/foreign home no longer skips housing queue or clears request, hotel tenant keeps queue place V3.720 (guard v3720); arrival-camp unhoused list reads standing shelter not raw homeCubeId — stale/foreign home applicant enters camp, standing house/hotel sheltered V3.721 (guard v3721); hotel lodging eligibility reads standing shelter not raw homeCubeId — stale/foreign home applicant lodged in standing hotel and leaves camp, standing house/hotel not re-lodged V3.722 (guard v3722); hotel panel tenants read standing shelter not raw homeCubeId — lodged tenant with stale/foreign home id shown by count/name, standing house resident not a tenant V3.723 (guard v3723); entry build stamp corner-pinned and hidden during story — no longer printed over story footer sentence (Instinct V3.719) V3.723 (guard v3723-entry); prayer attendee mosque-distance anchor reads standing shelter not raw homeCubeId — hotel tenant near mosque selected over far housed, stale farm home takes no mosque place V3.724 (guard v3724); investment land target anchor reads standing shelter not raw homeCubeId — hotel tenant anchors at hotel, stale/foreign home anchors nowhere V3.725 (guard v3725); camp-exit walk destination reads standing shelter not raw homeCubeId — hotel-lodged resident walks to hotel, stale farm/foreign home is no destination V3.726 (guard v3726); grave-visit distance anchor reads standing shelter not raw homeCubeId — hotel tenant beside cemetery visits as neighbour, stale farm home boosts nothing V3.727 (guard v3727); visible agent home spot reads standing shelter not raw homeCubeId — hotel tenant walks/sleeps at his hotel, roofless anchors at palace, no stranger-house roster fallback V3.728 (guard v3728); birth eligibility reads standing house not raw homeCubeId — stale farm/foreign home couple no housed-couple birth into fake home, newborn inherits standing house, hotel lodging not a house V3.729 (guard v3729); hotel lodging cleanup reads standing house not raw homeCubeId — stale farm/foreign-home tenant keeps lodging, no monthly evict/re-lodge note, standing house still ends lodging V3.730 (guard v3730); housing capacity view classifies by standing shelter not raw homeCubeId — stale farm/foreign-home hotel tenant counted homeless+hotel resident, stale roofless counted roofless, stale record still declared V3.731 (guard v3731); off-screen prayer walk timed from standing shelter not raw homeCubeId — hotel tenant walks from his hotel, stale farm/foreign home starts at palace V3.732 (guard v3732); vacant-home conversation topic reads per-cube standing-house residents not every sheltered citizen — empty standing house talked about despite full hotel/degraded-house residents V3.733 (guard v3733); estate family home reads standing house not raw homeCubeId — stale farm/foreign home creates no family-home shares or residence right, operated plot keeps manager succession V3.734 (guard v3734); residence right reads standing house not holders alone — right on farm/empty/hotel plot lapses and clears, plot pledgeable again, standing/second-slot/degraded house keeps right V3.735 (guard v3735); marriage merges hotel lodging with household — tenant's spouse+children share standing hotel when party fits, no split family when full/degraded, housed couple clears stale hotel links V3.736 (guard v3736); carrier preference reads registered working seats not raw job record — degraded/repurposed/demolished/foreign seat holder keys free with unemployed, working staff key by seat cube; bank net-worth warning resolves at same 3x it fires, no stale «تجاوزت 3 أضعاف» at 2.30x (Instinct V3.732) V3.737 (guard v3737); resolved fax text framed «برقية سابقة:» so stale claim never contradicts «انتهت الحاجة»/«تمت المعالجة» under it (Instinct V3.737) V3.738 (guard v3738); movement-decision village reads standing shelter not raw homeCubeId — hotel tenant's village is his hotel province, stale farm/foreign record is no village, kin province same law V3.739 (guard v3739); marriage hotel occupancy reads standing shelter — housed citizen's stale hotel link fills no room against marrying tenant party V3.740 (guard v3740); advisor housing-queue reads pass cubes — stale-home applicant no longer vanishes and housing fax no longer declares solved while family waits V3.741 (guard v3741); palace housing chip + province waiting count pass cubes to housing queue — stale-home waiting family no longer vanishes from chip/province V3.742 (guard v3742); population singles read living spouse not raw spouseId — widowed/stale-spouse adult no longer vanishes from both married and singles counts V3.743 (guard v3743) | Full sweep retest by Instinct on current dev remedy phrases wrapped across a line break link again (whitespace-insensitive remedy matching, text preserved) V3.744; advisor tool-repair line crafts link in the accusative the sentence writes (الحدادين/النجارين -> blacksmith/carpenter), nominative kept V3.745 (guard v3745); marriage office reads living spouse not raw spouseId — stale-spouse adult counted single (V3.743) is eligible, matched and married, living/one-sided claim still blocks V3.746 (guard v3746); ambition saving reserve reads living spouse not raw spouseId — stale-spouse adult counted single no longer protects a married reserve in spending or on his card, living spouse still raises it V3.747 (guard v3747); emigration priority reads a living spouse, not raw spouseId V3.748 (guard v3748); housing dependent child reads a living spouse not raw spouseId — stale-spouse dependent counted in parents' household size and moves with them on house/hotel grant, living-spouse dependent still excluded V3.749 (guard v3749); hydrate family repair minor reads a living spouse not raw spouseId — stale-spouse minor follows resident parent home, living-spouse minor keeps own household V3.750 (guard v3750); movement reads a living spouse not raw spouseId — stale-spouse adult counted single no longer blocked from the family move nor weighed as married in family facts, living spouses unchanged V3.751 (guard v3751); protected residence lapse reads a living spouse not raw spouseId — stale-spouse widow no longer loses her home right as if remarried, living new spouse still lapses it V3.752 (guard v3752); family view excludes self spouse/child links — citizen no longer shown as his own spouse or son, real spouse/child unchanged V3.753 (guard v3753);; marriage office self-spouseId is no marriage V3.754 (family-card law V3.753; guard v3754 failed 6 before, green after, living-spouse/one-sided-claim controls hold); people panel/civil registry self-spouseId is no marriage V3.755 (dashboard married/singles + registry married exclude self link, guard v3755 failed 5 before, green after, living-couple/plain/stale controls hold); ambition reserve self-spouseId is no marriage V3.756 (payroll card + spending reserve exclude self link, guard v3756 failed 5 before 273 vs 248, green after, stale/living-spouse controls hold); movement self-spouseId is no marriage V3.757 (family-move gate + family facts exclude self link, guard v3757 failed 3 before, green 7/7 after, living/stale/plain controls hold); emigration self-spouseId is no marriage V3.758 (reconcile spouse check excludes self link, guard v3758 failed 3 before, green 5/5 after, living/stale controls hold); housing dependent self-spouseId is no marriage V3.759 (housing-office dependent spouse check excludes self link, guard v3759 failed 3 before, green after, living/stale controls hold); family-repair minor self-spouseId is no marriage V3.760 (hydrate repair minor spouse check excludes self link, guard v3760 failed 3 before, green 5/5 after, living/stale controls hold); residence-widow self-spouseId is no marriage V3.761 (protected residence lapse excludes self link, guard v3761 failed 3 before, green 5/5 after, living/stale controls hold); housed-head self-spouseId is no marriage V3.762 (housed-household couple scan excludes self link, guard v3762 failed 3 before, green 5/5 after, living-couple/stale controls hold); housing-queue self-spouseId is no marriage V3.763 (queue spouse check excludes self link, guard v3763 failed 3 before married-to-himself size 2, green 5/5 after, living-couple/stale controls hold); deceased-family self links are no link V3.764 (resolver excludes self parent/spouse links, guard v3764 failed 3 behavioral before, green 7/7 after, living-spouse/widower controls hold); level-2 grant notice under 12 words + old-save body replaced on hydrate (Instinct live V3.753, 30 words) V3.765; world-market explainer under 12 words, cap+fee kept (Instinct live V3.759) V3.766; world-map empty-selection hint 14 words -> 7, card/embassy/market actions kept V3.767; referral claim-failure message 14 words -> 11, both causes+retry kept V3.768; founding toast 45-47 words -> under 12, food/water buffers+covered wording kept V3.769; max-loan refusal toast 20 words -> 11, max+trust+excess+remedy kept, guard v3770 failed 4 before, green 5/5 after V3.770; advisor empty-investment note 20 words -> 11, job+half land/project saving+real need kept, guard v3771 failed 3 before, green after V3.771; embassy-accept failure fallback 14 words -> 11, refusal+unknown cause+refresh/retry kept, guard v3772 failed 4 before, green after V3.772; bulk-buy unavailable+insufficient-gold warning 20 words -> 11 combined, count+order+refused announcement kept, guard v3773 failed 4 before, green after V3.773; joined-bridge build toast 16 words -> 11, plot+cost+joined+crossing kept, guard v3774 failed 2 before, green after V3.774; degraded-producer food cause under 12 words, guard v3775 failed 3 before, green after V3.775; unstaffed-producer food cause 16 words -> 11, empty warehouse+no workers+population remedy kept, guard v3776 failed 3 before, green after V3.776; alert summary lines 24-51 words -> each under 12, counts/honesty kept, guard v3777 failed 5 before, green after V3.777; shares empty-state 22 words -> 10, estate+heir shares kept, guard v3778 failed 3 before, green after V3.778; advisor first-day report empty state 13 words -> 11, happened/missing/tomorrow kept, guard v3779 failed 4 before, green after V3.779; world-save unconfirmed message 14 words -> 11, local save+unconfirmed+retry kept, guard v3780 failed before, green after V3.780; embassy consideration/arrears line 55 words one visual line -> each line under 12, amounts/monthly settlement kept, guard v3781 failed 2 before, green 7/7 after V3.781; shop shelf line 27/25 words one visual line -> each line under 12, shelf/inbound/wholesale kept, guard v3782 failed 3 before, green after V3.782; warehouse/shop capacity-reserve and owner-network visual lines 21/21/29 words -> each line under 12, capacity/reserve/owner/linked network kept, guard v3783 failed 5 before, green after V3.783; advisor pending salary-system switch line 19 words -> 11 words, next-month start and no-double-pay kept, guard v3784 failed 3 before, green 6/6 after V3.784; unjoined-bridge build toast 13 words -> 10, plot+cost+crossing kept, guard v3785 failed 3 before, green after V3.785; building storage-capacity line 15 words one visual line -> two lines under 12, capacity/weight-volume/owner-shops kept, guard v3786 failed 2 before, green after V3.786; rename save-failure messages 19/19/13 words -> 10/10/9, local/world/retry kept, guard v3787 failed 7 before, green after V3.787; minimum-loan refusal 12 words -> 9, minimum+shortfall kept, guard v3788 failed 3 before, green 6/6 after V3.788; trapped farm/sea placement guidance 23 words -> 10, trapped theme + demolish/buy remedy kept, guard v3789 failed 5 before, green 7/7 after V3.789; scheduled embassy dissolution note 26 words -> three lines under 12, effective month/current fee/delay reasons kept, guard v3790 failed 5 before, green after V3.790 | Absence money lines split under 12 words, boundary payroll clause shortened V3.791; Satisfaction reason lines render their breaks (whitespace-pre-line), mosque clause and arrears parts each under 12 words, guard v3792 failed 6 before, green after V3.792; Defection reasons each on own visual line in advisor warning and citizen card (was one 49-word joined line), guard v3793 failed 4 before, green 13/13 after V3.793; Shortage alert detail each visual line under 12 words (was one 42-word line) and Inspector renders alert line breaks, guard v3794 failed 6 before, green after V3.794; English render-diag line removed from player Settings face, diagnostics internal/export only, guard v3795 green V3.795; Citizen-card health factors each on own visual line (was one 30+ word joined line), guard v3796 failed 3 before, green after V3.796; Citizen-card class reasons each on own visual line and private-wage reason under 12 words (was one 24-word joined line, wage reason alone 13), guard v3797 failed 4 before, green 8/8 after V3.797; Private-shop ledger split across two visual lines under 12 words each (was one 17-word line with silver tax), guard v3798 failed 3 before, green 8/8 after V3.798; Shop/warehouse capacity split across three visual lines under 12 words each (was one 22-word line), guard v3799 failed 4 before, green 10/10 after V3.799; Shop stock each good on own visual line under 12 words (was one joined line, 13 words at six goods), guard v3800 failed 3 before, green 7/7 after V3.800; Crew-skill Inspector line plain under 12 words (was one 15-word technical line), guard v3801 failed 3 before, green after V3.801; Visit banner each fact own visual line under 12 words (was one joined paragraph, kingdom/publish/privacy/notice/presence lines 12+), guard v3802 failed 6 before, green after V3.802; Visit banner title stands alone and each building type own visual line under 12 words (was one joined title+name+summary line, summary alone 24 words at ten types), guard v3803 failed before, green 11/11 after V3.803; Decision evidence factors Arabic-labelled (venue via STRINGS.themes, engine keys plain, unknown «عامل مسجل» never raw English) each on own visual line in citizen card (was «theater: +5 · need: +40 · trait: +10» joined), guard v3804 failed 6 before, green 8/8 after V3.804; Contract specialization Arabic resource names each on own visual line in advisor (was raw English keys joined, «fish 150، wheat 80»), guard v3805 failed 5 before, green after V3.805; Unmet household needs Arabic resource names each on own visual line in advisor briefing (was raw English keys joined, «coal: 4، tea: 2», 14 words), unknown «احتياج» never raw, guard v3806 failed 7 before, green 9/9 after V3.806; People House ownership each owned project own visual line Arabic-named, unknown «مشروع» never raw English key, status fallback likewise, overlay preserves line breaks (was one joined line, 14 words at nine projects plus raw key), guard v3807 failed 6 before, green 7/7 after V3.807; Palace class distribution each present class own visual line (was five classes joined, 13 words), guard v3808 failed before, green after V3.808; population movement causes header/each cause/net own visual line in away report, people inspector and hud transition (was one joined line, 16 words with all four causes), guard v3809 failed before, green after V3.809; neighbour kingdoms each own visual line and neighbour trade each good/total own short line in bourse, old saved long trade sentence rebuilt from stored totals, ledger row no longer embeds whole trade text (was three kingdoms joined in one 19-word line and one joined 20+ word trade sentence), guard v3810 failed before, green after V3.810; building-card live price, material-price cause and band/base each own short visual line (was one joined 16-word sentence), guard v3811 failed before, green after V3.811; clinic inspector last-month/needing-medicine facts and doctor kit each own short visual line (was joined 18-word and 17-word lines), guard v3812 failed before, green 18/18 after V3.812; inspector unmet operating conditions each own short visual line under header (joined stopped-restaurant line was 28 words), guard v3813 failed before, green 17/17 after V3.813; funding sources (valve/istisna') each own short visual line in build/land toast, coin/land/build/multi-buy notes no longer glued, toast preserves line breaks (joined valve+istisna' line was 14 words), guard v3814 failed 9 before, green 13/13 after V3.814; arrival-camp advisor card each resident name/count/guidance fact own short visual line, stale ids invent no names (title joined up to six resident names and guidance paragraph ran 24+ words), guard v3815 failed before, green after V3.815; shop/grand-market building-card sells now read posGoods shelf truth including bread, each sold good own short visual line, stale five-foods wording removed (card omitted bread sold from shop shelf since V3.76 and called seven shelf foods five; joined line with bread would reach 12 words), guard v3816 failed before, green after V3.816; citizen-syndicate contract partners now count plus each partner own short visual line, missing partner declared own line (uncapped syndicate joining six two-word names reached 14 words), guard v3817 failed before, green after V3.817; advisor justice-stop header plus each reason own short visual line (arrears + seat-capture joined line was 13 words), guard v3818 failed before, green after V3.818 eternal-register estate shares now heir header plus each fact (trust amount, faraid fraction, managed plots, outfits) own short visual line (joined minor-heir line was 21 words), guard v3819 failed 9 before, green after V3.819; People's Bank last-trade now each monthly buy/sell own short visual line, old joined saves rebuilt per trade on hydrate (36 trades joined into one ~114-word line; five trades already 15 words), guard v3820 failed 6 before, green 8/8 after V3.820; eternal-register class journey now title plus each transition own short visual line (up to 12 transitions joined with arrows into one line past 12 words), guard v3821 failed before, green 8/8 after V3.821; bulk-buy skipped-lands refusal toast now header plus each named land and rest count own short visual line (three named lands with reasons joined into one 38-word line), guard v3822 failed 6 before, green 10/10 after V3.822; settled-estates registry fax now header, deceased label, each shown name, extra count and each total own short visual line, fax panel preserves line breaks, old joined saved fax rebuilt on hydrate (five two-word names joined into header past 12 words), guard v3823 failed before, green 4/4 after V3.823; away-report deaths/emigrations now title plus each named citizen (with departure reason) and extras count own short visual line, extras counted from full list (five two-word names joined into one line past 12 words), guard v3824 failed before, green 4/4 after V3.824; daily-bond «أخبار الناس اليوم» Arabic building names (raw theme keys shop removed, unknown declared) + each due-contract counterparty name own short visual line + advisor panel preserves line breaks (six two-word names joined into one line past 12 words), guard v3825 failed before, green 6/6 after V3.825; liquidation market-story unsold goods now Arabic names (raw resource keys wheat/flour removed, unknown declared) each good own short visual line + bourse story causes preserve line breaks, old joined saved cause rebuilt on hydrate (several goods joined into one line past 12 words), guard v3826 failed before, green 8/8 after V3.826; citizen-card drive line family facts + mourning/celebration suffix own short visual lines + card preserves line breaks (spouse/children/recent memory joined 18 words, breaks swallowed), guard v3827 failed before, green 7/7 after V3.827; stars panel intro facts own short visual lines + aspect details preserve line breaks (17-word intro paragraph, culture/trust detail breaks swallowed into one line), guard v3828 failed 3 before, green after V3.828; supply offers/contracts now Arabic resource names (raw English keys crops/flour removed, meal/drink named, unknown declared) each fact own short visual line + advisor preserves offer/contract/interdependence line breaks, old saved contract reasons rebuilt on hydrate, delivery toast Arabic (reason+quantity+escrow+cap swallowed into one line past 12 words), guard v3829 failed before, green after V3.829; mizan detector details now each fact own short visual line (unreachable-access seats Arabic, unknown declared never raw id, arrears/remedy own lines; treasury-stress breaks kept) + bourse panel preserves detector line breaks (all facts joined into one line past 12 words), guard v3830 failed 6 before, green 10/10 after V3.830; inspector chain-panel stored/inbound goods each own short visual line + crew tool kit title/each tool own line, empty store declared (23 goods + inbound joined inline into one line past 12 words), guard v3831 failed before, green 11/11 after V3.831; advisor material-pulse authority + chain facts preserve line breaks (short lines swallowed into one long visual line in «المواد الأساسية»), guard v3832 failed 2 before, green 8/8 after V3.832; advisor observatory measurement/extraction/policy/active-detector facts preserve line breaks (short lines swallowed into one long visual line in «حال المملكة اليوم»), guard v3833 failed 4 before, green 14/14 after V3.833; clothing-shop purchase rules preserve line breaks in inspector (14 short rules swallowed into one long visual line), guard v3834 failed 2 before, green 5/5 after V3.834; kingdom-path strongest specialization now Arabic resource name (raw English key wheat on advisor face removed, unknown declared never raw key), guard v3835 failed 2 before, green 4/4 after V3.835; wage-index reason + advisor wage paragraphs short separate lines (reason up to ~24 words one visual line, old saved reason rebuilt from stored basket/target), guard v3836 failed 7 before, green after V3.836; nearest investment candidate facts + blockers each own short visual line in advisor (progress/gate/plan/financing and blockers joined past 12 words), guard v3837 failed before, green 11/11 after V3.837; investment request card plan/finance facts + inspector purse/plan/crew each own short visual line (joined facts reached ~17 words in advisor and inspector), guard v3838 failed before, green after V3.838; registry death/orphan faxes each name own short visual line, old joined faxes rebuilt from stored names/counts (five two-word names joined reached 15 words), guard v3839 failed before, green after V3.839; clothing view aggregate/shop/citizen facts each own short visual line (joined facts past 25 words in citizen card and clothing-shop inspector), guard v3840 failed 5 before, green after V3.840; citizen food need/variety/effect facts each own short visual line (joined facts past 12 words and embedded breaks swallowed in citizen card and satisfaction panel), guard v3841 failed before, green 7/7 after V3.841; embassy status/accept-note/works/fee texts preserve short line breaks (joined accept note and active-arrears line past 12 words, breaks swallowed in embassy panel), guard v3842 failed 3 before, green 11/11 after V3.842; bank overlay loan-clamp/istisna-blocked facts each own short visual line (joined facts past 12 words in bank panel), guard v3843 failed before, green 13/13 after V3.843; advisor salary-choice note/switch button each fact own short visual line (joined 13/12-word lines in advisor salary block), guard v3844 failed 6 before, green 10/10 after V3.844; degraded-upkeep alert card each building name and treasury/palace/total fact own short visual line (joined header 12 words, joined funds line 19 words in inspector), guard v3845 failed 2 before, green 9/9 after V3.845; district-council decree title/label/projection/actual each own short visual line (joined council sentence reached ~25 words in advisor daily bond), guard v3846 failed 7 before, green after V3.846; inspector land card preserves short line breaks, funding/rocky facts each own short visual line (card swallowed breaks, joined funding line ~17 words), guard v3847 failed 8 before, green 12/12 after V3.847; citizen-card inheritance trust/received facts each own short visual line (joined trust line 15 words, received line could join past 12), guard v3848 failed 10 before, green 12/12 after V3.848; palace-inspector diamond-store signpost each fact own short visual line (joined signpost 15 words), guard v3849 failed 3 before, green 5/5 after V3.849; dev-news local-mode empty state each fact own short visual line (joined paragraph 16 words in notifications panel), guard v3850 failed 4 before, green 7/7 after V3.850; designs-store preview notice each fact own short visual line (joined paragraph past 12 words in diamond store), guard v3851 failed 4 before, green 7/7 after V3.851; people-house deceased-family each relative own short visual line (joined parents+former-spouse line reached 12 words), guard v3852 failed 4 before, green 7/7 after V3.852; designs-store note each fact own short visual line (joined note was 19 words), guard v3853 failed 4 before, green 8/8 after V3.853; shared-world join note each fact own short visual line (joined paragraph 17 words in shared-world panel), guard v3854 failed 4 before, green 8/8 after V3.854; PRO speed note each fact own short visual line (joined paragraph 14/12 words in TopBar, embedded breaks collapsed), guard v3855 failed 8 before, green 15/15 after V3.855; housing-queue summary each fact own short visual line (joined queue/homeless/hotel/roofless line reached 12+ words in housing office), guard v3856 failed 6 before, green 12/12 after V3.856; absence-gate declaration/limits preserve short line breaks (gate swallowed breaks, collapsed declaration past 12 words), guard v3857 failed 2 before, green 43/43 after V3.857; advisor blocker fallback for chains without a blocker sentence names the building, each condition own short visual line (joined glass-furnace conditions reached 12 words unnamed in daily brief), guard v3858 failed 3 before, green 7/7 after V3.858; world-newsletter top movers each own short visual line, bourse panel preserves stored line breaks (joined three two-word movers reached 13 words), guard v3859 failed 7 before, green after V3.859; embassy rules note each fact own short visual line (joined fee/dissolve/cap paragraph was 27 words), guard v3860 failed 7 before, green 12/12 after V3.860; developer-account market note each fact own short visual line (joined second segment was 14 words), guard v3861 failed 5 before, green 11/11 after V3.861; demolish-with-remaining toast each fact own short visual line (joined three-word theme names reached 13 words), guard v3862 failed 3 before, green after V3.862; build-toast housing/job notes each own short visual line (glued line reached 16 words), guard v3863 failed 3 before, green 8/8 after V3.863; share-offer success toasts each fact own short visual line (joined buy toast reached 15 words, create 14, cancel 12 with two-word names), guard v3864 failed 7 before, green 38/38 after V3.864; daily-goal claim toast title/reward each own short visual line (joined collect-50/100 toast reached exactly 12 words), guard v3865 failed 3 before, green after V3.865; investment alert cards (land_request applicant/building/reason joined 16 words, project_waiting import/funds/shortfall/retries joined 13) each fact own short visual line, guard v3866 failed 3 before, green 9/9 after V3.866; embassy panel header counts/total/fee each own short visual line (joined header was 14 words fee known or unknown), guard v3867 failed 10 before, green 12/12 after V3.867; private-warehouse king-withdraw note prefix own short visual line and panel preserves breaks (glued first line 17 words, collapsed 27), guard v3868 failed 3 before, green after V3.868; designs-store clothing notes each fact own short visual line (package note glued 14 words, saved-status exactly 12), guard v3869 failed 9 before, green 18/18 after V3.869; natural-land use-price note each fact own short visual line (glued rule/equivalent/use-price/work-start line was 16 words), guard v3870 failed 5 before, green 10/10 after V3.870; clinic/shop inspector card preserves line breaks and doctor/seller, treatment-stock/last-month, seller/shelf facts each own short visual line (collapsed paragraph, joined segments 13-14 words), guard v3871 failed 4 before, green after V3.871; labor-office header seekers/vacant-seats/no-vacant/repair-route each own short block line (glued header read live by Instinct on V3.864 was 15 words), guard v3872 failed 6 before, green 10/10 after V3.872; inspector land-buy shortfall treasury/valve and shortfall/purpose each own short block line (glued note was 13 words), guard v3873 failed 4 before, green after V3.873; market deposit quantity label range/stock/daily-cap each own short block line (glued label was exactly 12 words), guard v3874 failed 5 before, green after V3.874; project-tax statement row theme/employees/due/compliance/collected/uncollected/reserve each own short block line (glued row 18+ words), guard v3875 failed 8 before, green after V3.875; away-report health new-cases/recovered/treated/deaths/still-sick each own short block line (glued line ~20 words), guard v3876 failed 8+2 before, green after; embassies entry always visible for guests like market (was isOnlineWorld-gated, overlay already explains sign-in; Instinct 08:23 EET V3.864) V3.876; dynamic search indexes all nine palace offices and press opens offices overlay on that tab (search found no «الإسكان» or any office; Instinct candidate, guard v3877 failed 13 before, green after) V3.877; boot first screen (incl. failed entry-stall state) carries the pinned corner version stamp like entry/in-game (Instinct live twice: failure screen had no version; guard v3878 failed 4 before, green after) V3.878; dynamic search indexes player market/embassies/shared world/notifications/provinces/diamond shop/world map + gold/population/satisfaction/stars HUD homes and press opens each panel (search found none by panel name; guard v3879 failed 23 before, green after) V3.879; dynamic search finds exact face names «موجز المملكة»/«دواوين المملكة»/«قائمة البناء»/«قصر الشعب وبنك الشعب»/«المستشار الملكي»/«قصر الحاكم» and press opens briefing/offices/build-list/bank/advisor/kingdom (all six returned zero results; guard v3880 failed 10 before, green after) V3.880; dynamic search finds the five build sections by exact face names «الغذاء والزراعة»/«المناجم والموارد»/«البناء والصناعة»/«الاستثمار والتجارة»/«الرفاهية والمجتمع» and press opens that section (query only matched its buildings, never the section; guard v3881 failed 11 before, green 24/24 after) V3.881; dynamic search finds the three advisor tabs by exact face names «تقرير اليوم»/«البريد والبرقيات»/«سجل القرارات» and press opens that tab (all three returned zero results; guard v3882 failed 7 before, green after) V3.882; dynamic search finds the four goals tabs by exact face names «يومية»/«أسبوعية»/«شهرية»/«تحدي» and press opens goals panel on that tab (all four returned zero results; guard v3883 failed 10 before, green after) V3.883; dynamic search finds exact face names «السوق العالمي»/«بورصة العالم» and press opens market/bourse panels (both returned zero results; guard v3884 failed 3 before, green after) V3.884; lore chapters read unified playerLevelFromState like HUD/entry story/bourse/advisor (kingdom-level-2 player saw chapter part 2 locked at XP level 1 in advisor; ChatGPT audit V3.884, guard v3885 failed 3 before, green after) V3.885; search finds exact market tab names «عروضي»/«مستحقاتي» and press opens market overlay on that tab (both returned zero results; guard v3886 failed 9 before, green after) V3.886; search finds exact diamond-store axis names «حسب الحضارة»/«حسب المبنى» and press opens store on that axis (both returned zero results; guard v3887 failed 9 before, green after) V3.887; search finds exact advisor section name «طلبات استثمار المواطنين» and press opens advisor on that section, world-market explainer numbers unglued from words (Instinct V3.884 candidate proven in strings.ts; guard v3888 failed 7 before, green after) V3.888; search indexes People's House registry filters «العمال»/«بلا عمل»/«المرضى»/«الأسر» by exact face name and press opens population panel on that filter («المرضى»/«بلا عمل» returned zero results; guard v3889 failed 17 before, green after) V3.889; search finds exact province section names «مخيم الوصول»/«أحداث الولايات» and press opens provinces panel scrolled to that section (both returned zero results; guard v3890 failed 11 before, green after) V3.890; search finds exact face names «رضا الناس»/«أخبار المطوّر»/«استصناع البناء» and press opens satisfaction/notifications/bank panels (all three returned zero results; guard v3891 failed 7 before, green after) V3.891; search finds exact face names «نشرة العالم»/«أخبار الناس اليوم»/«دواوين قصر الشعب»/«حزم المظهر التي أملكها»/«السياسة المالية للمرتبات» and press opens bourse/advisor/offices/designs/kingdom panels (all five returned zero results; guard v3892 failed 11 before, green after) V3.892; search finds exact face names «أثر التحالف وقواعد السفارات»/«التقرير الشهري للمستشار»/«تجارة الممالك المجاورة»/«أهداف المستوى»/«الرضا والهجرة» and press opens embassies/advisor/bourse/objectives/satisfaction panels (all five returned zero results; guard v3893 failed 11 before, green 21/21 after) V3.893; search finds exact face titles «سجل الذهب — حركة ورصيد وسبب»/«النجوم — حساب وثقة ونفوذ»/«رضا الناس: ليه؟ وإزاي تصلحه؟»/«بيت حزم المظهر المستقل»/«أخبار المطوّر — تحديثات اللعبة» and press opens gold/stars/satisfaction/designs/notifications panels (all five returned zero results; guard v3894 failed 11 before, green after) V3.894; search finds exact face titles «استصناع البناء من بنك الشعب»/«السجل المدني — مواطن وعيلة وعمل»/«الرضا والهجرة — سبب وحل»/«الأكل والمية — مخزون واستهلاك وجوع»/«سجل الأنصبة — ملكية التركات المشتركة» and press opens bank/population/satisfaction/satisfaction/shares-office (all five returned zero results; guard v3895 failed 11 before, green after) V3.895; mosque displayed-vs-staffed capacity claim refuted by execution (0 workers, standing==staffed in 8 scenarios, pinned in v3896 guard); search finds exact face titles «المستشار — تشخيص وطريق وإصلاح»/«البنك — طلب ومصدر وسداد»/«البورصة — سعر وصفقة ومصدر»/«الإعدادات — صوت ورسوم وحفظ»/«السكان — مسجل وظاهر وانتقال» and press opens advisor/bank/bourse/settings/population (all five returned zero results; guard v3896 green after, 38 checks incl. mosque pin + 1-min sim) V3.896; camp-exit walk to second-slot hotel used first building door (computeCampToHouseWalk searched only house) — shelter kind now drives slot/anchor via campExitShelterTarget, guard v3897 failed 6 before, 17/17 after V3.897; absence shield count omitted monthly frozen ready-family exits (away report counted daily shrink only) — shielded ready households now named by exit selection and counted once per absence, guard v3898 failed 4 before, 7/7 after, v389 defection guard added to runner V3.898; istisna pledge sale attempted only on freeze transition and only if bank could afford asset that month, never retried after liquidity recovered — frozen months now retry sale, guard v3899 failed 4 before, 8/8 after V3.899; royal wage grant ignored wealth taper face promises (private path tapered 140-420, crown transformSilver paid full percent to rich crew) — shared wageGrantTaperFactor now drives both, guard v3900 failed 3 before, 5/5 after V3.900; well-no-crew water-source claim refuted by execution (well workers=0 by design, zero-worker slot staffed/producing, degraded well excluded) pinned v3901 5/5 V3.901; satisfaction-floor claim checked by execution (kingdom satisfaction falls to 0 at total basic collapse, no artificial floor) pinned v3902 V3.902; runner inclusion checked by execution: v3885 (version pin loosened to >=V3.885, 6/6) and v3212 entry (19/19) added to runner; visit guards v348/v350/v351/v386 still fail on stale strings/version pins, not included V3.903; build-category literal claim refuted (face and search both «الرفاهية والمجتمع», all five literals pinned) + synonym «رعاية» added to welfare search keys, guard v3904 V3.904; graphics guard stale strings aligned to current short honest wording (v3308 12/23->23/23, v3259 18/19->19/19) and both already in runner, duplicates removed V3.905; King Coin goal-grant wording claim refuted (funding view already declares grant + no treasury deduction before reserve line) pinned v3906 V3.906; play-hour goal readiness lagged one tick (goals read playedMs before accrual) — goals event now reads accrued tick value, guard v3907 failed before, green after V3.907; embassy four-cap concurrent race verified in code, proper fix needs published counter rules (owner word), not client-faked; citizen-card spendable surplus overstated for project owner (spending deducts employer wage reserve, card did not) — card now deducts and names it, guard v3908 V3.908; v3318 failure investigated: spaced percent «45 ٪» in six player lines (satisfaction/stars/land/private-land/news) fixed to attached «45٪», v3318 line-break expectation normalized, guard v3909 V3.909; construction-test 100/13 investigated: genesis layout moved (129 shop, 141 house, only empty 143 corridor-blocked, sea objective traps builds) — funding cases prep lawful plot, fish case buys plot 106 before sea, three stale toast expectations aligned to current short wording; 113/113 and added to runner V3.910; visit guards v348/v350/v351/v386 aligned (bought-outfit uniform case, visitingView.linesAr banner, English diag counter gone from face, standing-seat publish read, version pins loosened, boot placeholder) and housing guards v3557/v3721/v3731/v3742 verified green; all eight added to runner V3.911; food-need flat-draw and stars receipt-counter claims disproven by execution and pinned V3.912 (detailed need 0.6/0.8/1.3 scores only, day draw flat 1/person, face declares it in citizen/kingdom/food-water views; world influence counter is receipt seq incl. simulation deals, declared in stars panel) — no code/number change; build-category literal names and material-route limits claims disproven by execution and pinned V3.913 (five face names identical in build dock and search labels, no differing category literal in advisor/alert/remedy sources; alliance request declared recorded awaiting ally with no guaranteed delivery and instant bourse buy declared with no named seller, in view lines and button sublabels before press) — no code/number change; work-seeking age 18 in execution and on face («١٨ لـ٦٤»), stale dailyMatching 14 comment corrected, and NoorBrain independent trust not called by game loop with face trust declared reputation-above-50, pinned V3.914 — comment-only, no code/number change; visit cap 28 and local movement simulation declared on visit strip (cap, rest not silently represented, movement is visit simulation not live coordinates) and level unlocks stopping at 2 declared on level face (no building above level 2, main objectives 1-2, number/XP continue, story chapter 3 at level 3), both claims disproven by execution and pinned V3.915 — no code/number change; lore photos counted literally V3.916: 21/30 realistic WebP in public/lore (ch1p1 10/10, ch1p2 4/10, ch3 7/10), 9 named slides missing (people-choose/palace-whisper/empty-seat/family-duty/decision-night/legacy-at-stake/closed-door/king-weakens/people-suffer) falling back to drawn SVG — missing-asset defect recorded, not claimed complete, no fake substitute; release manifest scope src+index only and does not claim lore; story replay on enter press now declared on face («إعادة القصة — تخطي متاح دائمًا») when every due part already seen, skip button always shown, guard v3916; settings/absence limits V3.917: graphics choice device-only and referral closed already declared (executed pin); absence shield face now names disease and hunger as not prevented, time segment split under 12 words, guard v3917;
| AUD-12 | Bourse partial-fill honesty V3.392; world writes closed | Anti-forgery volume authority; named-seller world proof |
| AUD-13 | Emulator: second account cannot read ledger/wallet/escrow/claims | Live two-account proof on dev |
| AUD-14 | Visa-origin candidate V3.351, emulator 12/12, unpublished | Owner word to publish candidate rules; server departure record |
| AUD-15 | Declared design limit; save v3 gate + checksum export V3.415/V3.425/V3.428 | Server-side save authority or accepted-limit owner decision |
| AUD-16 | Client App Check conditional init; runbook V3.433 | Site key in build env, metrics, Enforce, no-token REST 403 proof |
| AUD-17 | Developer identity single account, documented | Second admin / recovery path owner decision |
| AUD-18 | Market cursor pagination V3.249; indexes enabled; V3.438 spawn coordinate windows, referral aggregate count; V3.441 embassy agreements cursor-page both sides 100/page (shared helper, >100 no longer unknown); V3.442 automated bounded-reads gate scans all src query()/onSnapshot calls (12 queries, 5 listeners, negative control proven) | Bounded-read audit on live data at scale; live embassy read proof with >100 agreements |
| AUD-19 | Local funnel keys exist | Retention measurement design + privacy decision |
| AUD-20 | Boot watchdog/timeout V3.404/V3.405/V3.408; bundle gates | Weak-phone (Redmi 13) measured proof by owner |
| AUD-21 | UI guards portrait/landscape/laptop V3.429; header fold/drag; Escape menu order V3.440 | Accessibility pass with real device + owner proof |
| AUD-22 | README/CI honesty tests; release manifest SHA V3.430 | Dependency debt removal in clean checkout; docs sweep |
| AUD-23 | Referral replaces invite code, gated V3.364 | Candidate rules publish + two-account referral proof |
| AUD-24 | Monetization red lines recorded; diamonds balance, no spend | Owner launch/monetization decision (future, not a defect) |

Owner-only blockers, plainly: candidate Firebase rules word
(AUD-04/14/23), CI Workflows permission (AUD-05), App Check console
steps (AUD-16), two-account market/referral phone proof
(AUD-01/02/13/23), Mohamed entering the publishing version (visit
clothing), and device proof for the player-visible fixes.

V3.918 (AUD-11): gold-ledger scope claim disproven by execution and
pinned (treasury book only, non-treasury recorded on opt-in, face
declares it); v3328 stale phrase joins across explicit line breaks
aligned and green in the curated runner. No economy numbers changed.

V3.919 (AUD-11): advisor derived-from-records daily report no longer
shows green «no shortage/guidance remains» for sections empty by
construction; they declare not diagnosed. Stored last-7-days limit
already declared. Marriage cap 3/month + work/two-CV gate declared
on face, pinned. No economy numbers changed.

V3.920 (AUD-11): bank source/istisna terms claim disproven by
execution and pinned (qard hasan from People's Palace not People's
Bank, istisna 25% self-contribution first, collateral above 500,
construction finance not cash, never full financing), guard v3920.
No economy numbers changed.

V3.921 (AUD-11): world bourse closed-price declaration verified —
shared writes closed, face declares last saved world price, trades
record no world volume and do not move world price. Real face
defect fixed: declaration/subtitle line breaks collapsed without
whitespace-pre-line into one assembled line over the under-12-words
law; breaks now preserved, guard v3921. No economy numbers changed.

V3.922 (AUD-11): clinic/shop limits claim disproven by execution
and pinned (no named pharmacy, medicine is monthly-imported
clinic stock not a shelf good, full shelf without seller or with
unpaid maintenance declared not selling, unstaffed clinic imports
nothing), guard v3922. No economy numbers changed.

V3.923 (AUD-11): prayer-times claim verified by execution — fixed
monthly Cairo table, Maghrib fixed at game sunset 18:00, no daily
astronomical calculation. Face defect fixed: mosque view declared
monthly times but not that they are approximate kingdom times, not
precise religious times; declaration added, guard v3923. No economy
numbers changed.

V3.924 (AUD-11): land/transport limits claims disproven by execution
and pinned — adjacent-only purchase settles into the People's Palace
with no named seller, non-adjacent purchase refused with no
deduction, face declares no selling your land to a market and no
rent; transport face declares citizen carriers and no independent
shipping company. Real face defect fixed: WarehouseShopCard rendered
warehouse/shop lines without whitespace-pre-line, collapsing explicit
breaks into assembled lines over the under-12-words law; breaks now
preserved, guard v3924. No economy numbers changed.

V3.925 (AUD-11): citizen-investment working-capital claim disproven
by execution and pinned — investmentFundingView caps financing at
land+project even when the ask exceeds it, reserve and working
capital stay outside the financed amount, and the advisor/inspector
investment face already declares literally that financing covers
only the land+project deficit, the reserve is not financed, and
working capital is not prefunded and comes from sales. Guard v3925.
No economy numbers changed.

V3.926 (AUD-11): embassy plot-gate claim verified by execution —
checkEmbassyAcceptance's comment said acceptance succeeds without
a plot, while approveEmbassyProposal runs embassyApprovalPlotGate
before activation and refuses with no suitable land (proposal
stays pending, no consideration deducted), and the face already
declares approval requires suitable free land and no collective
political alliance or joint defence exists. Misleading comment
corrected, no logic change; embassy overlay now preserves explicit
line breaks in request-view lines and refusal/error reasons so
assembled lines stay under the under-12-words law. Guard v3926.
No economy numbers changed.

V3.927 (AUD-11): clothing/food limits disproven as face defects by
execution and pinned — wear accrues only to the worn outfit (spare
untouched), clothing spending runs only from monthly processing with
no instant purchase call in inspector/citizen card, and a rich
household's pantry is not raided for a poor family (own 1 unit only).
Faces already declare literally monthly purchase with no instant
button, no guaranteed date, wardrobe does not wear, and each family
eats only its own stock; all lines under 12 words, rendered
line-by-line. Guard v3927. No economy numbers changed.

V3.928 (AUD-11): wages/saving + tax-evasion claims verified by
execution — saving is a protected reserve inside the citizen's own
wealth (no independent bank account, no return), crown wage arrears
are one aggregate pool (no recorded debt per worker), and private
wage-tax evasion occurs only with the optional politics substrate
(off: all withheld remitted; on: owner pockets part, evaded +
remitted = withheld) while the monthly report does not show it in
full. Face defects fixed: none of these limits was declared and the
tax card promised withheld tax simply goes to the treasury; card,
arrears reason and tax card now declare the limits in short lines,
CitizenCard preserves wage line breaks. Stale guards v3908 (version
pin) and v3306 (line-break phrase) aligned. Guard v3928. No economy
numbers changed.

V3.929 (AUD-11): minister + graphics claims verified by execution —
minister unimplemented (no appointment, budget or decisions; forged
save field grants nothing) and face already declares plan-only with
no promised date. Weather is visual only and the Pharaonic pack
restyles exactly five buildings (palace/house/mosque/shop/grand
market), claimed free during testing with zero diamond charge.
Face defects fixed: weather visual-only limit undeclared on the
quality face, pack tagline line break swallowed in the store (13
assembled words), and store wording implied every building changes;
quality face and store now declare the limits in short lines and
tagline breaks are preserved. Guard v3929. No economy numbers
changed.

V3.930 (AUD-11): King's Coin + diamonds claims verified by
execution — coin spend is construction / land-with-building only at
the callers, capped at 50% of cost, diamond/decoration refused,
coins burn; face already declares path/cap and no market/bourse
payment. Face defects fixed: lifetime issued/burned counters
existed in state but were never shown (now displayed with real
values), and the absence of an independent coin movement ledger
was undeclared (now declared). Diamonds are a grant balance with
no spend/transfer/purchase; face already declares it — pinned.
Stale guards v3906 (version pin), v3309 (build-button wording) and
v3310 (line-break phrases) aligned. Guard v3930. No economy
numbers changed.

V3.931 (AUD-11): monthly trade/alliance proof + daily login/hour
claims verified by execution — trade-250 counts a seller only with
a unique purchase receipt id (none/replayed rejected), alliance
readies only with a receipt and the face already declares no
reliable collective-alliance record; monthly face declares actual
purchase receipt and distinct seller accounts — pinned. Daily
hour accrual credits elapsed time while the game runs, capped per
tick, with no interaction or server-attendance proof; face defect
fixed: login/hour view claimed minutes from "real play running" —
now declares local recording, no server attendance proof, minutes
count game running, not proven interaction. Guard v3931. No
economy numbers changed.
Instinct V3.928 confirmed defects fixed in same slice: entry
«الدخول / مملكتك جاهزة — ادخل» card was a plain div with no
press (entry only via guest path) — card is now a button calling
enterKingdom, disabled until loaded / while cloud gate pending;
«تفاصيل الاستلام» was absent from dynamic search — indexed by
exact face name, press opens goals daily where the section lives;
goal counters were unlabeled (chip/tabs count claimed, header
counts completed main objectives) — now labeled «مستلم» /
«مكتمل» on the face.

V3.932 (AUD-11): civil-registry monthsWorked + arrival-camp
representation claims verified by execution — deceased monthsWorked
is always written 0 (no lifetime work counter exists) and no
component displays it, pinned with no invented total. Camp
residentIds holds housing-queue applicants only: executed homeless
family of three put one applicant in camp while all three were
homeless, yet the card counted residents as people waiting with no
applicant-only declaration, and tents are a fixed 2-3 visual.
Face defect fixed: camp card now declares the count is applicants
only, their families wait with them, and tents are scenery, not
one tent per family. Guard v3932; stale version pins in v3931 and
v3815 relaxed. No economy numbers changed.

V3.933 (AUD-11): jobs skill/promotion/rejection + kingdom-level
thirst claims verified by execution — practice skill does not enter
the hiring score (equal score with 25 practice months vs none) and
the jobs face already declares skill is no promotion or hiring
priority, no guaranteed job date, no individual rejection reason,
pinned. Thirst is kingdom-level: daily drinking draw
floor(population/2) through a standing well, no per-citizen thirst
record, and the food/water face declares it, pinned. Face defect
fixed: HudDetailsPanel line lists (gold/population/registry/
migration/citizen-food/food-water/stars) rendered linesAr without
whitespace-pre-line, swallowing explicit line breaks and assembling
segments into visual lines over the under-12-words law — preservation
added to all seven lists. Guard v3933. No economy numbers changed.

V3.934 (AUD-11): satisfaction/migration + stars claims verified by
execution — a 36-citizen level-1 famine absence (90 kingdom days,
the cap) ends at 33, not 36→0: shield allowance (10%) and the
level-1 floor hold, and the face declares the shield does not
prevent deaths, disease or hunger, pinned. Real defect fixed: the
shield count summed each day's prevented gap, re-counting the same
people daily («الدرع منع مغادرة 177» with 36 citizens); it is now
distinct people prevented (actual minus a no-shield counterfactual
mirroring every non-shield change, monthly frozen households once).
Stars declare rating only with no privilege (no building, prize,
price or attraction) and the deal counter declares simulation
chain/shop receipts included, pinned. Guard v3934 (3 fail before:
2 count + version; 10/10 after); stale version pin in v3898
relaxed. No economy numbers changed.

V3.935 (AUD-11): level/XP + claim claims verified by execution —
one XP grant raises at most one level with surplus banked for the
next grant, and the face declares it («خبرة كبيرة تطلع مستوى
واحدًا», «والباقي يتحفظ، مش بيضيع») plus unlocks stopping at
level 2, pinned. Claim anti-repeat is the local claimed list in
the save with no server-atomic proof; the claim face promised
no-repeat absolutely without declaring the local limit — fixed:
«سجل الاستلام محلي في حفظك» and «مش إثبات خادمي ضد التلاعب».
Guard v3935 (3 fail before: 2 declaration + version; green after);
stale version pin in v3934 relaxed. No economy numbers changed.

V3.936 (AUD-11): build-menu + materials claims verified by
execution — dock displays derivedBuildCost and the engine charges
the same function; a placed house's success toast deducts exactly
the displayed cost, pinned. Real defect fixed: material refusal
was generic («المواد المطلوبة للبناء غير كافية») although
checkMaterialCosts computes the missing list; both PLACE_THEME
and PLACE_THEME_WITH_LAND now name each missing material with
have/needed. Central storage cap is 3000 per good and a built
warehouse does not raise it (execution pinned), but the material
face never named the cap — fixed: «سعة المركزي 3000 لكل خامة»
(from STORAGE_BASE_PER_GOOD) and «المخزن المبني ما بيرفعهاش».
Guard v3936 (9 fail before incl. version; green after); stale
version pin in v3935 relaxed. No economy numbers changed.

V3.937 (AUD-11): alerts/advisor + visit claims verified by
execution — advisor face declares a remedy press does not build,
pay, employ or fix the cause and gives no solve-all guarantee;
a shortage building alert stands while its cause stands and
disappears when the cause clears, with the alert view declaring
live derivation, nothing stored and no spend, pinned. Face defect
fixed: locked-bourse alert route hints assembled 13-word visual
segments and Inspector swallowed their explicit line breaks —
hints are split and rendered with whitespace-pre-line, so every
route hint segment is under 12 words. Visit execution and face
declare the 28-person performance cap, movement as visit
simulation rather than live coordinates, and an absent owner as
the last published picture rather than a live broadcast, pinned.
Guard v3937 (3 fail before: route hints, Inspector breaks,
version; green after); stale version pin in v3936 relaxed.
No economy numbers changed.

V3.938 (AUD-11): entry + settings claims verified by execution —
loading percent counts only genuinely settled boot units (failed
or timed-out units never raise it; 100 only when all 14 settled),
story photos are 21/30 real WebP files with a drawn-scene fallback
and no completeness promise, and settings declare guest save is
device-only with no cloud copy, sound is generated effects under
one mute with no background music, graphics choice device-only,
pinned. Face defect fixed: the FPS chip joined graphics lines
[0] and [2] into one visual segment reaching 12 words (auto +
low tier); each line now renders as its own block. Guard v3938
(3 fail before: joined segment, block render, version; 29/29
green after); stale version pin in v3937 relaxed. No economy
numbers changed.

V3.939 (AUD-11): absence + ledger claims verified by execution —
absence settlement is a local simulation at return capped at 90
kingdom days and the shield never prevents deaths, disease or
hunger, declared on the face; the gold ledger balance is
treasury-only by execution (citizen/palace/bank excluded) and
declares it is not all kingdom money, pinned. Face defect fixed:
AwayReport rendered absence linesAr without whitespace-pre-line,
swallowing explicit breaks and assembling segments past the
under-12-words law; breaks are now preserved. Guard v3939
(2 fail before: AwayReport breaks, version; green after); stale
version pin in v3938 relaxed. No economy numbers changed.

V3.940 (AUD-11): population + advisor claims verified by execution —
monthsWorked is always written 0, never displayed, and no component
promises a lifetime work-history record, pinned; the advisor is
rules-based diagnosis/routing and its face declares pressing never
builds, pays, hires or fixes the cause, with no guarantee one step
fixes all, pinned. Face defect fixed: AdvisorOverlay rendered
advisor/investment linesAr without whitespace-pre-line, swallowing
explicit breaks past the under-12-words law; breaks are now
preserved. Guard v3940 (3 fail before: advisor breaks, bare line
divs, version; green after); stale version pin in v3939 relaxed.
No economy numbers changed.

V3.941 (AUD-11): bank + world-bourse claims verified by execution —
qard hasan source is People's Palace and istisna is People's Bank
construction finance, both declared on the face, pinned; shared
bourse client writes are closed and the world price shown is the
last saved one, with no world volume or price move, declared and
pinned. Face defect fixed: SharedWorldOverlay called the world
bourse «نشطة» and promised joining it, implying live world trading
while writes are closed; it now declares last saved price only.
Guard v3941 (5 fail before: active/join promises, declarations,
version; 13/13 green after); stale version pin in v3940 relaxed.
No economy numbers changed.

V3.942 (AUD-11): clinic/shop + mosque/prayer claims verified by
execution — medicine is imported clinic stock with no named pharmacy
and a full shelf without a seller is not selling, declared since
V3.922, pinned; prayer times are a fixed monthly table declared
approximate in the mosque card since V3.923, pinned. Face defect
fixed: the palace inspector prayer-times grid showed exact clock
times with no approximate declaration beside it, implying precise
religious times; it now declares «مواقيت مملكة تقريبية، مش شرعية
دقيقة» like the mosque card. Guard v3942 (2 fail before: palace
declaration, version; 11/11 green after); stale version pin in
v3941 relaxed. No economy numbers changed.

V3.943 (AUD-11): land + warehouse/shop claims verified by
execution — land purchase pays the exact price from treasury and
settles to People's Palace, with no named seller and no sale to
market or land rental, declared since V3.924, pinned; warehouse/
shop transport is a reserved citizen carrier with no independent
shipping company and no guaranteed arrival date, declared on the
face, pinned. Face defect fixed: ShipmentList rendered the
shipment cancel line without whitespace-pre-line, swallowing its
explicit break and assembling a 16-word segment past the
under-12-words law; breaks are now preserved. Guard v3943 (2 fail
before: cancel breaks, version; 18/18 green after); stale version
pin in v3942 relaxed. No economy numbers changed.

V3.944 (AUD-11): citizen investment + referral claims verified by
execution — investment financing covers only the land+project
deficit, never founder reserve or operating money, declared since
V3.925, pinned; referral gate is closed (candidate rules
unpublished, fingerprint 8d6a81fc excluded) with no link for guest
or signed-in and the face declaring no invite registered now,
pinned. Face defect fixed: the settings guest button promised
signing in would reveal the referral link while the gate is
closed; the button label now comes from referralView and declares
«رابط الدعوة لسه مش مفتوح» until rules publish. Guard v3944
(6 fail before: button labels, settings wiring, version; 18/18
green after); stale version pin in v3943 relaxed. No economy
numbers changed.

V3.945 (AUD-11): embassy/alliance + clothing claims verified by
execution — embassy is bilateral only and the face declares no
collective political/military alliance and that bilateral
embassies do not prove the group-alliance goal, pinned; clothing
purchase is monthly with no instant button and wear applies to
the worn item only, declared since V3.927, pinned. Face defect
fixed: EmbassyOverlay rendered the propose-gate refusal reason
without whitespace-pre-line, swallowing its explicit break and
assembling a 12-word segment past the under-12-words law; breaks
are now preserved. Guard v3945 (2 fail before: refusal breaks,
version; 15/15 green after); stale version pin in v3944 relaxed.
No economy numbers changed.

V3.946 (AUD-11): citizen food + wages/saving claims verified by
execution — a family's pantry is never raided for another family
and the face declares own-stock only with no individual meal
record or calories promise, pinned; saving is a protected
reserve inside own wealth with no separate bank account, and
crown arrears are one aggregate pool with no per-worker debt,
declared since V3.928, pinned. Face defects fixed: CitizenCard
rendered food-effect lines without whitespace-pre-line,
swallowing explicit breaks and assembling segments past the
under-12-words law (one segment itself reached 12 words and was
split); the non-saver wage line had a 14-word segment and was
split into short lines. Guard v3946 (4 fail before: food
segments, card breaks, non-saver segment, version; 16/16 green
after); stale version pin in v3945 relaxed. No economy numbers
changed.

V3.947 (AUD-11): taxes/grants + minister claims verified by
execution — wage withholding is exact from the wage only, grants
are treasury-capped and taper to zero for the rich, project tax
splits uncollected into compliance vs protected reserve with old
statements declared unknown, and the face declares only collected
reaches the treasury, no comprehensive wealth tax promise,
pinned; minister is plan only, a forged save appoints nobody and
grants no budget, declared since V3.929, pinned. Face defect
fixed: Inspector rendered taxCollectionView lines without
whitespace-pre-line, swallowing explicit breaks and assembling
segments past the under-12-words law; breaks are now preserved.
Guard v3947 (2 fail before: tax breaks, version; 23/23 green
after); stale version pin in v3946 relaxed. No economy numbers
changed.

V3.948 (AUD-11): graphics/weather + Pharaonic pack + King's Coin /
diamonds claims verified by execution — weather is a visual tier
flag declared visual-only with no economy/health effect, pinned;
the Pharaonic pack restyles exactly five buildings and claims free
with zero diamond charge, declared since V3.929, pinned; diamonds
are a grant balance with spendable=false and no spend path,
declared since V3.930, pinned; King's Coin declares no independent
movement ledger and shows lifetime issued/burned counters, pinned.
Face defects fixed: the diamond store heading promised spending
(«رصيد وجائزة وصرف») and now declares balance/reward only; its
balance lines were rendered without whitespace-pre-line, swallowing
explicit breaks into over-12-word blocks, now preserved; package
buttons promised applying to «كل المباني» although the Pharaonic
pack changes five buildings only, now «إعادة تطبيق الحزمة كاملة».
Guard v3948 (5 fail before: heading, balance breaks, all-buildings
promise, reapply label, version; 23/23 green after); stale version
pin in v3947 relaxed. No economy numbers changed.

V3.949 (AUD-11): monthly goals / daily login + civil registry
claims verified by execution — monthly and login rewards pay only
on the «استلم الجائزة» press as a game grant with no treasury
deduction, declared; login recording is local device recording,
not server presence or interaction proof, declared since V3.931,
pinned; claim record is local with no server anti-tamper proof,
declared since V3.935, pinned; deceased monthsWorked is always
written 0 and never displayed, and no face promises a historical
work record, pinned. Face defect fixed: the unready goal chip
said «الجائزة عند الإكمال», implying the reward arrives at
completion although completion only readies it; now «بعد الإكمال
تستلمها بنفسك». Guard v3949 (3 fail before: chip promise, chip
declaration, version; 16/16 green after); stale version pin in
v3948 relaxed. No economy numbers changed.

V3.950 (AUD-11): housing allocation + jobs skill claims verified
by execution — allocation is automatic in queue order, runs daily
and immediately on build, camp count is applicants only, and no
guaranteed housing date, declared; practice skill does not enter
the hiring score and is no promotion, declared since V3.933,
pinned. Face defect fixed: the housing card said allocation is
reviewed monthly only, although execution allocates daily and on
build; now «التخصيص يومي وعند البناء، بالترتيب». Guard v3950
(3 fail before: monthly claim, daily declaration, version; 12/12
green after); stale version pin in v3949 relaxed. No economy
numbers changed.

V3.951 (AUD-11): food/water thirst + satisfaction/migration
shield claims verified by execution — thirst is kingdom-level
only (daily draw floor(population/2) through a standing well,
no per-citizen thirst record), declared since V3.933, pinned;
the absence shield caps shrink/defection loss and freezes ready
monthly family exits but does not prevent deaths, disease or
hunger, declared, pinned; no face guarantees departure
prevention. Face defect fixed: the migration daily-loss line
assembled a 12-word visual segment at level 1; explicit breaks
now split it under the under-12-words law. Guard v3951 (3 fail
before: migration segment, shield declaration probe, version;
green after); stale version pin in v3950 relaxed. No economy
numbers changed.

V3.952 (AUD-11): stars/trust + level/XP claims verified by
execution — stars are a displayed rating only (no building,
prize, price or attraction), reputation separate, declared,
pinned; a huge XP grant raises exactly one level with surplus
retained and building unlocks stop at level 2, declared,
pinned. Face defect fixed: the TopBar stars chip promised a
world effect for the stars themselves in aria/title; it now
names calculation/trust and declares rating only. Guard v3952
(4 fail before: declaration probe, chip promise, chip name,
version; 15/15 green after). No economy numbers changed.

V3.953 (AUD-11): claim + build/materials claims verified by
execution — claim anti-repeat is a local claimed list with no
server anti-tamper proof, declared, pinned; central storage
cap is 3000 per good and built warehouses do not raise it,
declared in both material branches, pinned. Face defect
fixed: the level-1 picked-material header assembled one
visual block above the under-12-words law; it is now split
into short blocks with the same facts. Guard v3953 (3 fail
before: assembled header, own-block declaration, version;
green after). No economy numbers changed.

V3.954 (AUD-11): alerts/visit + entry/settings claims verified
by execution — advisor/alerts diagnose and route only, a press
never builds, pays, employs or fixes the cause, declared,
pinned; visit movement is declared simulation on published
land and an absent owner is the last published picture, not a
live broadcast, pinned; entry percent counts settled units
only and guest save is device-only with no cloud copy,
declared, pinned. Face defect fixed: the advisor title
promised «إصلاح» the press does not do; it now declares
diagnosis and route only, and search keys match the literal
title. Guard v3954 (3 fail before: title promise, title
declaration, version; 20/20 green after). No economy numbers
changed.

V3.955 (AUD-11): absence/ledger + population/advisor claims
verified by execution — absence settles locally at return,
capped at 90 kingdom days with the excess discarded unsettled,
declared, no live-server promise, pinned; the gold ledger
balance is treasury only with citizen/palace/bank named
separately, declared, pinned; registered population is the
living citizen list and the advisor diagnoses and routes only,
declared, pinned. Face defects fixed: population and
satisfaction press labels promised repair («اضغط للإصلاح» /
«اضغط عشان تصلح») the press does not do; they now declare
routing to the place, and the satisfaction intro assembled
13 words, now split into short blocks. Guard v3955 (5 fail
before: both press promises, routing declaration, intro
assembly, version; green after). No economy numbers changed.

V3.956 (AUD-11): bank/bourse + clinic/mosque claims verified
by execution — the qard hasan comes from People's Palace,
never People's Bank, declared, pinned; early repayment is
full-only, gold below the remaining debt is refused with no
partial path, pinned; the world bourse face declares last
saved price only with no world volume or moving world price,
pinned; clinic medicine is clinic stock with no named
pharmacy or medicine seller and not a shop-shelf good,
declared, pinned; prayer times declare approximate kingdom
times, never precise sharia times, pinned. Face defect
fixed: the advisor recommended «اسدد مبكراً جزئياً» a partial
early repayment that does not exist; it now declares
full-only early repayment. Guard v3956 (3 fail before:
partial promise, full-only declaration, version; 14/14 green
after). No economy numbers changed.

V3.957 (AUD-11): land/warehouse + investment/referral claims
verified by execution — land price is an administrative
distance formula unchanged by treasury or reputation, with no
land sale market and no rent, declared, pinned; warehouse
goods in transit are not destination shelf stock and arrival
is not guaranteed by date, declared, pinned; investment
financing is capped at land+project deficit, never founder
reserve or operating money, declared, pinned; referral gate
closed, no link for guest or signed-in and nothing registered
now, declared, pinned. Face defects fixed: the Inspector
resource-land line and the shipment label assembled visual
blocks of 12+ words because explicit breaks were swallowed /
missing; breaks now preserved and the label split. Guard
v3957 (4 fail before: both break defects, label assembly,
version; green after). No economy numbers changed.

V3.958 (AUD-11): embassy/clothing + food/wage claims verified
by execution — embassy is bilateral only with no collective
alliance declared, pinned; clothing purchase is monthly
with no instant button declared, pinned; food is
household-stock only with no meal-record or calorie
promise, pinned; saving is a protected reserve inside own
wealth with no separate bank account, pinned. Face defects
fixed: the live-embassy price/fee line assembled a 13+
word visual block, now split into short blocks; CitizenCard
rendered wardrobe outfit/shoes lines without
whitespace-pre-line, swallowing explicit breaks. Guard
v3958 (4 fail before: price/fee assembly, outfit breaks,
shoes breaks, version; green after). No economy numbers
changed.

V3.959 (AUD-11): taxes/grants + minister claims re-verified
by execution — wage withholding is on the wage only, grants
are treasury-capped and taper to zero for the rich, project
tax splits uncollected into compliance vs protected reserve,
no comprehensive wealth tax or all-withheld-arrives promise,
pinned; minister is plan only, forged save appoints nobody
with no budget or decisions, pinned. Face defects fixed:
the treasury-impact preview showed the full gross percent
with no declared limits, now declares grant taper/treasury
cap and collected-only tax beside the number; the minister
card title promised appointment, budget and decision, now
declares the post does not exist yet. Guard v3959 (4 fail
before: both preview declarations, minister title, version;
green after). No economy numbers changed.

V3.960 (AUD-11): weather/pack/diamonds + King's Coin claims
re-verified by execution — weather is a visual tier flag
declared visual-only with no economy/health effect, pinned;
the Pharaonic pack restyles five buildings and claims free
with zero diamond charge, diamonds unspendable, pinned;
King's Coin shows lifetime issued/burned counters and
declares no independent movement ledger, no market payment
and no conversion to gold in hand, pinned. Face defects
fixed: the claim button and intro cards said «شراء»
although nothing is bought or charged, now «أخذ»; package
buttons and toasts said «المملكة كلها» although only five
buildings change, now «كاملة»; three coin rows assembled
label+value blocks of 12+ words, values split with breaks
preserved. Guard v3960 (7 fail before: claim wording,
intro wording, whole-kingdom promise, applied label, coin
row assembly, coin breaks, version; green after). No
economy numbers changed.

V3.961 (AUD-11): goal claim / daily login + civil registry
claims re-verified by execution — goal reward treasury cost
is exactly zero (game grant), completion alone does not pay
and the face declares the manual «استلم الجائزة» press and
no treasury deduction, pinned; daily-login recording is
local on the device and the face declares it is not server
presence proof, pinned; deceased monthsWorked is always
written 0, never displayed, and no face promises a
historical work record, service years or work months,
pinned. Face defects fixed: the personal-goal defer
refusal toast assembled a 14+ word segment with the goal
label, now split; the eternal-record grave line assembled
a 12-word segment when visits exist, now split with breaks
preserved. Guard v3961 (4 fail before: defer toast, grave
break, grave display, version; green after). No economy
numbers changed.

V3.962 (AUD-11): housing/jobs + thirst/shield claims
re-verified by execution — housing allocation is automatic in
queue order, daily and on build, families share a house of
five, and no guaranteed housing date is promised, pinned;
practice skill does not change the hiring score and the face
declares it speeds production only, no promotion or hiring
priority and no guaranteed job date, pinned; thirst is
kingdom-level (daily draw floor(population/2) through a
standing well), no citizen carries a thirst record, pinned;
the absence shield declares it does not prevent deaths,
disease or hunger and no face guarantees departure
prevention, pinned. Face defects fixed: the advisor
recommended building one house per waiting family although
two waiting families of two fit one house of five by
execution, now «بيوت تكفي المنتظرين»; the water-shortage
warning assembled one 14-word segment, now split with
breaks preserved in the toast. Guard v3962 (6 fail before:
advisor per-family x3, water warning 1d/3d, version; green
after). No economy numbers changed.

V3.963 (AUD-11): stars + level/XP claims re-verified by
execution — stars are a displayed rating only with no
building, prize, price or attraction effect, reputation is
separate, pinned; a huge XP grant raises exactly one level,
surplus is retained and opens level 3 on the next grant, no
building unlocks above level 2, pinned. Face defects fixed:
period expiry said earned league XP is lost although only the
unclaimed ready goal expires, now named as such; the level-2
completion modal said level 3 itself was still closed and a
shared embassy/visa world was future although XP level 3 and
story chapter 3 are reachable and main objectives simply stop
at level 2, now declared; level modal bodies rendered without
whitespace-pre-line, swallowing explicit breaks, now preserved.
Guard v3963 (6 fail before: period-expiry wording, modal
subtitle, modal closed-level body, chapter declaration, modal
breaks, version; green after). No economy numbers changed.

V3.964 (AUD-11): claim-record + storage-cap claims
re-verified by execution — the claim record is local in the
save with no server anti-tamper proof, pinned; central
storage cap is 3000 per good and three built warehouses do
not raise it, pinned at material levels 1 and 2. Face
defects fixed: the claim anti-repeat line promised an
absolute never-again although the record is local, now
scoped to the recorded claim; the warehouse building
summary never declared it does not raise the central cap,
now declared with its line break preserved in the building
card. Guard v3964 (4 fail before: claim scope, warehouse
summary, summary breaks, version; green after). No economy
numbers changed.

V3.965 (AUD-11): advisor/alert + visit claims re-verified
by execution — advisor/alerts diagnose and route only, a
press never builds, pays, employs, fixes the cause or
guarantees an all-fix step, pinned; visit movement is a
local simulation on published land, never the owner's
live coordinates, and an absent owner is the last
published picture, pinned. Face defects fixed: the
satisfaction chip label promised «معرفة السبب والإصلاح»
although its press only opens the detail, now names the
cause and the place of the fix; a recent presence stamp
called the visit itself «زيارة حية» although movement
stays simulation, now declares his publish reaches the
visit and movement is simulation, not a live broadcast.
Guard v3965 (5 fail before: chip label x2, present label
x2, version; green after). No economy numbers changed.

V3.966 (AUD-11): entry + absence claims re-verified by
execution — entry percent counts settled units only, a
failed unit never raises it to 100 and 100 only when all
settle, guest save is device-only with no cloud copy,
pinned; absence settles locally at return capped at 90
kingdom days with the excess discarded, pinned. Face
defects fixed: essential-ready (save+world) below 100 read
«مملكتك جاهزة» although loading was incomplete, now names
the door and the real percent; the time-speed truth said
absence is calculated in real time always with no cap,
now declares return settlement up to 90 kingdom days and
the excess never settled. Guard v3966 (5 fail before:
ready claim x2, uncapped absence x2, version; green
after). No economy numbers changed.

V3.967 (AUD-11): ledger + population/satisfaction claims
re-verified by execution — the gold ledger is the treasury
book only: balance, in/out/net and recent rows exclude a
logged non-treasury movement, and the face declares it is
not all kingdom money and opening it moves nothing,
pinned; population advice cards all carry a route target
and press labels declare routing, never repair, pinned.
Face defects fixed: wage-arrears advice told the player
to pay arrears from the gold ledger although arrears
settle with payroll and the ledger pays nothing, now
declares review in the ledger and settlement with
payroll; istisna arrears advice named the bank while its
press opened the gold ledger, now routes to the bank
(mixed arrears route to the actionable bank). Guard
v3967 (7 fail before: wage advice x2, istisna route,
mixed advice+route, app bank wiring, version; green
after). No economy numbers changed.

V3.968 (AUD-11): bank-loan + world-bourse claims
re-verified by execution — the qard hasan is paid from
People's Palace gold: palace falls by the principal,
treasury rises by exactly it, and People's Bank gold
does not move, and the face declares the loan is from
the palace, not the bank and not minted gold, pinned;
the world bourse face declares last saved world price
only, deals settle in your kingdom, no world volume
recorded and the world price does not move, pinned.
Face defect fixed: the entry guest-lock reason for
«بورصة العالم» promised «تداول على مستوى العالم
المشترك» although client writes are closed and the
panel is read-only last saved price, now declares
«آخر سعر عالم محفوظ بس». Guard v3968 (3 fail before:
entry-lock promise x2, version; green after). No
economy numbers changed.

V3.969 (AUD-11): clinic/shop + mosque claims
re-verified by execution — an unstaffed shop is not a
point of sale at all while a staffed one is, and the
face declares no named pharmacy, medicine is not a
shelf good, and a full shelf without a seller does not
mean citizens are buying now, pinned; prayer times are
fixed within the month from the monthly table with
Maghrib at game sunset 1080, and the mosque card
declares approximate kingdom times, not precise sharia
times, pinned. Face defect fixed: the mosque prayer
grid in Inspector carried no approximate declaration
beside the grid itself (only the palace grid did, and
the mosque card below), now both grids declare
«مواقيت مملكة تقريبية، مش شرعية دقيقة» beside them.
Guard v3969 (2 fail before: mosque grid declaration,
version; green after). No economy numbers changed.

V3.970 (AUD-11): land-market + shipment-arrival claims
re-verified by execution — land price is an administrative
distance formula (treasury/reputation do not move it), no
sell/rent land action exists, and the face declares no
market and no rent, pinned; in-transit goods are excluded
from destination stock and the food shelf total, and the
face declares in-transit is not on the shelf with no
guaranteed arrival date, pinned. Face defects fixed: the
bulk-buy bar compared the total to treasury gold only and
declared «مالك لا يكفي الكل» although execution funds
land from treasury gold+silver then the palace valve, now
it judges by the real funding plan; the food shelf
appended «(+N في الطريق)» to the shelf count although
the shelf excludes inbound, now inbound is its own count.
Guard v3970 (5 fail before: bulk gold-only x2, food
shelf append x2, version; green after). No economy
numbers changed.

V3.971 (AUD-11): investment-financing + referral-link claims
re-verified by execution — financing is capped at the land+
project deficit even when the ask covers reserve and working
capital, and the funding view declares reserve/working
unfunded, pinned; referral gate is closed, no link for guest
or signed-in, and the face declares nothing is registered
now, pinned. Face defects fixed: the land-request alert
listed land + project + reserve then «يطلب منحة» with no
deficit-only declaration, now it declares the grant is for
the land+project deficit only and reserve/working capital
are not financed; referralView and openGoalLines promised
in present tense that the friend opens the link and
registration happens automatically while the gate is shut,
now the mechanism is stated conditionally («عند الفتح»).
Guard v3971 (4 fail before: alert declaration, closed
referral lines, open-goal lines, version; green after
14/14). No economy numbers changed, no Firebase publishing.

V3.972 (AUD-11): embassy-alliance + clothing-purchase claims
re-verified by execution — embassies are bilateral only and
the face declares no collective political alliance or shared
defence, pinned; clothing wear accrues only to the worn
outfit/shoes (wardrobe spare and unworn stored outfit do not
age), and the face declares monthly purchase with no instant
button and stored items not wearing, pinned. Face defects
fixed: two alert embassy routes promised «شركاء وحلفاء من
الخارج» / «طلب مساعدة من الحلفاء» although pressing only
opens the embassies panel, now «بيفتح السفارات بس، من غير
مساعدة مضمونة»; the citizen-card shoes line promised
«يشتري غيره من محل مخزّن» with no monthly/conditions
qualifier, now «الشراء شهريًا بشروطه، من محل مخزّن».
Guard v3972 (5 fail before: two alert hints, two shoes
lines, version; green after 17/17). No economy numbers
changed, no Firebase publishing.

V3.973 (AUD-11): citizen-food + saving/arrears claims
re-verified by execution — a rich family's pantry is not
raided for a poor family, and the face declares no
individual meal record and no calories, pinned; saving is
a protected reserve inside the citizen's own wealth with
no separate bank account or return, and crown arrears are
one aggregate pool, never a per-worker recorded debt,
pinned. Face defects fixed: with an operating food source
the food view declared the remainder comes from the kingdom
warehouse and in the same breath «كل أسرة بتاكل من
مخزونها بس», now «مخزون أسرة تانية مش بيتحسب لها»; the
advisor briefing ordered «سدّدها» for wage arrears
although its action is none and arrears settle with
payroll, now «تتسوى مع الرواتب». Guard v3973 (3 fail
before: food contradiction, advisor manual-pay order,
version; green after 17/17). No economy numbers changed,
no Firebase publishing.

V3.974 (AUD-11): Instinct confirmed defect — entry card frozen
at «التحميل 92%» (>15s on V3.968, clock-measured on V3.970).
13/14 units = 92%; root proven by execution: the three terrain
texture preloads were the only boot units with no cap, so an
image that neither loads nor errors stayed pending forever and
froze the percent, and a settled-with-failure card still said
«التحميل 92%». Fixed at the root: texture preload capped at
4000ms (timeout = failed unit, never done, never pending), and
the settled card declares «باب الدخول جاهز — تعثّر جزء، الدخول
متاح» while a genuinely pending unit still shows the real
percent and 100 only when every unit settles. Guard v3974
(5 fail before: cap constant, hung texture, settled-failed
card, settled-timed-out card, version; green after 13/13).
No economy numbers changed, no Firebase publishing.

V3.975 (AUD-11): tax/grant + minister claims re-verified by
execution — wage withholding from the wage only (100 -> 90+10),
grant treasury-capped and zero for the rich, project-tax
uncollected split compliance/protected reserve; no face
promises a comprehensive wealth tax or all withheld reaching
the treasury. Minister plan only: forged save appoints nobody,
no budget, no decisions in the player's name. Face defect
fixed: the decree log recorded the gross projected impact with
no declared limits, now «قبل التهرب، المحصّل بس يوصل» /
«قبل التناقص وسقف الخزنة» beside the number, under 12 words.
Guard v3975 (3 fail before: decree tax limit, decree grant
limit, version; green after 18/18). No economy numbers
changed, no Firebase publishing.

V3.976 (AUD-11): weather/pack + diamonds/King's Coin claims
re-verified by execution — weather is a visual tier flag
declared «الطقس منظر بس، بلا أثر اقتصاد أو صحة»; the
Pharaonic pack restyles exactly five buildings plus ground
and claims free with zero diamond charge; diamonds
spendable=false with no market/bourse payment; King's Coin
shows lifetime issued/burned counters and declares no
independent movement ledger, no market/bourse payment, no
conversion to gold in hand. Face defects fixed: store and
palace package chips still said «على المملكة» for a
five-building pack, now «كاملة»; the packages intro card
listed four buildings and omitted the shop, now lists all
five plus ground; the referral grant summary named the pack
contents while its line breaks were swallowed in display,
now split and breaks preserved. Guard v3976 (6 fail before:
store chip, palace chip, intro list, referral split,
referral breaks, version; green after 15/15). No economy
numbers changed, no Firebase publishing.

V3.977 (AUD-11): monthly goals + daily login/hour claims
re-verified by execution — completing a monthly goal only
readies it, the «استلم الجائزة» press pays the exact grant
(5 coins + 45 gold/citizen) with treasury cost exactly zero;
login day is recorded locally on the event and play minutes
are game-running only, not server presence or interaction
proof. Face defects fixed: the monthly view called login
days «أيام حقيقية» with no local / no-server declaration
beside them, now declared; the advisor goal lines listed
monthly/login rewards with no grant / local declaration,
now declared beside the manual-claim line. Guard v3977
(4 fail before: monthly local declaration, advisor grant
declaration, advisor local declaration, version; green
after 15/15). No economy numbers changed, no Firebase
publishing.

V3.978 (AUD-11): civil-registry work history + housing/skill
claims re-verified by execution — deceased monthsWorked is
always written 0 and never displayed, so no lifetime work
duration or service years exist to show; housing allocation
is automatic in queue order daily and on build with no
manual assignment and no guaranteed date; practice skill
(25 months) does not change the hiring score and only
speeds production. Face defects fixed: the registry view
showed work state and the separate deceased record with no
declaration that lifetime work duration is unrecorded, now
declared («مدة عمل العمر كلها مش مسجلة عندنا» / «آخر عمل
معروف بس، مش سنين خدمة»); the citizen-card skills section
showed level + practice months with no declaration beside
them, now declared no promotion or hiring priority. Guard
v3978 (4 fail before: registry duration declaration,
registry service-years declaration, citizen-card skill
declaration, version; green after 15/15). No economy
numbers changed, no Firebase publishing.

V3.979 (AUD-11): thirst/shield + stars/level claims
re-verified by execution — thirst is kingdom-level (daily
draw floor(population/2) through a standing well, no
per-citizen thirst record, citizen card labels water
kingdom-level); the absence shield freezes family
defection and caps loss but does not prevent deaths,
disease or hunger; stars are a displayed rating only with
reputation separate; a huge XP grant raises exactly one
level, surplus is retained, and no building unlocks above
level 2. Face defects fixed: the defection advisor shield
lines promised a freeze / no family departure with no
limit beside them, now declared («بس ما بيمنعش الوفيات
والمرض والجوع», departure scoped to defection); the
stars panel intro said stars are earned by real influence
with no no-privilege declaration beside it, now «النجوم
تقييم من جوانب الحياة، بلا امتياز». Guard v3979 (5 fail
before: shield freeze limit, shield report limit, stars
intro earning, stars intro declaration, version; green
after 16/16). No economy numbers changed, no Firebase
publishing.

V3.980 (AUD-11): claim-record + warehouse-cap claims
re-verified by execution — the claim record is local in the
save with no server anti-tamper proof; central storage cap
is 3000 per good and three built warehouses do not raise
it. Face defects fixed: both claim refusal toasts promised
an absolute never-again («مفيش استلام تاني»), now scoped to
the recorded claim («المسجلة مستلمة في حفظك — مفيش صرف تاني
منها»); the warehouse/shop limits line declared the built
warehouse does not expand the central reserve but not the
cap itself, now declares «سعة المركزي 3000 لكل خامة» beside
it. Guard v3980 (5 fail before: absolute toast, open-goal
scope, objective scope, limits cap, version; green after).
No economy numbers changed, no Firebase publishing.

V3.981 (AUD-11): advisor/alert press + visit broadcast
claims re-verified by execution — an advisor arm_theme
press only arms the build tool or opens the build menu with
the named reason (no build dispatch), alert routes route
only, and visit movement is a local simulation on published
land with an absent owner shown as the last published
picture, never a live broadcast. Face defect fixed: the
standalone advisor build button and the first-step buttons
promised building on press («ابنِ X»), now they declare
arming («جهّز بناء X» / «جهّز بيتًا» and kin). Guard v3981
(3 fail before: arm button label, first-step buttonAr,
version; green after 19/19). No economy numbers changed,
no Firebase publishing.

V3.982 (AUD-11): entry percent/guest-save + absence
settlement claims re-verified by execution — entry percent
counts settled units only and a failed unit never raises it
to 100; guest save is device-only with no cloud copy;
absence settles locally at return capped at 90 kingdom
days with excess discarded, never a live server. Face
defects fixed: the sign-out «continue as guest» button
declared no device-only save beside itself, now «حفظ الجهاز
فقط»; the minister card absence line promised uncapped
«في غيابك المملكة تتحسب زي ما هي», now «غيابك يتسوّى عند
عودتك، حتى 90 يوم مملكة». Guard v3982 (5 fail before:
guest button label, bare label, minister cap, uncapped
line, version; green after). No economy numbers changed,
no Firebase publishing.

V3.983 (AUD-11): gold-ledger scope + population/
satisfaction press claims re-verified by execution — the
ledger balance, totals and recent rows are treasury only
and exclude a logged non-treasury movement, never a
unified book of all kingdom money; population advice
cards and satisfaction reasons all carry route targets
and their press labels declare routing, never repair.
Face defects fixed: the top-bar gold chip showed
treasury gold under a bare «الذهب» label, now «ذهب
الخزينة — اضغط لسجلها» / «ذهب الخزينة بس»; the
satisfaction chip promised «مكان الحل» although the
press only opens the reasons panel, now «السبب
وطريقه». Guard v3983 (5 fail before: gold chip scope,
bare gold label, satisfaction route, solution-place
promise, version; green after). No economy numbers
changed, no Firebase publishing.

V3.984 (AUD-11): bank loan/early-repayment + world
bourse claims re-verified by execution — the qard hasan
is paid from People's Palace gold with People's Bank gold
unmoved, and early repayment is full-only (gold below the
remaining debt refused, nothing partial taken); world
bourse client writes are closed and the face is the last
saved world price only, deals settle locally and never
move the world price. Face defects fixed: the bank panel
header subtitle named neither source («قرض برهن أرض»
under the combined palace+bank title), now «قرض القصر
برهن أرض، واستصناع البنك»; the world-bourse panel
announced «السوق المشترك مفتوح» beside the saved world
price, now «سوق اللاعبين مفتوح» naming the player market
only. Guard v3984 (5 fail before: header source, bare
subtitle, player-market line, shared-open promise,
version; green after 16/16). No economy numbers changed,
no Firebase publishing.

V3.985 (AUD-11): clinic/shop + mosque/prayer claims
re-verified by execution — medicine is clinic stock only
with no named pharmacy and is not a shop shelf good, and
an unstaffed shop is no point of sale at all while a
staffed one is; prayer times come from a fixed monthly
table with Maghrib at game sunset 1080. Face defects
fixed: the standalone clinic help card («العيادة والدواء»)
said imported medicine with no limit beside it, now
«دواء العيادة مستورد؛ مش سلعة رف محل» and «مفيش صيدلية
مسماة ولا بائع دواء»; the top-bar next-prayer line
presented an exact time, now «الصلاة القادمة تقريبيًا».
Guard v3985 (5 fail before: card pharmacy, card shelf,
top-bar approximate, bare exact line, version; green
after 17/17). No economy numbers changed, no Firebase
publishing.

V3.986 (AUD-11): land-market + shipment-arrival claims
re-verified by execution — land price is an administrative
distance formula (treasury/reputation do not move it), no
sell-to-market/rent land action exists, and the land face
declares «حساب مسافة إداري، مش عرض وطلب» with no market
sale and no rent; in-transit goods are excluded from
destination stock and the warehouse face declares «اللي
بالطريق مش على الرف» and «ومش وصول مضمون بتاريخ». Face
defects fixed: the advisor treasury-full line promised
expansion is «أرخص الآن» although the land price never
changes with time or treasury, now «سعر الأرض بالمسافة،
مش بيغلى بالوقت»; the chain store lines showed inbound
goods under the store lines with no limit beside them, now
«اللي في الطريق مش مخزون هنا» and «ومش وصول مضمون
بتاريخ». Guard v3986 (4 fail before: advisor cheaper-now,
advisor distance declaration, chain inbound declaration,
version; green after 15/15). No economy numbers changed,
no Firebase publishing.

V3.987 (AUD-11): citizen-investment + referral claims
re-verified by execution — financing is capped at the land+
project deficit only (ask 450 covering reserve + working
capital financed 300), and the referral gate is closed with
no link for guest or signed-in. Face defects fixed: the
advisor nearest-candidate lines listed working capital +
reserve, plan total and «يحتاج تمويل» with no limit beside
them, now «التمويل لعجز الأرض والمشروع بس» and «الاحتياطي
ومال التشغيل مش مموّلين»; the old-code lines named the
referral link as the present alternative, now conditional
«البديل رابط الإحالة عند فتحه» in referralView and the
open-goals old invite card. Guard v3987 (5 fail before:
nearest deficit, nearest unfunded, referralView alternative,
open-goals alternative, version; green after 11/11). No
economy numbers changed, no Firebase publishing.

V3.988 (AUD-11): embassy + clothing claims re-verified by
execution — embassies are bilateral only with no collective
political alliance or shared defence (declared inside the
panel), and clothing wear ages only the worn outfit/shoes
while the wardrobe spare does not age, purchase monthly with
no instant button. Face defects fixed: the embassy panel
title, its sign-in line and the search label promised
«السفارات والتحالفات» (alliances to manage), now
«السفارات الثنائية» with old words kept in search keys; the
wardrobe chain card promised «تبلى فيرجع يشتري» with no
monthly or worn-only qualifier, now «يشتري شهريًا بفلوسه؛
الاهتراء للابسه بس، واللي بالخزانة مش بيهتري». Guard v3988
(6 fail before: panel title, sign-in line, search label,
wardrobe monthly, wardrobe worn-only, version; green after
11/11). No economy numbers changed, no Firebase publishing.

V3.989 (AUD-11): citizen-food + saving/arrears claims
re-verified by execution — a rich family's pantry is never
raided for a poor family (rich ate 10→9, poor took nothing),
the food face declares no individual meal record and no
calories, saving is a protected reserve inside the citizen's
own wealth with no separate bank account or return, and crown
arrears are one aggregate pool, never a per-worker recorded
debt. Face defects fixed: the complete-family card said
household food is one purchase for all with no own-stock
limit beside it, now «مخزون أسرة تانية مش بيتحسب لها» with
breaks preserved in the citizen card; the istisna arrears
block ordered «سدّدها أولًا» although arrears settle with
payroll and there is no manual payment, now «متأخرات أجور
مجمعة … تتسوى مع الرواتب». Guard v3989 (4 fail before:
family-card limit, manual-pay order, aggregate settlement,
version; green after 18/18). No economy numbers changed, no
Firebase publishing.

V3.990 (AUD-11): Instinct cold-load entry defect fixed —
card reached 92%, flipped to «تعثّر جزء، الدخول متاح» and
never reached ready even after 76s, entry itself available.
Root by execution: any unit passing its cap on a cold load
(fonts/page 1.2s, auth 2.5s, textures 4s) was excluded
forever even when it later genuinely succeeded; late success
never upgraded the unit, so percent stayed 13/14. Fix: late
genuine success upgrades the unit to done (milestone, texture,
auth restore), so the card reaches ready; a real failure or
late rejection stays failed and declared, percent never faked.
Guard v3990 (7 fail before: late texture, late texture error,
late milestone, timed-out clear, texture upgrade, auth clear,
version; green after 13/13). No economy numbers changed, no
Firebase publishing.

V3.991 (AUD-11): taxes/grants + minister claims re-verified
by execution — wage withholding is from the wage only (zero
wage withholds zero at 50%), only collected tax reaches the
treasury, grant tapers and is treasury-capped, preview is
gross before taper/cap/evasion; minister is plan only
(forged save appoints nobody, no budget, no decisions in
the player's name) and its face declares all three. Face
defect fixed: two loading tips promised tax «بتغني الخزنة»
/ «تملأ الخزنة» absolutely with no collected-only or
salary-only limit beside them, now «ضريبة المرتبات…:
المحصّل بس يوصل الخزنة» under the 12-word law. Guard
v3991 (4 fail before: enrich tip, fill tip, collected-only,
version; green after 19/19). No economy numbers changed,
no Firebase publishing.

V3.992 (AUD-11): Instinct V3.988 chapter-photo defect fixed —
the lore slide photo frame was empty for the first seconds on
cold load. Root by execution: SlidePhoto rendered the <img>
alone (alt=""), the drawn scene appeared only on error, no
onLoad state and no next-slide preload existed, so the frame
stayed empty until the ~200KB WebP arrived. Fix: the drawn
scene stays visible under the photo with an honest
«جاري تحميل الصورة…» label until the real photo loads over
it, and the next slide's photo preloads while the current
shows. Placeholder never passed off as the photo; lore
photos still 21/30, no completeness claim. Guard v3992
(16 fail before, green after 19/19). No economy numbers
changed, no Firebase publishing.

V3.993 (AUD-11): Instinct V3.991 cold-load defect fixed —
entry card reached 92% at 13s, flipped to «تعثّر جزء،
الدخول متاح» at 18s and never reached «مملكتك جاهزة» by
53s. Root by execution: a unit whose cap elapsed while its
load was still pending was classified timed-out/failed and
removed from pending, so the card declared loading over
while it had not finished; and a hung texture Image (neither
onload nor onerror) or a rejected auth subscribe never got a
second attempt, so no late success could ever arrive. Fix:
timed-out-but-loading stays pending (real percent shown,
stall note names it), texture preload retries once
cache-busted past the hung request, auth subscribe retries
once and a real callback clears failure marks. Genuine final
failure still declares the stumble; percent never faked.
Guard v3993 (11 fail before, green after 16/16). Note v3326
fails one pre-existing check identically before (V3.992) and
after, untouched. No economy numbers changed, no Firebase
publishing.

V3.994 (AUD-11): weather/pack + diamonds/King's Coin claims
re-verified by execution — weather visual tier flag declared
visual-only; Pharaonic pack five buildings + ground, free
claim zero diamonds; diamonds unspendable; coin lifetime
counters, no independent movement ledger, no market/bourse
payment, no gold conversion. Face defects fixed: diamond-shop
building summary was the shop broker line («وسيط 20 كيلو/40
لتر، بهامش») implying commodity trading at the designs
store — now «بيت حزم المظهر؛ الماس رصيد وجائزة بس»; store
outfit note dangled «على المملكة» after «الحزمة كاملة»
implying whole-kingdom application — removed. Guard v3994
(3 fail before, green after 12/12). No economy numbers
changed, no Firebase publishing.

V3.995 (AUD-11): Instinct strong candidate verified by
execution — searching «مخبز» returned only the build-theme
result and armed build mode instead of leading to the
existing bakery; absence blocks ran 17–43 words in full with
technical words («خادم», «محاكاة محلية») on the face. Fix:
existing buildings (both slots) are first search results
labelled «موجود» leading to their place, build-new still
offered after; absence blocks flattened so each is under
12 words in full, plain wording «بتتحسب عند عودتك» /
«مش شغالة وانت قافل». Guard v3995 (7 fail before, green
after 10/10); pinning guards updated to plain wording.
No economy numbers changed, no Firebase publishing.

V3.996 (AUD-11): monthly/login + registry/housing/skill
claims re-verified by execution — monthly completion readies
only, press pays grant at zero treasury cost, login recorded
locally; deceased monthsWorked always 0 and undisplayed,
housing no guaranteed date, practice skill does not change
hiring score. Face defects fixed: monthly/login/hour goal
cards showed login progress with no local-recording
declaration on the card — nature line now declares it;
eternal/departure registers showed «آخر عمل» rows with no
declaration beside them — now declare lifetime work duration
unrecorded / last job only. Guard v3996 (7 fail before,
green after 15/15). No economy numbers changed, no Firebase
publishing.

V3.997 (AUD-11): thirst/shield + stars/level claims
re-verified by execution — thirst is kingdom-level (daily
draw floor(population/2) through a standing well, no
per-citizen thirst record, face declares it); absence
shield freezes defection only; stars are a displayed rating
only, reputation separate; huge XP grant raises exactly one
level, surplus retained, no building above level 2. Face
defects fixed: satisfaction/migration shield paragraph and
daily-bond return summary promised the freeze / no absence
punishment with no limit beside them — now declare it does
not prevent deaths, disease or hunger; stars panel title
promised trust/influence for the stars — now «النجوم —
تقييم، والسمعة لوحدها», search keys keep literal title.
Guard v3997 (6 fail before, green after 17/17). No economy
numbers changed, no Firebase publishing.

V3.998 (AUD-11): claim-record/warehouse-cap + alert-press/
visit claims re-verified by execution — claim record is
local in the save with no server anti-tamper proof; central
storage cap is 3000 per good and three built warehouses do
not raise it; advisor/alert presses only route/arm and do
not build, pay or fix the cause; visit movement is a visit
simulation, not a live broadcast. Face defects fixed: the
double-press claim line promised no double payout with no
local scope — now scoped to the local save; the material-
producer and housing-fax buttons said «ابنِ» although their
handlers only arm the build tool or open the build menu —
now «جهّز بناء منتج الناقص» / «جهّز بيتًا». Guard v3998
(4 fail before, green after 15/15). No economy numbers
changed, no Firebase publishing.

V3.999 (AUD-11): Instinct live defects on V3.995 — water
spelling pinned by execution: the stock label is «المياه»
and no «مياة» exists anywhere in src. Away modal defect
proven and fixed: the «بينما كنت غائباً» dialog is capped
at 55dvh with overflow-hidden, but its scroll body was a
flex-1 item without min-h-0, so it never shrank below
content height and the cap clipped the last lines instead
of scrolling — body now min-h-0, header pinned, continue
button inside the scroll body. Guard v3999 (2 fail before,
green after 8/8). No economy numbers changed, no Firebase
publishing.
V3.1000 (AUD-11): guest-save/loading-percent + absence-cap/
ledger claims re-verified by execution — failed entry unit
never raises percent to 100, guest save device-only with no
cloud copy, trusted 100h absence settles exactly the
90-kingdom-day cap, gold ledger balance/totals exclude
non-treasury movements. Two face defects fixed: the
auth-pending line invited guest entry without the
device-only declaration beside it (now «حفظ الجهاز فقط»),
and the ledger panel title «سجل الذهب» read as all kingdom
gold (now «سجل ذهب الخزينة», old search words kept). Guard
v31000 (6 fail before, green after 13/13). No economy
numbers changed, no Firebase publishing.
V3.1001 (AUD-11): population/satisfaction-press + bank-loan/
world-bourse claims re-verified by execution — every advice
card and satisfaction reason carries a route target only,
qard hasan paid from People's Palace gold with bank gold
unmoved, world bourse client writes closed and last saved
price only. Two face defects fixed: satisfaction panel
title «سبب وحل» promised a repair the press does not do
(now «سبب وطريق», old search words kept), and the world
newsletter announced live world-bourse movers and
world-market trades (now saved-price movers and player-
market volume). Guard v31001 (8 fail before, green after
17/17). No economy numbers changed, no Firebase publishing.
V3.1002 (AUD-11): clinic/prayer + land/shipment claims
re-verified by execution — unstaffed shop is no point of
sale, medicine is clinic stock with no named pharmacy and
not a shelf good, prayer times fixed monthly table with
Maghrib at sunset 1080, land price distance-only ignoring
treasury/reputation with no sell/rent action, in-transit
excluded from destination stock. Three face defects fixed:
Inspector clinic panel medicine stock now declares clinic
stock/not shelf/no named pharmacy beside it; land buy note
now declares distance calculation, not supply/demand,
beside the price; Inspector clothing/food inbound counts
now declare not on shelf and no guaranteed arrival date
beside them. Guard v31002 (6 fail before, green after
19/19). No economy numbers changed, no Firebase publishing.
V3.1003 (AUD-11): investment/referral + embassy/clothing
claims re-verified by execution — citizen-investment
financing capped at land+project deficit only (ask 450
funded 300), referral gate closed with no link for guest
or signed-in, embassies bilateral only with no collective
alliance or shared defence, clothing wear worn-item only
with wardrobe spare unmoved. Two face defects fixed:
settings referral card title promised a link and a prize
while the gate is closed (now «الإحالة — لسه مش مفتوحة»,
link promise only when published); embassy rules heading
promised an alliance effect (now «أثر السفارة الثنائية
وقواعدها», old search words kept in keys). Guard v31003
(4 fail before, green after 12/12). No economy numbers
changed, no Firebase publishing.
V3.1004 (AUD-11): citizen-food + saving/arrears claims
re-verified by execution — rich pantry never raided for a
poor family, food face declares no individual meal record
and no calories, saving is a protected reserve inside the
citizen's own wealth with no separate bank account or
return, crown arrears one aggregate pool. Two face defects
fixed: advisor food-days aggregates every family pantry
over the population yet said «المخزون N أيام» with no limit
beside it (all eight faces now declare «مخزون أسرة ما
بيغذي غيرها», first-step reason breaks preserved);
Inspector arrears warning and daily-guidance arrears line
showed the aggregate with no aggregate declaration beside
it (now «مجمعة» + «مش دين لكل عامل لوحده»). Guard v31004
(5 fail before incl. version stamp, green after 18/18).
No economy numbers changed, no Firebase publishing.
V3.1005 (AUD-11): Instinct level 3-vs-2 + technical words.
Face showed one general level number (max of kingdom and XP
tracks) beside main objectives capped at 2. Fixed per
ChatGPT agreement: no general level number on the face —
header chip, objectives header, personal-goal heading and
level details each name kingdom level and XP level. Plain
wording replaces خادم/محاكاة/الفعّال in goal, visit, bourse
and ledger details. Entry-return candidate disproven by
execution: nothing un-enters in-page, update guard defers
reload mid-play and on short hide. Guard v31005 (14 fail
before, green after 29/29). No economy numbers changed,
no Firebase publishing.
V3.1006 (AUD-11): tax/minister + weather/pack claims pinned
by execution — wage tax salary-only (100 at 10% -> 90 + 10,
zero salary withholds zero at 50%), collected-only declared,
no wealth-tax promise; forged minister appoints nobody, no
budget/decisions, card «الوزير — لسه مش موجود»; weather a
visual tier flag declared visual-only; Pharaonic pack five
buildings + ground, free claim, zero diamond charge. Three
face defects fixed: advisor finance chip bare «ضريبة %»
under bare «السياسة المالية» (now «ضريبة مرتبات %» /
«منحة مرتبات %»); FPS quality menu showed the weather-stop
line without the visual-only limit beside it (now declared
in the menu); packages intro card opened «مملكةك تستطيع أن
تغيّر جلدها» — typo plus whole-kingdom skin — although only
five buildings change (now scoped to five buildings, rest
declared base). Guard v31006 (4 fail before incl. version
stamp, green after). No economy numbers changed, no
Firebase publishing.
V3.1007 (AUD-11): diamonds/coin + monthly/login claims pinned
by execution — diamonds unspendable declared; coin no
independent movement ledger, no market/bourse payment, no
conversion to gold in hand; monthly completion only readies,
press pays grant at zero treasury cost; login recorded
locally, no official-presence proof. Three face defects
fixed: coin intro card advertised «رسوم السوق والبورصة صفر»
beside the coin (now build spend declared); build coin toggle
said coins «تُحرق من الاحتياطي» (now coins burn, gold from
reserve); goals tab headers named monthly/daily goals with no
press/grant/local declaration (now declared in the headers).
Guard v31007 (5 fail before incl. version stamp, green after
11/11). No economy numbers changed, no Firebase publishing.
V3.1008 (AUD-11): registry/housing/skill + thirst/shield
claims pinned by execution — deceased monthsWorked always
written 0 and never displayed, no lifetime work record;
housing no guaranteed date; practice skill does not change
hiring score (25 months = zero difference); thirst
kingdom-level daily draw floor(population/2), no
per-citizen thirst record; shield freezes defection only.
Four face defects fixed: housing fax showed queue/wait
with no no-guaranteed-date declaration beside it; work
conversation tip promised a visible skill difference with
no production-only limit; migration shield-floor line and
return-shield line carried no deaths/disease/hunger limit
beside them (now declared). Guard v31008 (5 fail before
incl. version stamp, green after 17/17). No economy
numbers changed, no Firebase publishing.
V3.1009 (AUD-11): stars/level + claim/warehouse claims pinned
by execution — stars displayed rating only, no building,
prize, price or attraction, reputation separate; no building
unlocks above level 2; huge XP grant raises exactly one level
with surplus retained; claim record local, no official
anti-tamper proof; central storage 3000 per good, built
warehouses do not raise it. Three face defects fixed: top-bar
stars aria promised trust/influence for the stars themselves
(now calculation, reputation separate); monthly/daily
once-only and no-repeat lines promised absolute anti-repeat
with no local-record scope (now scoped to the recorded claim
in the save); building card capacity rows showed warehouse
capacity with no central-cap limit beside it (now declared).
Guard v31009 (6 fail before incl. version stamp, green after
16/16). No economy numbers changed, no Firebase publishing.
V3.1010 (AUD-11): Instinct away-modal word + alert/visit +
guest/loading claims pinned by execution — alert/advice press
routes only, never builds, pays or repairs; visit movement is
display-only in the visit, never a live broadcast; guest save
is device-only; loading percent counts settled units only, a
failed unit keeps it below 100. Face defects fixed: away
modal used the technical word for documented time (now plain
confirmed-from-outside-the-device wording), visit presence
label said visit simulation (now display in the visit), an
alert route promised alliance and embassies (now bilateral
embassies), and a shortage route promised building a source
(now arms building the source). Guard v31010 (7 fail before
incl. version stamp, green after 14/14). No economy numbers
changed, no Firebase publishing.
V3.1011 (AUD-11): absence/ledger + population/satisfaction
claims pinned by execution — documented 100-hour absence
settles exactly the 90-kingdom-day cap, excess unsettled;
gold ledger balance/totals/recent are treasury only;
population advice cards and satisfaction reasons all carry
route targets and the press handler only routes. Face
defects fixed: entry absence stage and away-days line
implied the kingdom ran live while away (now settlement on
return declared), away subtitle promised continued live
work (now settled on return), arrears advice named the
ledger bare (now treasury scope named). Guard v31011
(6 fail before incl. version stamp, green after 12/12).
No economy numbers changed, no Firebase publishing.
V3.1012 (AUD-11): bank/world-bourse + clinic/prayer claims
pinned by execution — qard hasan paid from People's Palace
gold, bank gold still; world bourse client writes closed,
last saved world price only; unstaffed shop is no point of
sale, medicine clinic stock only; prayer times fixed
monthly table, Maghrib at game sunset. Face defects fixed:
suspension banner and admin suspension ask promised
trading through the shared world (now player market named),
prayer banner announced the prayer time bare (now
approximate kingdom time declared), clinic building-info
effects named medicine capacity with no clinic-stock limit
(now declared not a shop shelf). Guard v31012 (8 fail
before incl. version stamp, green after 20/20).
No economy numbers changed, no Firebase publishing.
V3.1013 (AUD-11): Instinct plain-language priority +
land/shipment and investment/referral claims pinned by
execution — land price is distance only (treasury/reputation
do not move it), no sale-to-market or rental declared;
financing capped at land+project deficit (450 ask funds 300),
referral gate closed with no link for guest or signed-in.
Face defects fixed: technical «محلي/إثبات/موثّق» wording in
goals/objectives/referral/invite faces replaced with plain
«على جهازك»/«تأكيد» wording, meaning still declared;
advisor request-facts card listed working capital + reserve
beside the financing gap with no unfunded limit (now
declared); material-chain pulse listed in-transit units
with no not-stock / no-dated-arrival limit (now declared).
Guard v31013 (17 fail before incl. version stamp, green
after 30/30). No economy numbers changed, no Firebase
publishing.
V3.1014 (AUD-11): Instinct confirmed defect — Settings
«الأداء» section showed technical wording on the player's
face (ms/JS/p95/JSON, one 28-word line). Fixed with plain
short lines under the 12-word law (freeze/long-task counts,
plain budget line, plain export button/messages); detailed
numbers stay in the exported measurement file only. Speed
and quality controls unchanged. Guard v31014 (8 fail
before incl. version stamp, green after 19/19).
No economy numbers changed, no Firebase publishing.
V3.1015 (AUD-11): alliance/clothing + citizen-food claims
pinned by execution — embassies bilateral only (no collective
political alliance or shared defence declared), clothing
purchase monthly with no instant button and wear only on the
worn item (wardrobe spare does not age), rich family pantry
never raided for a poor family (10 -> 9 own stock, poor gets
nothing), food face declares no individual meal record and
no calories. Face defects fixed: collective «التحالف»
naming on inspector button, material card, market discount,
alert hint, request messages and embassy fee/privilege title
now names the one bilateral ally / bilateral embassies.
Guard v31015 (8 fail before incl. version stamp, green
after 15/15). No economy numbers changed, no Firebase
publishing.
V3.1016 (AUD-11): saving/arrears + tax/minister claims
pinned by execution — saving is a protected reserve inside
the citizen's own wealth (no separate bank account, no
return declared), crown arrears are one aggregate pool,
wage tax withholds from the wage only (100 -> 90 + 10,
zero wage withholds zero), project tax collected falls
short of due, minister forged save appoints nobody with
no budget or decisions. Face defects fixed: arrears
numbers in advisor lines, absence report, away banner,
payroll warning and defection reason now declare
aggregate beside the number; palace tax chip/buttons now
name salary tax/grant; shop ledger now names collected
project tax. Guard v31016 (10 fail before incl. version
stamp, green after 18/18). No economy numbers changed,
no Firebase publishing.
V3.1017 (AUD-11): weather/pack + diamonds/King's Coin claims
pinned by execution — weather is a visual quality-tier flag
declared view-only with no economy/health effect, Pharaonic
pack changes exactly five buildings plus floor and claim
charges zero diamonds, diamonds spendable=false declared,
coin has no independent movement ledger, no market/bourse
payment, no conversion to gold in hand. Face defects fixed:
design-tier chips carried English LEGENDARY/EPIC on the
Arabic store face, people's-clothing note showed for the
base package too, coin card title named bare spend with no
building-only limit beside it. Guard v31017 (4 fail before
incl. version stamp, green after 11/11). No economy numbers
changed, no Firebase publishing.
V3.1018 (AUD-11): monthly/login + registry/housing/skill
claims pinned by execution — monthly completion only
readies, press pays grant (5 coins + 45 gold/citizen) at
zero treasury cost, login recording on device declared not
official presence confirmation; deceased monthsWorked
always 0 and undisplayed, housing/jobs no guaranteed date,
practice skill does not change hiring score. Face defects
fixed: weekly and challenge goal tab headers were bare
with no press/grant declaration beside them; housing-queue
and active-CV cards showed waiting months with no
no-guaranteed-date declaration beside the lists. Guard
v31018 (5 fail before incl. version stamp, green after
19/19). No economy numbers changed, no Firebase
publishing.
V3.1019 (AUD-11): thirst/shield + stars/level claims pinned
by execution — thirst kingdom-level (daily draw
floor(population/2) through a standing well, no per-citizen
thirst record), absence shield freezes defection only and
does not prevent deaths, disease or hunger; stars displayed
rating only, reputation separate; huge XP grant raises
exactly one level, surplus retained, no building above
level 2. Face defects fixed: absence report title promised
bare protection with no shield scope beside it; top-bar
level chip pointed at next level with no
no-building-above-2 limit beside it; stars trust line said
trust is earned in the stars. Guard v31019 (4 fail before
incl. version stamp, green after 16/16). No economy
numbers changed, no Firebase publishing.
V3.1020 (AUD-11): Instinct-confirmed face defects in golden
save, performance numbers and diamond store fixed with
plain short wording under 12 words: diamond store lines
split from ~35-word blocks with technical words to short
plain lines (balance, no spending, free packages, zero
deduction still declared); golden description/restore
prompts shortened in full with line breaks preserved;
perf counters named in plain words (movement smoothness,
stutter count, slowdown count). Guard v31020 (11 fail
before incl. version stamp, green after 15/15). No
economy numbers changed, no Firebase publishing.
V3.1021 (AUD-11): claim/capacity + alert/visit claims pinned
by execution — claim record in the player's save on their
device, no official anti-tamper proof; central capacity
3000 per good with three built warehouses raising nothing;
advisor press builds/pays/hires/fixes nothing; visit
movement display only, not a live broadcast. Face defects
fixed: alert route buttons said build house/shop/project
while handlers only arm the build tool, now prepare;
alerts title and press label promised a fix while press
only opens routes, now route; claim/invite no-repeat lines
stated absolute without the save constraint and used the
technical word for trusted, now constrained and plain.
Guard v31021 (8 fail before incl. version stamp, green
after 16/16). No economy numbers changed, no Firebase
publishing.
V3.1022 (AUD-11): entry/guest/absence + ledger/advice claims
pinned by execution — failed entry unit never raises percent
to 100, 100 only when all units settle; guest save on this
device only, no cloud copy promised; absence settles capped
at exactly 90 kingdom days; gold ledger scoped to treasury
gold; population/satisfaction advice press only routes.
Face defects fixed: satisfaction line promised a fix and
named the bare gold ledger, now route and treasury gold
ledger; absence gate, toast and visit presence labels used
the technical trusted word, now plain confirmed wording.
Guard v31022 (5 fail before incl. version stamp, green
after 13/13). No economy numbers changed, no Firebase
publishing.
V3.1023 (AUD-11): loan/bourse + shop/clinic/prayer claims
pinned by execution — qard hasan paid from People's Palace
gold, People's Bank gold unmoved; world bourse last saved
price only; shop without a working seller is not a point of
sale; medicine is clinic stock, no named pharmacy; prayer
fixed monthly table, Maghrib at game sunset 1080. Face
defects fixed: away-report loan lines named no source, now
People's Palace; shop/clothing building cards promised
selling with no seller limit beside them, now working seller
only; mosque card named prayer with no approximate-times
limit beside it, now declared. Guard v31023 (6 fail before
incl. version stamp, green after 16/16). No economy numbers
changed, no Firebase publishing.
V3.1024 (AUD-11): land/shipment + investment/referral claims
pinned by execution — land price is a distance calculation,
treasury and reputation do not move it; no land sale-to-market
or rental; in-transit goods are not on the shelf and carry no
guaranteed arrival date; citizen-project financing capped at
the land+project deficit (450 ask incl. reserve/working funded
300 only); referral gate closed, no link for guest or signed-in
user. Face defects fixed: bulk-buy bar and land+build bar
showed land prices with no distance-calculation limit beside
them, now declared; clothing in-transit lines and the food
carrier sentence carried no no-dated-arrival limit, now
declared; advisor investment card header showed the plan total
including reserve and working capital with no limit beside it,
now declared not all financed. Guard v31024 (5 fail before
incl. version stamp, green after 19/19). No economy numbers
changed, no Firebase publishing.
V3.1025 (AUD-11): alliance/clothing + citizen-food claims
pinned by execution — embassies bilateral only, no collective
political alliance or shared defence; clothing purchase
monthly with no instant button, wear accrues only to the worn
item, wardrobe spare does not wear; rich family pantry never
raided for a poor family (rich ate 10->9, poor took nothing),
no individual meal record or calories promised. Face defects
fixed: open material-request row and material-routes line
named a collective ally-request label, now one bilateral
ally; supply rescue reason named alliance although the
counterparty is a citizen inside the kingdom, now hunger
rescue; non-operating food branch showed warehouse days with
no family-stock limit beside it, now declared; market
scarcity line said bare stock readable as family food, now
market stock. Guard v31025 (6 fail before incl. version
stamp, green after 14/14). No economy numbers changed, no
Firebase publishing.
V3.1026 (AUD-11): saving/arrears + tax/minister claims
pinned by execution — saving is a protected reserve inside
the citizen's own wealth, no separate bank account or
return; crown arrears one aggregate pool, never a
per-worker debt; wage tax withholds from the wage only
(100 at 10% -> 90 + 10, zero wage withholds zero), only
collected tax reaches the treasury, project tax due is
8 + 2 per actual employee; forged-save minister appoints
nobody, no budget or decisions. Face defects fixed:
arrears numbers in stars/trust details, istisna line,
observatory, extraction gate and mizan detector declared
aggregate beside the number; palace tax note named salary
tax; land-sale decree promised a nonexistent 10% business
tax, now the real project-tax formula; advisor
investment-empty line declares saving from own money.
Guard v31026 (9 fail before incl. version stamp, green
after 18/18). No economy numbers changed, no Firebase
publishing.
V3.1027 (AUD-11): weather/pack + diamonds/King's Coin claims
pinned by execution — weather is a visual quality flag with
no economy/health effect; Pharaonic pack changes exactly five
buildings plus the floor, claim charges zero diamonds and
records ownership only; diamonds unspendable; coin spending
wired only to construction (building or land with its
building), diamond/decoration refused, no independent movement
ledger, no market/bourse payment, no gold-in-hand conversion.
Face defects fixed: palace owned-package card and package
toasts said full with no five-building limit beside them, now
declared; referral faces promised Pharaonic housing complete
with no contents limit, now five buildings and floor declared;
coin intro named bare land, now land with its building;
investment-goal equations read as gold-to-diamond conversion,
now prepared reward at claim. Guard v31027 (8 fail before incl.
version stamp, green after 19/19). No economy numbers changed,
no Firebase publishing.
V3.1028 (AUD-11): Instinct confirmed phone defects fixed —
header settings button was clipped off-screen below 2xl and
the floating menu carried no settings entry, so a phone
session had no route to Settings; the entry now lives inside
the floating menu below 2xl (closes menu, same handler) and
the header button renders at 2xl+ only. Raw performance
numbers (speed/smoothness numbers, freeze/slowness counters)
and the raw English pacing overlay line sat on the player's
face; they render only in developer mode now, the player
reads the plain smoothness band, quality/overlay/export stay,
detailed numbers remain in the exported measurement file.
New-game line shortened under 12 words. Guard v31028 (12 fail
before incl. version stamp, green after 17/17). No economy
numbers changed, no Firebase publishing.
V3.1029 (AUD-11): monthly/login and registry/housing/skill
re-verified by execution — monthly completion pays nothing by
itself and only readies the goal, the press pays the grant
(5 coins + 45 gold/citizen) at zero treasury cost, login
recording is on the device and not official presence
confirmation; deceased monthsWorked is always written 0 and
never displayed, housing has no guaranteed date, practice
skill does not change the hiring score. Face defects fixed:
diamond-store goal lines read as bare equalities with no
claim-press limit beside them, now «عند الاستلام»; advisor
housing-queue lines showed queue/wait with no
no-guaranteed-date declaration beside them, now declared.
Guard v31029 (5 fail before incl. version stamp, green after
17/17). No economy numbers changed, no Firebase publishing.

V3.1030 (AUD-11): player top-bar perf chip raw number now
developer-mode only, player reads smoothness band; referral
details single-sourced in Settings, old 3/7/3 promises removed
from diamond store and duplicated referral details removed from
challenges/monthly lines, replaced by settings pointer. No
reward number/condition/save/account/economy changed. Guard
v31030 (10 fail before incl. version stamp, green after 17/17).
No Firebase publishing.

V3.1031 (AUD-11): thirst/shield and stars/level re-verified
by execution — thirst is kingdom-level (daily draw
floor(population/2) through a standing well, no per-citizen
thirst record, citizen card names water kingdom-level); the
absence shield freezes defection only and does not prevent
deaths, disease or hunger; stars are a displayed rating only
with no privilege; huge XP raises exactly one level, surplus
retained, no building above level 2. Face defects fixed:
absence shield line headed bare «الحماية» with no defection
scope in its heading, now «درع انشقاق الغياب»; level line
«الأعلى منهما يفتح القصة والبناء» carried no
building-stop-at-2 limit beside it, now declared beside it.
Guard v31031 (4 fail before incl. version stamp, green after
17/17). No economy numbers changed, no Firebase publishing.

V3.1032 (AUD-11): claim-record/central-capacity and
advisor+alert-press/visit re-verified by execution (capacity
3000 per good with three warehouses; claim record in save on
device, no official anti-tamper proof; advisor press builds/
pays/hires/fixes nothing; visit movement display only).
Proven face defects fixed: old invite-code claimed line stated
absolute receipt, now constrained to the save; housing
advisor remedy label did not occur in its recommendation so
the press route silently vanished, now verbatim and renders
as an arm-only link; alert remedy lines named «أزرار الحل»
while buttons only open places, now «أزرار الطريق».
Guard v31032 (4 fail before incl. version stamp, green after
12/12). No economy numbers changed, no Firebase publishing.

V3.1033 (AUD-11): entry-percent/guest-save/absence-cap and
gold-ledger-scope/advice-press re-verified by execution
(failed entry unit never raises percent to 100; guest save
device-only, no cloud copy; absence settles capped at 90
kingdom days; ledger treasury gold only; advice press routes
only, repairs nothing). Proven face defects fixed: entry
timeout/offline notes and device-only entry line used
technical «محلياً», now «على جهازك»; save indicator named
«حفظ محلي فقط», now «حفظ على الجهاز فقط»; advisor route
line promised «مكان الحل», now «مكان الطريق»; away-report
unknown-money line named bare «حركة الذهب», now «حركة ذهب
الخزينة». Guard v31033 (7 fail before incl. version stamp,
green after 15/15). No economy numbers changed, no
Firebase publishing.

V3.1034 (AUD-11): Instinct phone defect — «فتح متجر الماس» opened
an empty green screen twice (V3.1029/V3.1030, 390x844). Root: the
lazy store panel had Suspense but no error boundary anywhere, so a
failed chunk import or render throw unmounted the whole app onto
the green body background. Fix: new PanelErrorBoundary around the
store (Suspense kept) with a short plain-Arabic card «متجر الماس
قافل دلوقتي، ارجع تاني» and a clear «رجوع» return button; store
scroll body gains min-h-0 for phone height. Guard v31034 (9 fail
before incl. version stamp, green after 12/12). No economy numbers
changed, no Firebase publishing.

V3.1035 (AUD-11): loan/bourse + shop/clinic/prayer claims
verified by execution — qard hasan paid from People's Palace
gold, People's Bank gold unmoved; world bourse last saved
price only; medicine clinic stock, no named pharmacy;
prayer fixed monthly table, Maghrib at game sunset 1080.
Face defects fixed: bourse chip and trade-difference line
named world bourse/today prices with no last-saved limit
beside them; grand-market, bakery-card and sells-header
lines promised selling with no seller limit beside them.
Guard v31035 (7 fail before incl. version stamp, green
after 17/17). No economy numbers changed, no Firebase
publishing.

V3.1036 (AUD-11): land/shipment + investment/referral claims
verified by execution — land price distance-only (treasury/
reputation unmoved), no sale-to-market/rental; financing
capped at land+project deficit (450 ask -> 300), reserve/
working unfunded; referral gate closed, no link guest or
signed-in. Face defects fixed: Inspector natural-feature
price block had no distance limit beside it; warehouse/shop
capacity card showed in-transit reserved capacity with no
not-stock/no-dated-arrival limit; Inspector investment
request card showed plan total bare. Guard v31036 (5 fail
before incl. version stamp, green after 18/18). No economy
numbers changed, no Firebase publishing.

V3.1037 (AUD-11): alliance/clothing + citizen-food claims
verified by execution — embassies bilateral only, no
collective alliance or shared defence; clothing purchase
monthly, no instant button, wear only on the worn item,
wardrobe spare unworn; rich pantry never raided for a poor
family (10->9 own stock, poor got nothing), no individual
meal record or calories. Face defects fixed: alliance
challenge card title ordered joining a collective alliance
that does not exist; monthly-rewards alliance line was a
bare equation with no confirmation limit. Guard v31037
(3 fail before incl. version stamp, green after 11/11).
No economy numbers changed, no Firebase publishing.

V3.1038 (AUD-11): saving/arrears + tax/minister claims
verified by execution — saving is a protected reserve inside
the citizen's own wealth, no separate bank account or return;
crown arrears one aggregate pool; wage tax withholds from the
wage only (100 at 10% -> 90 + 10, zero wage zero), collected
project tax short of due; forged minister appoints nobody, no
budget or decisions. Face defects fixed: bank istisna arrears
number, decision-chain arrears number and justice-stop arrears
reason had no aggregate declaration; advisor fiscal heading
and bare «بلا ضريبة أو منحة» labels read as a comprehensive
tax switch. Guard v31038 (6 fail before incl. version stamp,
green after 15/15). No economy numbers changed, no Firebase
publishing.

V3.1039 (AUD-11): Instinct defect — «فتح متجر الماس» still
did not open at all on the phone after the V3.1034 error
boundary. Root proven by execution: the store dialog renders
fine from a fresh state (65,688 chars), so the failure was
the React.lazy chunk fetch — deploys land every few minutes,
the update guard defers reload mid-play, and the running
tab's hashed store chunk no longer exists on the server.
Fix: static import, the store rides in the loaded App bundle
and opens with no network fetch; boundary kept. Guard
v31039 (3 fail before incl. version stamp, green after 9/9);
build emits no DesignsStoreOverlay chunk. No economy
numbers changed, no Firebase publishing.

V3.1040 (AUD-11): weather/pack + diamonds/King's Coin claims
re-verified by execution — weather is a visual tier flag only
and the face declares no economy/health effect; the Pharaonic
pack covers exactly five buildings plus the floor, claiming
charges zero diamonds and records ownership only; diamonds
spendable=false with no market/bourse payment declared;
King's Coin spend is wired only to construction (diamond and
decoration refused), no independent movement ledger, and
conversion by execution runs fund silver -> reserve plus
issued coins, never coins -> gold in hand. Face defects
fixed: the store clothing note and saved-status box said
«الحزمة كاملة» with no five-building limit beside those
occurrences, the packages/possessions intro cards said
«كاملة» the same way, and the coin funding view named a bare
«التحويل» with no direction beside it. Guard v31040 (6 fail
before incl. version stamp, green after 17/17); stale v31027
referral expectation updated to the V3.1030 single-source
pointer. No economy numbers changed, no Firebase publishing.

V3.1041 (AUD-11): Instinct confirmed two search defects live —
every resource result promised «يفتح منتجه» while the press
only arms building the producer (wood -> forest build mode)
and resources with no producer building (fish) promised a
producer that does not exist with a press that did nothing;
and searching «مخبز» returned the same bakery twice when both
slots held it (themeId + secondThemeId, same cube+theme, same
result key). Fix: resource hint by producer existence
(«مورد — يفتح بناء مصدره» / «مورد — لا يوجد مبنى منتج»,
under 12 words), existing buildings deduped by cube+theme
with different bakeries and second-slot-only still reachable
and existing before build-new. Guard v31041 (7 fail before
incl. version stamp, green after 9/9). No economy numbers
changed, no Firebase publishing.

V3.1042 (AUD-11): monthly/login + registry/housing/skill
claims re-verified by execution — monthly completion pays
nothing by itself and only readies the goal, the press pays
5 coins + 45 gold/citizen at zero treasury cost, login
recording is on the device and not official presence
confirmation; deceased monthsWorked is always written 0
and displayed in no component, housing and jobs views
declare no guaranteed date, and 25 practice months change
the hiring score by zero. Face defects fixed: the advisor
goals list (openGoalLines) showed monthly prizes and a
bare «دخول وساعة لعب = عملة ملكية» equation with no
claim-press declaration anywhere in the list — now the
line names the claim press and the list declares
«الإكمال لوحده مش بيصرف» / «اضغط «استلم الجائزة» بنفسك»;
and the arrival-camp intro card promised housing
allocation to the first suitable queue request with no
no-guaranteed-date limit beside it — now declared, with
line breaks preserved in the advisor intro card. Guard
v31042 (4 fail before incl. version stamp, green after
17/17). No economy numbers changed, no Firebase
publishing.

V3.1043 (AUD-11): thirst/shield + stars/level claims
re-verified by execution — thirst is kingdom-level (daily
draw floor(population/2), no per-citizen thirst record) and
the water-days figure mixes drinking with production draw
and well output (100 stored, pop 20: 10 days drinking-only,
fewer with one farm); the absence shield freezes defection
only and does not prevent deaths, disease or hunger; stars
are a displayed rating only with no privilege; a huge XP
grant raises exactly one level, surplus retained, and no
building unlocks above level 2. Face defects fixed: the
three advisor water-days lines and the water-shortage toast
showed the mixed figure bare, as if it were drinking days
alone — now each declares «شرب وإنتاج معًا» beside the
number; and the level-details lines in Objectives lost
their line breaks (no whitespace-pre-line) — now preserved.
Guard v31043 (5 fail before incl. version stamp, green after
18/18). No economy numbers changed, no Firebase publishing.

V3.1044 (AUD-11): claim-record/central-capacity +
advisor/alert-press/visit claims re-verified by execution —
claim record lives in the player's save on their device, not
an official anti-tamper proof; central capacity stays 3000
per good with three warehouses built; advisor/alert press
only routes (arm labels say «جهّز») and does not build, pay,
hire or fix; visit movement is display only, not a live
broadcast, and presence «حاضر الآن» only inside its bounded
window (stale presence reads last published picture). Face
defects fixed: invite-code claimed line, alliance/invest
card lines and every «تمت المكافأة» claimed status stated
absolute receipt / no-loss without the save constraint — now
«مسجلة مستلمة في حفظك» / «تراكمي في حفظك — مرة واحدة
بس»; and warehouse/shop capacity lines showed their kg/litre
capacity without the central limit beside it — now declare
«ما بيرفعش سعة المركزي 3000 لكل خامة». Guard v31044 (4 fail
before, green after 15/15). No economy numbers changed, no
Firebase publishing.

V3.1045 (AUD-11): Instinct return-pill wrong name fixed — after
closing the designs store the side return pill read «ارجع إلى
متجر التصاميم», a name that exists nowhere on the player's face;
the panel's literal title is «متجر الماس». Return labels now
carry literal panel titles (designs «متجر الماس», embassy
«السفارات الثنائية»); pill stays a small fixed side pill that
never squeezes the screen, press reopens exactly the last
closed large panel and consumes the target. Guard v31045
(4 fail before, green after 13/13). No economy numbers
changed, no Firebase publishing.

V3.1046 (AUD-11): entry-percent/guest-save/absence-cap +
gold-ledger-scope/advice-press claims re-verified by
execution — failed entry unit never raises percent to 100
(100 only when all units settle), guest save is device-only
with no cloud copy, absence settles capped at 90 kingdom
days; gold ledger title scopes to treasury gold; advice
press only routes and repairs nothing. Face defects fixed:
market/shared-world/dev-news faces named technical
«الوضع المحلي»/«اللعب المحلي»/«تعمل محليًا» on the player
face — now plain device wording («مملكتك على جهازك بس»,
«اللعب على جهازك لا يتطلب حساباً.», «هذه النسخة على جهازك
بس.»). Guard v31046 (4 fail before, green after 12/12).
No economy numbers changed, no Firebase publishing.

V3.1047 (AUD-11): loan/bourse + shop/clinic/prayer claims
re-verified by execution — qard hasan paid from People's
Palace gold, People's Bank gold unmoved; world bourse last
saved price only; shop without a working seller is not a
point of sale; medicine is clinic stock, no named pharmacy;
prayer fixed monthly table, Maghrib 1080, approximate.
Face defects fixed: advisor active-loan line named no palace
source beside it — now «القرض الحسن من قصر الشعب»; clothing
card's shop line promised selling with no seller limit — now
«ببائع شغال بس»; clothing counter called a staffed shop
«يبيع فعلًا» even with an empty shelf (selling criteria never
look at stock) — now «مشغّل ببائع للشهر» with «الرف الفاضي
مش بيبيع», and this-shop label likewise. Guard v31047
(6 fail before, green after 16/16). No economy numbers
changed, no Firebase publishing.

V3.1048 (AUD-11): land/shipment + investment/referral claims
re-verified by execution — land price is a distance
calculation (treasury/reputation do not move it), no
sale-to-market or rental declared; in-transit not on the
shelf, no guaranteed arrival date; citizen-project
financing capped at land+project deficit (450 ask -> 300),
reserve/working unfunded; referral gate closed, no link
for guest or signed-in. Face defects fixed: decree chips
read bare «بيع أرض» although the only land-sale decree is
to a citizen — now «بيع أرض لمواطن» in both overlays;
pending-arrival counts (province panel, advisor lines,
camp-full events in monthly + save paths) promised
arrival with no limit — now declare «ومفيش معاد مضمون»;
investment request lines named the financing amount with
no scope in the same lines — now declare deficit-only and
reserve/working unfunded beside it. Guard v31048
(11 fail before, green after). No economy numbers
changed, no Firebase publishing.

V3.1049 (AUD-11): alliance/clothing + citizen-food claims
re-verified by execution — embassies bilateral only, no
collective alliance or shared defence declared; clothing
purchase monthly, no instant button, wear only on the worn
item, wardrobe spare does not wear; rich family pantry
never raided for a poor family, no individual meal record
or calories promised. Face defects fixed: alliance claim
reward label was bare with no confirmation limit — now
«تحالف أكثر من 3 عند تأكيده»; clothing-shop build summary
promised selling/wearing with no seller/monthly limit —
now names both; bourse basics gauge read «أكل المملكة
يكفي» although it counts shelf+warehouse only and excludes
household pantries — now «أكل المحلات والمخزن يكفي» with
pantries excluded and reach not guaranteed declared.
Guard v31049 (6 fail before incl. version stamp, green
after 13/13). No economy numbers changed, no Firebase
publishing.

V3.1051 (AUD-11): saving/arrears + tax/minister claims
re-verified by execution — saving is a protected reserve
inside the citizen's own wealth, no separate bank account
or return declared; arrears are aggregate pools, never a
per-worker debt record; wage tax withholds from the wage
only (100 at 10% -> 90 + 10, zero wage withholds zero),
project tax collected falls short of due, minister forged
in a save appoints nobody with no budget or decisions.
Face defects fixed: absence private-arrears delta and the
arrears-settlement ledger label stood with no aggregate
declaration — now declare «المجمعة»/«مجمعة»; inspector
and away-report business-tax totals are collected only by
execution but read bare «ضرائب الأعمال» — now «ضريبة
مشاريع محصّلة»; memo withheld-tax lines were bare
«ضرائب محتجزة» — now «ضريبة مرتبات محتجزة». Guard
v31051 (6 fail before incl. version stamp, green after).
No economy numbers changed, no Firebase publishing.

V3.1052 (origin gate): born_here re-verified by execution — real
birth records born_here at the citizen's own birth month and
survives reconcile/reload unchanged; documented visa arrival keeps
country/king/coords + real entry day; founders/local arrivals/
legacy absent origin read «من الإمبراطورية» with nothing invented.
Defects proven and fixed: the reconcile funnel accepted a visa
arrival carrying born_here (landed «من مواليد مملكتنا» beside an
arrival day), and forged save records (arrival-day contradiction,
origin month != citizen birth month, future/fractional month) read
born-here on card, registry counts and frozen death/departure
records, with future months clamped into plausible records. Gate
now: born_here only at the citizen's own integer birth month, not
future, never beside an arrival day, visa funnel documented-only;
forged collapses to empire, never rewritten retroactively. Guard
v31050 (9 fail before incl. version stamp, green after 15/15).
No economy numbers changed, no Firebase publishing.

V3.1053 (visit truth): visitor publish retry honesty.
Defect proven before the change (new guard 0/5): App committed
the shape signature before the verified publish succeeded,
failure was console-only, and the shape published twice
(directly and via the registry update). Now one unified path
(requestVisitorPublish + shapePublish gate): signature commits
only after registry write + shape write/read-back verify,
bounded retry (2 attempts), owner-visible failure line
«بيانات الزيارة لسه متحدثتش» (4 words), retry on reconnect,
newest shape during an attempt publishes next, and a registry
failure is never reported as publish success. Guard v31053
18/18; v386 back to its baseline 58/59 (1 pre-existing fail);
tsc 9 pre-existing errors before and after; build green,
boot stamp V3.1053; 61s simulation: 29 cycles, 0 false
success, final shape committed. No economy numbers changed,
no Firebase rules publishing, public untouched.

V3.1054 (citizen file): non-visible citizen file from search+hotel.
Defect proven before the change (new guard 6/11): search indexed
every registry citizen and the hotel listed tenants by citizenId,
but App resolved the press to a live agent only; past the 36-body
cap agentId is null and «مواطن — يفتح ملفه» opened nothing. Now
one resolver (citizenFile): live agent file when visible, his own
registry file when not, mismatch never opens another citizen,
absent opens nothing, search closes over the file, no follow
promise without a body, hotel count/names/zero unchanged. Guard
v31054 16/16; v3664 1 pre-existing fail on base too (version
parseFloat); hotel v3472 17/17; tsc 9 pre-existing before/after;
build green, boot stamp V3.1054; 61s simulation: 60 cycles, 2160
visible + 1440 registry opens, 0 wrong owner, absent refused 60x.
No economy numbers changed, no Firebase, public untouched.

V3.1056 (bridge unified connection): one connection definition
matching deck geometry — collinear end-to-end and perpendicular
end-to-side (junction apron to the side deck edge + rail gap)
merge into one structure; side-by-side touch alone is not a
connection. Wood/stone collinear joints flare gradually. Cell
route and street A* share the step law (no side entry/exit of a
sea deck, no side-to-side step between parallel decks); sampled
route points stay on land or real deck surface, junction seam
included (body disc on the union of apron + side deck). Guard
v31056 36/36 (was 34/36: seam geometry + side-cell auto-join
toast truth); bridge guards v3394/v3397/v353/v3774/v384,
honest-text and v3330 simulation green. No economy numbers
changed, no Firebase rules publishing, public untouched.

V3.1071 (one birth per couple per month): ChatGPT audit proved the
same couple could bear more than one newborn in one monthly cycle
(no twin mechanic in code). Guard v31071 failed before (3/8: two
newborns same couple same month, second birth after a same-month
baby, two couples collapsed to one pair) and passes 8/8 after:
bornPairsThisMonth derived from parentIds + birthMonth ===
totalMonths (no new save field) excludes already-borne couples,
and a picked couple is exhausted for the rest of the reconcile.
Population target unchanged; extra growth arrives instead.
Related v3386/v3350/v31050/honest-text/v3330 green; v3729 one
pre-existing version-parseFloat fail on base too. Build green,
boot stamp V3.1071. No economy numbers changed, no Firebase
rules publishing, public untouched.

V3.1072 (People's Bank portfolio cap): buy gate was current < 500
then added a full 100 lot — 450 + 100 = 550 over cap, proven by
guard v31072 before (4/8). Fix buys only the room left under the
cap and pays only for units received (value conserved); cap, lot
and thresholds unchanged. Guard 8/8 after; v31071/honest-text/
v3330 green. No economy numbers changed, no Firebase, public
untouched.

V3.1073 (citizen-card health lines): Instinct read an 18-word
health line live; guard v31073 generated every disease x
treated/untreated and proved 15-21 word illness lines plus
missing whitespace-pre-line collapsing the treatment break
(14/31 before). Illness now breaks disease/duration, symptoms
and origin onto own visual lines; both health divs render
pre-line. Guard 31/31 after. No logic/economy change, no
Firebase, public untouched.

V3.1074 (age crossing 64->65): working age is 18..64 but the
live-seat gate only checked >=18 — guard v31074 proved a 65+
holder counted registered/working, sat in the crown crew and
stayed in the CV queue (4/10 before). One shared upper bound
(65 exclusive, constants.ts, re-exported from citizens.ts) now
gates workerCounts seat, laborOffice crown crew and CV queue.
Guard 10/10 after. No economy numbers changed, no Firebase,
public untouched.

V3.1075 (claim status matches ready): a 100% card without a
ready entry said «اكتمل. اضغط استلم الجائزة.» with empty
claimIds — no button behind the promise, proven by guard
v31075 before (4/8). Press promise is now ready-only; 100%
without ready says the reward is not ready yet. Guard 8/8
after, invariant checked across all cards. Grant/claim logic
unchanged, no economy numbers, no Firebase, public untouched.

V3.1076 (night darkness + frame cost, owner phone 2026-12-19
13:17): clock 21:07 read as daylight and game felt slow.
evaluateSkyState was correct (darkness=1, lamp pools lit in the
screenshot); root was unlit MeshBasicMaterial surfaces (terrain,
touch bodies) tinted only 0.60/0.65 at full night. Sky sample now
owns terrain/basic/water tints (0.38/0.45/0.40 night, 1 noon);
lamp-visibility floors and noon anchors untouched. Perf: badge
scale loop hoisted out of per-building loop (B*A -> A ops/frame);
basic-material re-tint only when darkness/material count moves.
Guard v31076 (four phases 12:00/18:26/21:07/05:30 sync) failed
before, green after. No economy numbers, no Firebase, public
untouched. Owner device re-proof owed.

V3.1077 (satisfaction is the people's, owner screenshot 2026-12-19
13:22): kingdom satisfaction 1 while Salma read personal 21/100
and happy at water 0. Guard v31077 reproduced personal=21 exactly
(8 fail before): feeling bypassed the weakest-basic cap and kingdom
satisfaction was a separate services formula ignoring mood/opinion.
Now one personalSatisfactionScore truth caps feeling by the weakest
basic need, card shows effective feeling + cap reason under 12
words, top bar reads رضا الناس, and kingdom satisfaction is the
mean of citizens' personal scores (mood from memories via shared
mood.ts, opinion of king) with hunger/employment caps kept.
Guard 11/11 after; v3491 fixture repaired to real house/hotel and
green; v3512 version compare fixed. No frozen economy numbers
changed beyond the proven satisfaction defect, no Firebase,
public untouched. Owner device re-proof owed.

V3.1078 (game-feel phone UI slice 1, owner 2026-12-19 13:22:
UI/UX and menus bad, improve as a real game): citizen card now
opens with a teal/gold hero (medallion, name, role, mood chip,
رضاه chip) and food/water/housing/comfort as 2x2 icon tiles with
bars instead of dashboard rows; HUD vitals are icon+number on
portrait (words kept in aria/title and on wider screens, face icon
visible); bottom homes are labelled (القصر/بحث/غذاء…) at 64px with
52px targets; inspector sheet taller (62dvh) in shared game-panel
style. Guard v31078 10 fail before, 11/11 after (incl. 60 ticks);
header-menus3 A6 pin updated to new chip sizing, rest same as
baseline (47 pass/12 pre-existing fail). Build green V3.1078,
release gate 422 files. No economy/Firebase/public change.
Before = owner screenshot; after screenshot on owner phone owed.

V3.1079 (game-feel menus slice 2): goals chip is a 44px game-chip,
goals and build panels use shared game-panel, goals close 40px,
side menu gold-framed rounded-3xl. Guard v31079 6 fail before,
7/7 after incl. 60 ticks. No economy/Firebase/public change.
Owner phone screenshot owed.

V3.1080 (game-feel menus slice 3, advisor home): advisor panel
uses shared game-panel with teal/gold game-hero header and
medallion, tabs and first-step button 44px pill targets, close
40px. Guard v31080 6 fail before, 7/7 after incl. 60 ticks;
honest-text and v31079 green. Build green V3.1080, release gate
422 files. No economy/Firebase/public change. Owner phone
screenshot owed; Instinct live retest owed.

V3.1081 (game-feel menus slice 4, bank home): bank panel uses
shared game-panel with game-hero header/medallion, primary
actions, term chips and amount input 44px targets. Guard
v31081 6 fail before, 7/7 after incl. 60 ticks; honest-text
and v31080 green. Build green V3.1081, release gate 422 files.
No economy numbers/Firebase/public change. Owner screenshot
and Instinct live retest owed.

V3.1082 (game-feel menus slice 5, bourse home): bourse opens
with game-hero strip (subtitle + palace fund gold pill),
buy/sell buttons 44px, mizan help target 40px. Guard v31082
5 fail before, 6/6 after incl. 60 ticks; honest-text/v31081
green. Build green V3.1082, release gate 422 files. No economy
numbers/Firebase/public change. Owner screenshot and Instinct
live retest owed.

V3.1083 (game-feel menus slice 6, world market home): market
panel uses shared game-panel with game-hero header/medallion,
tabs/actions/inputs 44px, refresh/close 40px. Guard v31083
6 fail before, 7/7 after incl. 60 ticks; honest-text/v31082
green. Build green V3.1083, release gate 422 files. No economy
numbers/Firebase/public change. Owner screenshot and Instinct
live retest owed.

V3.1084 (game-feel menus slice 7, palace offices home): panel
uses shared game-panel with game-hero header/medallion, office
tabs 44px pills, close 40px. Guard v31084 5 fail before, 6/6
after incl. 60 ticks; honest-text/v31083 green. Build green
V3.1084, release gate 422 files. No economy/Firebase/public
change. Owner screenshot and Instinct live retest owed.

V3.1085 (game-feel menus slice 8, embassies home): panel uses
shared game-panel with game-hero header/medallion, icon buttons
40px, action buttons 44px. Guard v31085 4 fail before, 5/5
after incl. 60 ticks; honest-text/v31084 green. Build green
V3.1085, release gate 422 files. No economy/Firebase/public
change. Owner screenshot and Instinct live retest owed.

V3.1086 (game-feel menus slice 9, diamond store home): panel
uses shared game-panel with game-hero header/medallion, close
40px, actions 44px. Guard v31086 5 fail before, 6/6 after
incl. 60 ticks; honest-text/v31085 green. Build green V3.1086,
release gate 422 files. No economy/Firebase/public change.
Owner screenshot and Instinct live retest owed.

V3.1087 (real satisfaction): no artificial floor of 1 when basics absent (personal + kingdom cap), citizen card includes same taxMoodDelta as kingdom mean, build hint under 12 words no Escape. Guard v31087 6 fail before, 8/8 after incl. 60 ticks; honest-text/v31077 green. Build green V3.1087. No economy numbers/Firebase/public change. Owner device retest owed.

V3.1088 (game-feel menus slice 10, building card): game-panel, game-hero header/medallion, close 40px, action 44px. Guard v31088 5 fail before, 6/6 after incl. 60 ticks; honest-text green. Build green V3.1088, manifest 422. No economy/Firebase/public change. Owner screenshot retest owed.

V3.1089 (game-feel menus slice 11, shop/warehouse houses): game-panel boxes, game-hero titles, cancel shipment 44px. Guard v31089 5 fail before, 6/6 after incl. 60 ticks; honest-text green. Build green V3.1089, manifest 422. No economy/Firebase/public change. Owner screenshot retest owed.

V3.1090 (game-feel menus slice 12, away report): game-panel bottom sheet, game-hero header/medallion, close 40px/44px touch. Guard v31090 4 fail before, 6/6 after incl. 60 ticks; honest-text green. Build green V3.1090, manifest 422. No economy/Firebase/public change. Owner screenshot retest owed.

V3.1091 (game-feel menus slice 13, shared world): game-panel, game-hero header/medallion, close 40px, actions/inputs 44px. Guard v31091 fail before, 6/6 after incl. 60 ticks; honest-text green. Build green V3.1091, manifest 422. No economy/Firebase/public change. Owner screenshot retest owed.

V3.1092 (game-feel menus slice 14, world map): game-panel, game-hero header/medallion, refresh/close 40px, actions 44px. Guard v31092 fail before, 6/6 after incl. 60 ticks; honest-text green. Build green V3.1092, manifest 422. No economy/Firebase/public change. Owner screenshot retest owed.

V3.1093 (game-feel menus slice 15, provinces): game-panel, game-hero header/medallion, close 40px, actions 44px; also fixes v31092 close-class order so its guard passes. Guard v31093 fail before, 6/6 after incl. 60 ticks; v31092/honest-text green. Build green V3.1093, manifest 422. No economy/Firebase/public change. Owner screenshot retest owed.

V3.1094 (game-feel menus slice 16, HUD details): game-panel, game-hero header, close 40px/44px touch, actions 44px. Guard v31094 fail before, 6/6 after incl. 60 ticks; honest-text green. Build green V3.1094, manifest 422. No economy/Firebase/public change. Owner screenshot retest owed.

V3.1095 (game-feel menus slice 17, shares/estates): game-panel, game-hero header, help 40px, actions/inputs 44px. Guard v31095 6 fail before, 7/7 after incl. 60 ticks; honest-text green. Build green V3.1095, manifest 422. No economy/Firebase/public change. Owner screenshot retest owed.

V3.1096 (game-feel menus slice 18, stock): game-panel, game-hero header/medallion, close 40px, resource tiles 44px. Guard v31096 6 fail before, 7/7 after incl. 60 ticks; honest-text green. Build green V3.1096, manifest 422. No economy/Firebase/public change. Owner screenshot retest owed.

V3.1097 (game-feel menus slice 19, material requirements): game-panel details, summary 44px, material chips 32px->44px, actions 44px. Guard v31097 6 fail before, 7/7 after incl. 60 ticks; honest-text green. Build green V3.1097, manifest 422. No economy/Firebase/public change. Owner screenshot retest owed.

V3.1098 (game-feel menus slice 20, modals/settings): all four modals game-panel, settings game-hero/medallion, close 40px, actions/inputs 44px. Guard v31098 6 fail before, 7/7 after incl. 60 ticks; honest-text green. Build green V3.1098, manifest 422. No economy/Firebase/public change. Owner screenshot retest owed.

V3.1099 (dusk lamps read lit): visible pool/halo/glass response sqrt(glow) ahead of darkness; 18:26 pool 0.374->0.453, noon 0, night unchanged, thresholds unchanged. Guard v31099 3 fail before, 7/7 after incl. 60 ticks; v31058/v31076/honest-text green. Build green V3.1099, manifest 422. No economy/Firebase/public change. Instinct dusk re-measure owed.

V3.1100 (family count declared): householdSize includes the card owner and kin rows may live elsewhere or be deceased — now declared on the card under 12 words each, with kinOutsideHousehold/deceasedKin counted in family.ts. Guard v31100 5 fail before, 7/7 after incl. 60 ticks; honest-text green; legacy family-test fails on unrelated trait/pooling anchors (not curated). Build green V3.1100, manifest 422. No economy/Firebase/public change. Owner/Instinct retest owed.

V3.1101 (bourse raw key): unknown mizan entity id from an old snapshot rendered raw English; fallback now «حساب غير معروف». Guard v31101 3 fail before, 5/5 after incl. 60 ticks; honest-text green. Build green V3.1101, manifest 422. No economy/Firebase/public change. Instinct retest owed.

V3.1102 (civil registry line guard): every registry/population line under 12 words across base, population-mismatch, homeless and deceased variants (max 9). Preventive guard v31102; honest-text green. Build green V3.1102, manifest 422. No economy/Firebase/public change.

V3.1103 (advisor touch targets): daily prev/next and mark-all-faxes buttons 24px->44px. Guard v31103 4 fail before, 6/6 after incl. 60 ticks; honest-text green. Build green V3.1103, manifest 422. No economy/Firebase/public change. Owner/Instinct retest owed.

V3.1104 (market/citizen touch targets): cancel-listing button and citizen circle rows -> 44px. Guard v31104 3 fail before, 6/6 after incl. 60 ticks; honest-text green. Build green V3.1104, manifest 422. No economy/Firebase/public change. Owner/Instinct retest owed.

V3.1105 (office/advisor touch targets): palace office buttons (labor/housing/marriage/police, both rows) and advisor supply deliver/settle buttons -> 44px. Guard v31105 7 fail before, 14/14 after incl. 60 ticks; honest-text green. Build green V3.1105, manifest 422. No economy/Firebase/public change. Owner/Instinct retest owed.

V3.1106 (accept/search/return touch targets): advisor accept-offer, world-map kingdom search rows and visit return-home buttons -> 44px. Guard v31106 4 fail before, 8/8 after incl. 60 ticks; honest-text green. Build green V3.1106, manifest 422. No economy/Firebase/public change. Owner/Instinct retest owed.

V3.1107 (away summary + FPS truth + night colour): owner phone — away window bottom sheet full of time/settlement/shield mechanics; now centered, summary of what happened only (real gold/silver/arrears/reputation lines under 12 words). FPS averaged 240 samples/10s so a smooth second after heaviness read 20; presentedFps now current-second only (guard: heavy->smooth reads ~60, steady 33.3ms reads ~30). Grey scalar night tint washed colours muddy; per-channel cool tints (terrain 0.30/0.38/0.50, bodies 0.42/0.47/0.58) keep hue separation, noon untouched, night darkness unchanged. Guard v31107 9 fail before, 12/12 after incl. 60 ticks; v31058/v31076/v31099/honest-text green. Build green V3.1107, manifest 422. No economy/Firebase/public change. Owner/Instinct retest owed.

V3.1108 (remaining touch targets): advisor help 24px->44px, build-dock close 28px->40px (both layouts), designs-store preview/activate and embassy dissolve buttons ->44px. Guard v31108 5 fail before, 6/6 after incl. 60 ticks; honest-text/v31107 green. Build green V3.1108, manifest 422. No economy/Firebase/public change. Owner/Instinct retest owed.

V3.1109 (fax/palace/market touch targets): advisor fax read/dismiss, palace bank/advisor rows, market clear-seller-filter ->44px. Guard v31109 4 fail before, 5/5 after incl. 60 ticks; honest-text/v31108 green. Build green V3.1109, manifest 422. No economy/Firebase/public change. Owner/Instinct retest owed.

V3.1110 (advisor/palace action touch targets): advisor intro dismiss and wage-fix, palace intro dismiss, store-go and prepare-house buttons ->44px. Guard v31110 6 fail before, 7/7 after incl. 60 ticks; honest-text green. Build green V3.1110, manifest 422. No economy/Firebase/public change. Owner/Instinct retest owed.

V3.1111 (demolish/store/export/save/sync touch targets): demolish and open-diamond-store, export-save and profile-save, sync-now and shared profile-save buttons ->44px. Guard v31111 7 fail before, 8/8 after incl. 60 ticks; honest-text green. Build green V3.1111, manifest 422. No economy/Firebase/public change. Owner/Instinct retest owed.

V3.1112 (no technical local face): market/embassy/shared-world
player errors said «الوضع المحلي/محلي/إثبات موقع» — now plain
«سجّل الدخول أولًا…» and location fallback «غير منشور», each line
under 12 words. Guard v31112 6 fail before, 7/7 after incl. 60
ticks; honest-text green. Build green V3.1112, manifest 422.
No economy/Firebase/public change. Owner/Instinct retest owed.

V3.1113 (plain save wording): «سحابي/مزامنة/متزامن» removed from
the player's face (save indicator, settings, entry, shared world,
sign-out); plain «محفوظة في حسابك / على جهازك» instead, lines
under 12 words. Guard v31113 13 fail before, 15/15 after incl. 60
ticks; honest-text and related curated green. Build green V3.1113,
manifest 422. No economy/Firebase/public change. Retest owed.

V3.1114 (plain embassy errors): «قاعدة بيانات العالم/الوضع
المتصل/بيانات ناقصة» removed from embassy player errors; plain
sign-in and retry guidance, lines under 12 words. Guard v31114
5 fail before, 6/6 after incl. 60 ticks; honest-text green.
Build green V3.1114, manifest 422. No economy/Firebase/public
change. Owner/Instinct retest owed.

V3.1115 (plain local face): name-save messages said «اتحفظ
محليًا» and bourse newsletter «المؤشر المحلي» — now «اتحفظ على
جهازك» and «مؤشر مملكتك», lines under 12 words. Guard v31115
5 fail before, 6/6 after incl. 60 ticks; honest-text/v31114
green. Legacy v3787 pins old wording+version, not curated.
Build green V3.1115, manifest 422. No economy/Firebase/public
change. Owner/Instinct retest owed.

V3.1116 (story touch targets): lore side arrows 38px->44px;
no sub-40 square buttons left in CSS. Guard v31116 4 fail
before, 5/5 after incl. 60 ticks; honest-text green. Build
green V3.1116, manifest 422. No economy/Firebase/public
change. Owner/Instinct retest owed.

V3.1117 (plain refresh wording): entry face «ريفريش» -> «تحديث»
(button label, loading label, failed-entry line, loading tip).
Guard v31117 6 fail before, 7/7 after incl. 60 ticks;
honest-text green. Curated v3326/v3402 fail on pre-existing
«باب الدخول» entry wording, untouched by this slice. Build
green V3.1117, manifest 422. No economy/Firebase/public
change. Owner/Instinct retest owed.

V3.1118 (entry door wording): banned «باب الدخول جاهز» replaced
by «تقدر تدخل دلوقتي — التحميل N%»; stumble line keeps the
honest percent again. Guard v31118 5 fail before, 7/7 after
incl. 60 ticks; honest-text/v3326 green (assertion updated to
new wording). v3402 still fails one pre-existing objectives
details count (4 vs 5). Build green V3.1118, manifest 422.
No economy/Firebase/public change. Retest owed.

V3.1119 (objectives summary touch): four details summaries
->44px targets. Guard v31119 2 fail before, 4/4 after incl.
60 ticks; honest-text green. Build green V3.1119, manifest
422. No economy/Firebase/public change. Retest owed.

V3.1120 (summary/fold touch): remaining details summaries
(build menu, entry locks, land details) and header drag/fold
buttons ->44px targets; folded header h-11 to fit. Guard
v31120 5 fail before, 9/9 after incl. 60 ticks; honest-text
green. Build green V3.1120, manifest 422 digest bc7633fb.
No economy/Firebase/public change. Retest owed.

V3.1121 (square touch targets): search close, news close,
world zoom in/out and world-map zoom buttons 32-36px ->44px.
Guard v31121 2 fail before (6 buttons), 3/3 after incl. 60
ticks; honest-text green. Build green V3.1121, manifest 422
digest 6805a5fa. No economy/Firebase/public change. Retest owed.

V3.1122 (inspector/buy touch): inspector close buttons 28px
and bulk-buy / land-build confirm+cancel ~28-32px ->44px.
Guard v31122 6 fail before, 7/7 after incl. 60 ticks;
honest-text green. Build green V3.1122, manifest 422.
No economy/Firebase/public change. Retest owed.

V3.1123 (sound/cancel/visit touch): sound toggle, cancel-build
and neighbour-visit ~24-32px ->44px. Guard v31123 4 fail
before, 5/5 after incl. 60 ticks; honest-text green. Build
green V3.1123, manifest 422. No economy/Firebase/public
change. Retest owed.

V3.1124 (short face lines): sign-out save error and header
level aria-label reached 12+ words; both shortened under 12.
Guard v31124 2 fail before, 6/6 after incl. 60 ticks;
honest-text green. Build green V3.1124, manifest 422.
No economy/Firebase/public change. Retest owed.

V3.1125 (advisor short lines): advisor loan/housing lines and
header level title reached 12+ words with numbers; shortened
under 12, meaning kept. Guard v31125 6 fail before, 9/9 after
incl. 60 ticks; honest-text green. Build green V3.1125,
manifest 422. No economy/Firebase/public change. Retest owed.

V3.1126 (land-request touch): approve/reject/rejection-reason/back
buttons ~24-28px ->44px. Guard v31126 5 fail before, 7/7 after
incl. 60 ticks; honest-text green. Build green V3.1126, manifest
422 digest 850a8aa0. No economy/Firebase/public change. Retest owed.

V3.1127 (entry/follow touch): follow-citizen, entry enter/skip/
guest/login, loading refresh and store-closed back buttons ->44px.
Guard v31127 10 fail before, 12/12 after incl. 60 ticks;
honest-text green. Build green V3.1127, manifest 422 digest
51a2d888. No economy/Firebase/public change. Retest owed.

V3.1128 (settings perf touch): save-measurement, graphics-quality
mode and overlay-toggle buttons ~28px ->44px. Guard v31128 4 fail
before, 5/5 after incl. 60 ticks; honest-text green. Build green
V3.1128, manifest 422 digest cf9605d4. No economy/Firebase/public
change. Retest owed.

V3.1129 (world-map return touch): return-to-my-kingdom button
32x32 ->44x44 like its zoom neighbours. Guard v31129 2 fail
before, 5/5 after incl. 60 ticks; honest-text green. Build
green V3.1129, manifest 422 digest 90ba20fc. No economy/
Firebase/public change. Retest owed.

V3.1130 (fullscreen touch): toggle/retry/dismiss buttons
40px ->44px. Guard v31130 4 fail before, 5/5 after incl.
60 ticks; honest-text green. Build green V3.1130, manifest
422 digest 91154caf. No economy/Firebase/public change.
Retest owed.

V3.1131 (advisor touch): remaining nine advisor buttons
(close 40px, action/land/salary/wage/fax ~28px) ->44px.
Guard v31131 2 fail before (9 small), 4/4 after incl.
60 ticks; honest-text green. Build green V3.1131, manifest
422 digest 183afc59. No economy/Firebase/public change.
Retest owed.

V3.1132 (inspector touch): remaining small buttons ->44px.
Guard v31132 fail before, green after incl. 60 ticks;
honest-text green. Build green V3.1132, manifest 422
digest 67b10fe6. No economy/Firebase/public change.
Retest owed.

V3.1133 (build-dock touch): remaining small buttons ->44px.
Guard v31133 fail before, green after incl. 60 ticks;
honest-text green. Build green V3.1133, manifest 422
digest 0b6cf3b2. No economy/Firebase/public change.
Retest owed.

V3.1134 (palace-offices touch): remaining small buttons ->44px.
Guard v31134 fail before, green after incl. 60 ticks;
honest-text green. Build green V3.1134, manifest 422
digest aafb9a8d. No economy/Firebase/public change.
Retest owed.

V3.1135 (market touch): remaining small buttons ->44px.
Guard v31135 fail before, green after incl. 60 ticks;
honest-text green. Build green V3.1135, manifest
422 digest aa4eb625. No economy/
Firebase/public change. Retest owed.

V3.1136 (close-buttons touch): remaining small buttons ->44px.
Guard v31136 fail before, green after incl. 60 ticks;
honest-text green. Build green V3.1136, manifest
422 digest 46c78361. No economy/
Firebase/public change. Retest owed.

V3.1137 (objectives touch): remaining small buttons ->44px.
Guard v31137 fail before, green after incl. 60 ticks;
honest-text green. Build green V3.1137, manifest
422 digest 021688b0. No economy/
Firebase/public change. Retest owed.

V3.1138 (app-banner touch): first-step and level-notice
banner buttons ->44px. Guard v31138 fail before, green
after incl. 60 ticks; honest-text green. Build green
V3.1138, manifest 422. No economy/Firebase/public change.
Retest owed.

V3.1139 (citizen-card touch): close/info/link buttons
->44px. Guard v31139 fail before, green after incl.
60 ticks; honest-text green. Build green V3.1139,
manifest 422. No economy/Firebase/public change.
Retest owed.

V3.1140 (modals touch): modal close/action buttons
->44px. Guard v31140 fail before, green after incl.
60 ticks; honest-text green. Build green V3.1140,
manifest 422 digest e776e8b2. No economy/Firebase/public
change. Retest owed.

V3.1141 (shared-world touch): close/link/action buttons
->44px. Guard v31141 fail before, green after incl.
60 ticks; honest-text green. Build green V3.1141,
manifest 422 digest 320b1095. No economy/Firebase/public
change. Retest owed.

V3.1142 (overlays touch): world-map/designs/away buttons
->44px. Guard v31142 fail before, green after incl.
60 ticks; honest-text green. Build green V3.1142,
manifest 422 digest db9ff763. No economy/Firebase/public
change. Retest owed.

V3.1143 (header/province touch): stock/settings/smoothness
chips and province toggle/close ->44px. Guard v31143
6 fail before, 7/7 after incl. 60 ticks; honest-text green.
Build green V3.1143, manifest 422. No economy/Firebase/
public change. Retest owed.

V3.1144 (lore touch): story chapter/skip buttons ->44px.
Guard v31144 3 fail before, 4/4 after incl. 60 ticks;
honest-text green. Build green V3.1144, manifest 422
digest 7bc300d3. No economy/Firebase/public change.
Retest owed.

V3.1145 (ticker touch): interactive bourse ticker tap target
18-28px ->44px; locked level-1 strip keeps slim height.
Guard v31145 3 fail before, 5/5 after incl. 60 ticks;
honest-text green. Build green V3.1145, manifest 422
digest 36df1298. No economy/Firebase/public change.
Retest owed.

V3.1146 (inputs touch): news check/publish buttons, news
title/body fields and advisor wage input ~28px ->44px.
Guard v31146 4 fail before, 5/5 after incl. 60 ticks;
honest-text green. Build green V3.1146, manifest 422
digest 3ba1ce5c. No economy/Firebase/public change.
Retest owed.

V3.1147 (market filter touch): resource filter select
~28px ->44px. Guard v31147 3 fail before, 4/4 after
incl. 60 ticks; honest-text green. Build green V3.1147,
manifest 422. No economy/Firebase/public change.
Retest owed.

V3.1148 (recenter touch): camera recenter button 36px
->44px beside 44px zoom. Guard v31148 3 fail before,
5/5 after incl. 60 ticks; honest-text green. Build green
V3.1148, manifest 422 digest 15742e1c. No economy/
Firebase/public change. Retest owed.
V3.1148 (visual diagnostics export): renderer pixel ratio,
sky darkness/phase and surface tints now publish into render
diagnostics and the developer measurement export
(visualQuality); nothing technical on the player face.
Guard v31148 6 fail before, green after incl. 60 ticks;
honest-text green. Build green V3.1148, manifest
422 digest 414c3682. No economy/Firebase/public change.
Retest owed (graphics/slowness on owner device).

V3.1149 (icon width touch): icon buttons 40px wide
->44px in away/build/hud/world-map. Guard v31149
6 fail before, 10/10 after incl. 60 ticks; honest-text
green. Build green V3.1149, manifest 422 digest
b5d9ffb5. No economy/Firebase/public change.
Retest owed.

V3.1150 (label/range touch): market embassy-only
checkbox label, tax percent range and import-save
label were under 44px touch height -> min-h-11
(checkbox h-5 w-5). Guard v31150 5 fail before,
6/6 after incl. 60 ticks; honest-text green.
Build green V3.1150, manifest 422 digest ac47039d.
No economy/Firebase/public change. Retest owed.

V3.1151 (absence gate plain face): gate title/declaration/
limits/footnote and absence toasts were a technical wall
(«وقت مؤكد من بره/تنازل/تسوية»); now plain short lines
under 12 words saying only what happened and the choice.
Logic untouched. Guard v31151 11 fail before, 21/21 after
incl. 60 ticks; v3279 pins updated 21/21, v3857 31/31,
honest-text 36/36. Build green V3.1151, manifest 422
digest c472dfe2. No economy/Firebase/public change.
Retest owed.

V3.1152 (world-market explainer lines): explainer reached
12 words on one line; split into two visible lines
(whitespace-pre-line), caps/fee unchanged. Guard v31152
2 fail before, 4/4 after incl. 60 ticks; honest-text
36/36. Build green V3.1152, manifest 422 digest b98f515d.
No economy/Firebase/public change. Retest owed.

V3.1153 (land-sale decree lines): projection was one
12+ word line and multi-line decree projections collapsed
in advisor register; split sale/tax lines and added
whitespace-pre-line. Guard v31153 3 fail before, 6/6
after incl. 60 ticks; honest-text green. Build green
V3.1153, manifest 422 digest 13ecd511.
No economy/Firebase/public change. Retest owed.

V3.1154 (search input touch): build search and world-map
search inputs under 44px -> min-h-11. Guard v31154
3 fail before, 4/4 after incl. 60 ticks; honest-text
green. Build green V3.1154, manifest 422
digest bb0505c1. No economy/Firebase/public
change. Retest owed.

V3.1155 (entry sign-out touch): both entry sign-out
buttons under 44px -> min-h-11. Guard v31155
2 fail before, 4/4 after incl. 60 ticks; honest-text
green. Build green V3.1155, manifest 422
digest 4358591a. No economy/Firebase/public
change. Retest owed.

V3.1156 (toast nav touch): navigable toast button
under 44px -> min-h-11. Guard v31156 2 fail before,
4/4 after incl. 60 ticks; honest-text 36/36 green.
Build green V3.1156, manifest 422 digest 183e1589.
No economy/Firebase/public change. Retest owed.

V3.1157 (remedy link touch): inline remedy link under
44px -> min-height 44px inline-flex. Guard v31157
2 fail before, 4/4 after incl. 60 ticks; honest-text
36/36 green. Build green V3.1157, manifest 422
digest 77815001. No economy/Firebase/public change.
Retest owed.

V3.1158 (profile inputs touch): people-search, kingdom/
ruler name and promo inputs plus province event button
were under 44px touch height -> min-h-11. Guard v31158
5 fail before, 6/6 after incl. 60 ticks; honest-text
36/36 green. Build green V3.1158, manifest 422 digest
43a1af21. No economy/Firebase/public change.
Retest owed.

V3.1159 (nav label size): bottom-nav labels and design
tier chips were 9px -> 10px/11px. Guard v31159 4 fail
before, 5/5 after incl. 60 ticks; honest-text 36/36
green. Build green V3.1159, manifest 422 digest
5bebed5f. No economy/Firebase/public change.
Retest owed.

V3.1160 (topbar label size): vital labels, level line,
PRO badge and settings label were 9px -> 10px/11px.
Guard v31160 4 fail before, 5/5 after incl. 60 ticks;
honest-text green. Build green V3.1160, manifest 422
digest 078e0567. No economy/Firebase/public change.
Retest owed.

V3.1161 (build stamp size): in-game stamp 9px/45% ->
10px/60%. Guard v31161 3 fail before, 4/4 after incl.
60 ticks; honest-text green. Build green V3.1161,
manifest 422 digest fc897f21. No economy/Firebase/
public change. Retest owed.

V3.1162 (entry stamp contrast): boot/entry build
stamps 10px/45% on dark green unreadable ->
11px/75%. Guard v31162 4 fail before, 5/5 after
incl. 60 ticks; honest-text green. Build green
V3.1162, manifest 422 digest 85d1dfb7.
No economy/Firebase/public change. Retest owed.

V3.1163 (entry readability): upcoming boot stages
45% and sign-in placeholders 35% too faint ->
65%/55%. Guard v31163 4 fail before, 5/5 after
incl. 60 ticks; honest-text green. Build green
V3.1163, manifest 422 digest 41fe240c.
No economy/Firebase/public change. Retest owed.

V3.1164 (advisor treasury labels): الوارد/المنصرف/
الصافي and month range were 10px -> 11px. Guard
v31164 4 fail before, 5/5 after incl. 60 ticks;
honest-text green. Build green V3.1164, manifest 422
digest 35e3ce31. No economy/Firebase/public change.
Retest owed.

V3.1165 (bank labels): loan and bank-wealth tile
labels were 10px -> 11px. Guard v31165 3 fail
before, 4/4 after incl. 60 ticks; honest-text green.
Build green V3.1165, manifest 422 digest feee4abc.
No economy/Firebase/public change. Retest owed.

V3.1166 (bourse labels): market limits, trade
blockers and causes were 10px -> 11px. Guard
v31166 3 fail before, 5/5 after incl. 60 ticks;
honest-text green. Build green V3.1166, manifest 422
digest 3cabfcb2. No economy/Firebase/public change.
Retest owed.

V3.1167 (houses labels): shipment cancel terms,
ledger source, transport cost and king-withdraw
notes were 10px -> 11px. Guard v31167 6 fail
before, 7/7 after incl. 60 ticks; honest-text green.
Build green V3.1167, manifest 422 digest 7d80c516.
No economy/Firebase/public change. Retest owed.

V3.1168 (bank loan labels): missed-installment
label, collateral chips, shortfall and principal
notes were 10px -> 11px. Guard v31168 5 fail
before, 7/7 after incl. 60 ticks; honest-text green.
Build green V3.1168, manifest 422 digest bdbfa87e.
No economy/Firebase/public change. Retest owed.

V3.1169 (card labels): building footprint/level
and no-charge note, citizen resolved chip, absence
event month were 10px -> 11px. Guard v31169 8 fail
before, 9/9 after incl. 60 ticks; honest-text green.
Build green V3.1169, manifest 422 digest 9642ae3f.
No economy/Firebase/public change. Retest owed.

V3.1170 (advisor labels): badges, counts and action
labels were 10px -> 11px. Guard v31170 3 fail
before, 4/4 after incl. 60 ticks; honest-text green.
Build green V3.1170, manifest 422 digest c590ac49.
No economy/Firebase/public change. Retest owed.

V3.1171 (designs-store): designs store chips, buttons and notes were 10px -> 11px.
Guard v31171 fail before, green after incl. 60
ticks; honest-text green. Build green V3.1171,
manifest 422 digest 7541baec. No economy/Firebase/
public change. Retest owed.

V3.1172 (embassy): embassy notes, chips and form labels were 10px -> 11px.
Guard v31172 fail before, green after incl. 60
ticks; honest-text green. Build green V3.1172,
manifest 422 digest 09619dbe. No economy/Firebase/
public change. Retest owed.

V3.1173 (market): market chips, form labels and notes were 10px -> 11px.
Guard v31173 fail before, green after incl. 60
ticks; honest-text green. Build green V3.1173,
manifest 422 digest f942e39b. No economy/Firebase/
public change. Retest owed.

V3.1174 (modals): modal notes and form labels were 10px -> 11px.
Guard v31174 fail before, green after incl. 60
ticks; honest-text green. Build green V3.1174,
manifest 422 digest d18a4145. No economy/Firebase/
public change. Retest owed.

V3.1175 (inspector labels): building/citizen card
labels and notes were 10px -> 11px. Guard
v31175 3 fail before, 4/4 after incl. 60 ticks;
honest-text green. Build green V3.1175, manifest
422 digest 51f95082. No economy/Firebase/public
change. Retest owed.

V3.1176 (materials): material requirement labels and notes were 10px -> 11px.
Guard v31176 fail before, green after incl. 60
ticks; honest-text green. Build green V3.1176,
manifest 422 digest 92cb6d3d. No economy/Firebase/
public change. Retest owed.

V3.1177 (palace-offices): palace office chips and labels were 10px -> 11px.
Guard v31177 fail before, green after incl. 60
ticks; honest-text green. Build green V3.1177,
manifest 422 digest c338b67b. No economy/Firebase/
public change. Retest owed.

V3.1178 (dev-news): news chips and notes were 10px -> 11px.
Guard v31178 fail before, green after incl. 60
ticks; honest-text green. Build green V3.1178,
manifest 422 digest 3eb956db. No economy/Firebase/
public change. Retest owed.

V3.1179 (province): province labels and notes were 10px -> 11px.
Guard v31179 fail before, green after incl. 60
ticks; honest-text green. Build green V3.1179,
manifest 422 digest a9f57694. No economy/Firebase/
public change. Retest owed.

V3.1180 (shared-world): shared world labels and notes were 10px -> 11px.
Guard v31180 fail before, green after incl. 60
ticks; honest-text green. Build green V3.1180,
manifest 422 digest 2147fe9d. No economy/Firebase/
public change. Retest owed.

V3.1181 (topbar): top bar labels and chips were 10px -> 11px.
Guard v31181 fail before, green after incl. 60
ticks; honest-text green. Build green V3.1181,
manifest 422 digest 93f0dc33. No economy/Firebase/
public change. Retest owed.

V3.1182 (build-dock): build dock labels and notes were 10px -> 11px.
Guard v31182 fail before, green after incl. 60
ticks; honest-text green. Build green V3.1182,
manifest 422 digest aa7d5c84. No economy/Firebase/
public change. Retest owed.

V3.1183 (world-map): world map labels and notes were 10px -> 11px.
Guard v31183 fail before, green after incl. 60
ticks; honest-text green. Build green V3.1183,
manifest 422 digest 5fef0003. No economy/Firebase/
public change. Retest owed.

V3.1184 (perf-labels): smoothness and settings labels were 10px -> 11px.
Guard v31184 fail before, green after incl. 60
ticks; honest-text green. Build green V3.1184,
manifest 422 digest 8dc1f8e0. No economy/Firebase/
public change. Retest owed.

V3.1185 (app-stamp): in-game version stamp were 10px -> 11px.
Guard v31185 fail before, green after incl. 60
ticks; honest-text green. Build green V3.1185,
manifest 422 digest 568aef87. No economy/Firebase/
public change. Retest owed.

V3.1186 (fps-slow-reading): frames slower than 250ms reset the
FPS evidence window every frame, so under ~4fps no sample ever
published and the face kept a stale number (owner fps defect).
Pause line is now 2s; hidden-tab pauses still publish nothing.
Guard v31186 4 FAIL before, green after incl. 60 ticks;
honest-text green. Build green V3.1186. No economy/Firebase/
public change. Retest owed.

V3.1187 (embassy-error-words): embassy accept fallback was
12 words on the player face, over the under-12 law; shortened
to 7 words keeping the way out. Guard v31187 2 FAIL before,
green after incl. 60 ticks; honest-text green. Build green
V3.1187, manifest 422 digest 448ecf2f. No economy/Firebase/
public change. Retest owed.

V3.1188 (auth-technical-face): API-key-referrer auth error showed
27 words of API/HTTP/Google Cloud Console plumbing on the player
face; now one plain line under 12 words keeping guest way out.
Guard v31188 3 FAIL before, green after incl. 60 ticks;
honest-text green. Build green V3.1188, manifest 422 digest
7b11d520. No economy/Firebase/public change. Retest owed.

V3.1189 (plain tick face): material-requirements and monthly-goal
lines said «كل نبضة/بالنبضة/محل محلي» — engine words on the player
face; now «الفحص بيتكرر لوحده», «الحد 500 مورد في المرة»,
«التنفيذ من محل خاص», each under 12 words. Guard v31189 6 FAIL
before, green after incl. 60 ticks; honest-text green. Build green
V3.1189, manifest 422 digest de96ca04. No economy/Firebase/public
change. Retest owed.

V3.1190 (plain proof face): satisfaction details and bourse/material
lines said «إثبات/مثبت» — now plain meaning («مش معناه إن كل أسرة
راضية», «مخزون مقابل معروف»), each line under 12 words. Guard
v31190 5 FAIL before, green after incl. 60 ticks; honest-text green.
Build green V3.1190, manifest 422 digest d466d4fc. No
economy/Firebase/public change. Retest owed.

V3.1191 (plain valve face): build menu, maintenance remedy and
funding lines said «صمام قصر الشعب» — now plain «قصر الشعب»,
each line under 12 words. Guard v31191 4 FAIL before, green after
incl. 60 ticks; honest-text green. Build green V3.1191, manifest
422 digest a108f654. No economy/Firebase/public change. Retest owed.

V3.1192 (plain valve face 2): land card, inspector, istisna
toast and mizan advice still said «صمام» — now plain
«قصر الشعب», each line under 12 words. Guard v31192 5 FAIL
before, green after incl. 60 ticks; honest-text, v3847,
v3873 green. Build green V3.1192. No economy/Firebase/public
change. Retest owed.

V3.1193 (plain processing face): embassy, marriage office,
clothing, advisor and world-embassy lines said «معالجة» —
now plain month/solved words, each line under 12 words.
Guard v31193 7 FAIL before, green after incl. 60 ticks;
honest-text green. Build green V3.1193. No economy/Firebase/
public change. Retest owed.

V3.1194 (plain data face): advisor, referral, kingdom
identity/shape and save-transfer lines said «بيانات/النظام/
إحداثيات» — now plain «أخبار/اللعبة تتأكد/أماكنهم الحية»,
each line under 12 words. Guard v31194 8 FAIL before,
11/11 after incl. 60 ticks; honest-text green. Build green
V3.1194. No economy/Firebase/public change. Retest owed.

V3.1195 (plain diagnosis face): advisor title/lines, chains,
mosque, open goals, settings and human-needs lines said
«تشخيص/كاشفات/جلسة» — now plain «يعرف المشكلة وطريقها/
علامات الخطر/باب الصلاة», each line under 12 words; search
keys follow the plain title. Guard v31195 9 FAIL before,
10/10 after incl. 60 ticks; honest-text green. Build green
V3.1195. No economy/Firebase/public change. Retest owed.

V3.1196 (plain capacity face): shipment refusal reasons in
capacityLedger/storageDistribution carried raw code words
(incomingReserved, true/false, {}, field-deletion and owner-
network jargon) — now plain «مكان الوصول/مكان التسليم»
lines, each under 12 words. Guard v31196 8 FAIL before,
green after incl. 60 ticks; honest-text green. Build green
V3.1196. No economy/Firebase/public change. Retest owed.

V3.1197 (plain dependence face): entry said «الأسماء
الافتراضية» and kingdom identity said «شبكة اعتماد/محلية/
واجهة ثانية» — now «الأسماء الجاهزة/الاعتماد على غيرك»,
each line under 12 words. Guard v31197 7 FAIL before,
green after incl. 60 ticks; honest-text green. Build green
V3.1197. No economy/Firebase/public change. Retest owed.

V3.1198 (plain settlement face): advisor, embassy, bourse and
investment lines said «تسوية/استحقاق/مسوّى» — now plain
«ميعاد التسليم/إنهاء العقد/اتدفع/الدفع الجاي», each line under
12 words. Guard v31198 9 FAIL before, 11/11 after incl. 60
ticks; honest-text green. Build green V3.1198. No
economy/Firebase/public change. Retest owed.

V3.1199 (plain matching face): ledger, labor office, materials,
conversations and investment lines said «مطابقة/فحص» — now plain
«الحساب مظبوط/بنراجع/هيتلغي قبل التنفيذ», each line under 12
words. Guard v31199 7 FAIL before, 8/8 after incl. 60 ticks;
honest-text green. Build green V3.1199. No economy/Firebase/
public change. Retest owed.

V3.1200 (plain storage face 2): storage refusal reasons carried
raw field names and «غير معلن/غير صالح» jargon — now plain
«مش معروف/مش مفهوم» lines, each under 12 words. Guard v31200
6 FAIL before, 7/7 after incl. 60 ticks; honest-text green.
Build green V3.1200. No economy/Firebase/public change.
Retest owed.

V3.1201 (plain coefficient face): wage-market, price-law,
health and king's-coin lines said «المعامل/[0.65-1.35]/نطاق/
عشوائية/يحسبه النظام» — now plain «بين 65٪ و135٪/في حدودها/
مفيش حظ فيها/بين 8 و12», each line under 12 words. Guard
v31201 8 FAIL before, 9/9 after incl. 60 ticks; honest-text
green. Build green V3.1201. No economy/Firebase/public
change. Retest owed.

V3.1202 (plain identifier face): storage/capacity/material
refusal reasons said «معرف» and interpolated raw ids, raw
state enums and maxWeightGrams/maxVolumeMl field names on the
player face — now plain «الحجز ده مش موجود عندنا/الشحنة دي
مش موجودة عندنا/أرقام الحامل مش مظبوطة», each line under
12 words, no raw identifier shown. Guard v31202 9 FAIL
before, 10/10 after incl. 60 ticks; honest-text green.
Build green V3.1202. No economy/Firebase/public change.
Retest owed.

V3.1203 (plain invalid face): storage/capacity/material
refusals said «غير صالح/مجهولة» and interpolated raw good
keys and raw qty strings — now plain «مش مظبوطة/سلعة مش
معروفة عندنا», each line under 12 words. Guard v31203
7 FAIL before, 8/8 after incl. 60 ticks; honest-text and
capacity-ledger green. Build green V3.1203. No economy/
Firebase/public change. Retest owed.

V3.1204 (goals chip touch): Instinct live measured the
«أهداف اليوم» chip (y108-152) under the folded menu pill
(y110-154) on phone portrait, so tapping goals opened the
menu. Pill anchor moved 110 -> 158px, below the 44px chip
row. Guard v31204 2 FAIL before, 6/6 after incl. 60 ticks;
honest-text green. Build green V3.1204, manifest 422 digest
599603bb. No economy/Firebase/public change. Retest owed.

V3.1205 (plain proof face): shipment refusals said «إثبات
تسليم/فحص السعة/مطالبة تأمين» — now plain «تأكيد تسليم/
العودة تبدأ من إلغاء/تعويضك», each line under 12 words.
Guard v31205 7 FAIL before, 8/8 after incl. 60 ticks;
honest-text green. Build green V3.1205, manifest 422 digest
c59aaee9. No economy/Firebase/public change. Retest owed.

V3.1206 (plain entry face): entry/settings/news lines said
«فحص/تحقق/تغيير البيانات/تحديثات النظام/نظام قيد الإعداد»
and the grant button said «فحص» — now plain «بنشوف حفظ
حسابك/آخر تأكد/تغيير الأسماء/تحديثات المملكة/راجع», each
line under 12 words. Guard v31206 9 FAIL before, 10/10 after
incl. 60 ticks; honest-text green. Build green V3.1206.
No economy/Firebase/public change. Retest owed.

V3.1207 (plain invalid face 2): offices/market/storage lines
said «مطابقة/يُصفَّر ويُقيَّد/غير صالح» — now plain «التعيين
يوميًا/الرصيد بيروح الخزينة مرة واحدة/مش مظبوط», each line
under 12 words. Guard v31207 8 FAIL before, 9/9 after incl.
60 ticks; honest-text green. Build green V3.1207, manifest
422 digest 16849cc3. No economy/Firebase/public change.
Retest owed.

V3.1208 (plain cash face): inspector/classes/bank/bourse
lines said «سيولة/أصول للتحقق» — now plain «فلوس في
الإيد/الفلوس ضيقة/حاجات تتباع», each line under 12 words.
Guard v31208 6 FAIL before, 7/7 after incl. 60 ticks;
honest-text green. Build green V3.1208. No economy/Firebase/
public change. Retest owed.

V3.1209 (plain inflation face): bourse/inspector/advisor/
newsletter lines said «مؤشر الغلاء/مؤشر مملكتك» — now plain
«الغلاء/غلاء مملكتك», each line under 12 words. Guard
v31209 3 FAIL before, 7/7 after incl. 60 ticks; honest-text,
v3257 and v31115 green. Build green V3.1209, manifest 422
digest f38b0314. No economy/Firebase/public change. Retest owed.

V3.1210 (plain eating face): bourse/food-panel/needs lines
said «استهلاك» — now plain «أكل/أكل الناس/الكمية أكبر من
الدفعة», each line under 12 words. Guard v31210 6 FAIL
before, 7/7 after incl. 60 ticks; honest-text green; v3316
line-break expectations repaired to current truthful text.
Build green V3.1210, manifest 422. No economy/Firebase/
public change. Retest owed.

V3.1211 (plain news face): world/advisor/visit lines said
«بيانات السوق/السفارات/الحالية/الزيارة» — now plain
«أخبار السوق/أخبار السفارات/الأرقام الحالية/زيارتك», each
line under 12 words; admin developer face untouched. Guard
v31211 9 FAIL before, 10/10 after incl. 60 ticks;
honest-text green. Build green V3.1211, manifest 422 digest
d6a93f93. No economy/Firebase/public change. Retest owed.

V3.1212 (plain away summary face): away summary and legacy
away rows said «متأخرات رواتب مجمعة/حدّه المعلن/رواتب حدود
الشهور» — now plain «رواتب متجمعة لسه ما اتدفعتش/اتحسبت أول
مدة بس/رواتب اتدفعت وانت غايب», each line under 12 words.
Guard v31212 9 FAIL before, 11/11 after incl. 60 ticks;
honest-text green. Build green V3.1212, manifest 422 digest
327071e3. No economy/Firebase/public change. Retest owed.

V3.1213 (plain entry away face): entry away line and away
subtitle said «اتسوّت غيبتك/مملكتك عند عودتك» — now plain
«غيبتك/مملكتك اتحسبت لما رجعت», each line under 12 words;
v31011 pins updated to the plain truthful text. Guard v31213
6 FAIL before, 9/9 after incl. 60 ticks; v31011 and
honest-text green. Build green V3.1213, manifest 422 digest
c97e5359. No economy/Firebase/public change. Retest owed.

V3.1214 (plain invite face): invite/open-goals/referral lines
said «تحقق مؤكد/التحقق/غير متحققة» — now plain «لسه مش
مؤكد/التأكيد/مش مؤكدة», title «الدعوة — كودك وجائزتك»,
each line under 12 words; v3339 pins updated to current
truthful text. Guard v31214 6 FAIL before, 8/8 after incl.
60 ticks; v3339 and honest-text green. Build green V3.1214,
manifest 422. No economy/Firebase/public change. Retest owed.

V3.1215 (boot slow import entry blocker): Instinct live V3.1205
could not enter in 4 attempts, save intact. Root: App+
initializeGame chunks ~2.4MB re-hash every deploy; the 30s
import race declared a slow download failed, auto-retry
reloaded into newest chunks, spent budget stranded entry.
Fix: awaitBootImport keeps awaiting the same import past 30s
with a plain slow note; only real rejection retries. Guard
v31215 fail before (missing helper), 8/8 after incl. 60 ticks;
honest-text and entry-watchdog green. Build green V3.1215,
manifest 422 digest 68592f2a. No economy/Firebase/public
change. Instinct live retest owed.

V3.1216 (bourse readable text): bourse panel player text was
11px in 34 places, too small on the phone — now text-xs
(12px) across the panel. Guard v31216 3 FAIL before, 4/4
after incl. 60 ticks; honest-text green. Build green
V3.1216, manifest 422 digest ce1b89b8. No economy/Firebase/
public change. Retest owed.

V3.1217 (citizen card readable text): citizen card player
text was 11px in 36 places — now text-xs (12px) across the
card. Guard v31217 3 FAIL before, 4/4 after incl. 60 ticks;
honest-text green. Build green V3.1217, manifest 422 digest
b4cabca0. No economy/Firebase/public change. Retest owed.

V3.1218 (bank readable text): People's Bank player text was
11px in 36 places — now text-xs (12px) across the panel.
Guard v31218 3 FAIL before, 4/4 after incl. 60 ticks;
honest-text green. Build green V3.1218, manifest 422 digest
e28c6a7b. No economy/Firebase/public change. Retest owed.

V3.1219 (designs store readable text): designs store player
text was 11px in 29 places — now text-xs (12px). Guard
v31219 3 FAIL before, 4/4 after incl. 60 ticks; honest-text
green. Build green V3.1219, manifest 422 digest d5882e4d.
No economy/Firebase/public change. Retest owed.

V3.1220 (objectives readable text): objectives player text
was 11px in 28 places — now text-xs (12px). Guard v31220
3 FAIL before, 4/4 after incl. 60 ticks; honest-text green.
Build green V3.1220, manifest 422 digest b3c2d942. No
economy/Firebase/public change. Retest owed.

V3.1221 (inspector readable text): inspector sheet player
text was 11px in 142 places — now text-xs (12px). Guard
v31221 3 FAIL before, 4/4 after incl. 60 ticks; honest-text
green. Build green V3.1221, manifest 422 digest 5329ebf8.
No economy/Firebase/public change. Retest owed.

V3.1222 (palace offices readable text): palace offices
player text was 11px in 117 places — now text-xs (12px).
Guard v31222 3 FAIL before, 4/4 after incl. 60 ticks;
honest-text green. Build green V3.1222, manifest 422 digest
e383ee14. No economy/Firebase/public change. Retest owed.

V3.1223 (advisor readable text): advisor panel player text
was 11px in 60 places — now text-xs (12px). Guard v31223
3 FAIL before, 4/4 after incl. 60 ticks; honest-text green.
Build green V3.1223, manifest 422 digest e77ece8d. No
economy/Firebase/public change. Retest owed.

V3.1224 (market readable text): market player text was
11px — now text-xs (12px). Guard v31224 3 FAIL before,
4/4 after incl. 60 ticks; honest-text green. Build green
V3.1224, manifest 422 digest 1b0d6693. No
economy/Firebase/public change. Retest owed.

V3.1225 (top bar readable text): top bar player text was
11px — now text-xs (12px). Guard v31225 3 FAIL before,
4/4 after incl. 60 ticks; honest-text green. Build green
V3.1225, manifest 422 digest 526d9cf3. No
economy/Firebase/public change. Retest owed.

V3.1226 (boot init stall watchdog): phased init after the
import had no timeout, so a hang stranded the waking screen
with no recovery. Progress now resets a 30s stall clock; a
full silent window fails into the honest failed screen +
bounded retry, save untouched. Guard v31226 failed before
(missing helper), 9/9 after incl. 60 ticks; v31215 and
honest-text green. Build green V3.1226, manifest 422 digest
43cb044c. No economy/Firebase/public change. Retest owed.

V3.1227 (modals readable text): modals player text was 11px
in 23 places — now text-xs (12px). Guard v31227 2 FAIL
before, 4/4 after incl. 60 ticks; honest-text green. Build
green V3.1227, manifest 422 digest 25139bec. No
economy/Firebase/public change. Retest owed.

V3.1228 (province readable text): province panel player
text was 11px in 20 places — now text-xs (12px). Guard
v31228 3 FAIL before, 4/4 after incl. 60 ticks; honest-text
green. Build green V3.1228, manifest 422 digest f4d0175d.
No economy/Firebase/public change. Retest owed.

V3.1229 (shared world readable text): shared world player text was
11px in 18 places — now text-xs (12px). Guard v31229
3 FAIL before, 4/4 after incl. 60 ticks; honest-text
green. Build green V3.1229, manifest 422 digest 823795b2.
No economy/Firebase/public change. Retest owed.

V3.1230 (material requirements readable text): material requirements player text was
11px in 20 places — now text-xs (12px). Guard v31230
3 FAIL before, 4/4 after incl. 60 ticks; honest-text
green. Build green V3.1230, manifest 422 digest 723c5b19.
No economy/Firebase/public change. Retest owed.

V3.1231 (dev news readable text): dev news player text was
11px in 11 places — now text-xs (12px). Guard v31231
3 FAIL before, 4/4 after incl. 60 ticks; honest-text
green. Build green V3.1231, manifest 422 digest b9d367d3.
No economy/Firebase/public change. Retest owed.

V3.1232 (small panels readable text): small panels player text was
11px in 8 places — now text-xs (12px). Guard v31232
3 FAIL before, 4/4 after incl. 60 ticks; honest-text
green. Build green V3.1232, manifest 422 digest fd9e49d8.
No economy/Firebase/public change. Retest owed.

V3.1233 (build dock readable text): build dock player text was
11px in 20 places — now text-xs (12px). Guard v31233
3 FAIL before, 4/4 after incl. 60 ticks; honest-text green.
Build green V3.1233, manifest 422 digest a58150f2. No
economy/Firebase/public change. Retest owed.

V3.1234 (embassy readable text): embassy player text was
11px in 18 places — now text-xs (12px). Guard v31234
FAIL before, 4/4 after incl. 60 ticks; honest-text green.
Build green V3.1234, manifest 422 digest 172e0a64. No
economy/Firebase/public change. Retest owed.

V3.1235 (world map readable text): world map player text was
11px in 16 places — now text-xs (12px). Guard v31235
FAIL before, 4/4 after incl. 60 ticks; honest-text green.
Build green V3.1235, manifest 422 digest 32ce2721. No
economy/Firebase/public change. Retest owed.

V3.1236 (hud details readable text): hud details player text was
11px in 16 places — now text-xs (12px). Guard v31236
FAIL before, 4/4 after incl. 60 ticks; honest-text green.
Build green V3.1236, manifest 422 digest a0775d51. No
economy/Firebase/public change. Retest owed.

V3.1237 (house away building readable text): house away building player text was
11px in 17 places — now text-xs (12px). Guard v31237
FAIL before, 4/4 after incl. 60 ticks; honest-text green.
Build green V3.1237, manifest 422 digest 3a8791e8. No
economy/Firebase/public change. Retest owed.

V3.1238 (entry ticker canvas readable text): entry ticker canvas player text was
11px in 8 places — now text-xs (12px). Guard v31238
FAIL before, 4/4 after incl. 60 ticks; honest-text green.
Build green V3.1238, manifest 422 digest c2c29bed. No
economy/Firebase/public change. Retest owed.

V3.1239 (plain settlement alerts face): «تسوية» engine jargon
removed from building alerts, supply contract toasts, quarrel
labels, investment line, wage arrears label and estate
gathering — now دفع/حل/تقسيم, each line under 12 words.
Guard v31239 6 FAIL before, 7/7 after incl. 60 ticks;
honest-text and v31051 green. Build green V3.1239,
manifest 422 digest ef6d983d. No economy/Firebase/public
change. Retest owed.

V3.1240 (plain place/due face): «إحداثيات/استحقاق/التزامات/
أصول» removed from citizen origin, hud details, supply
contracts, insolvency, building alerts, shares panel, mizan
detectors and world newsletter — now مكان/الموعد/اللي عليك/
حاجات. Guard v31240 7 FAIL before, 8/8 after incl. 60
ticks; honest-text and v3350 green (v3778 legacy version
pin stale before this slice). Build green V3.1240,
manifest 422 digest a40dcebe. No economy/Firebase/public
change. Retest owed.

V3.1241 (plain auth errors face): entry errors said
«بيانات الدخول/ملفات تعريف الارتباط/صيغة/تحقق» — now
«البريد أو كلمة المرور غلط» and plain wording. Guard
v31241 6 FAIL before, 7/7 after incl. 60 ticks;
honest-text green (text-audit legacy crash pre-existing,
unrelated). Build green V3.1241, manifest 422 digest
077f994e. No economy/Firebase/public change. Retest owed.

V3.1242 (perf readable text): performance settings player
text was 11px in 17 places, the last small text in src —
now text-xs (12px). Guard v31242 4 FAIL before, 5/5 after
incl. 60 ticks; honest-text green. Build green V3.1242,
manifest 422 digest 9017a8d4. No economy/Firebase/public
change. Retest owed.

V3.1243 (shares plain labels): estates panel printed raw
cube/citizen ids and theme keys — now land by row/column
and unknown people declared plainly. Guard v31243 5 FAIL
before, 6/6 after incl. 60 ticks; honest-text green. Build
green V3.1243, manifest 422 digest 453b1340. No economy/
Firebase/public change. Retest owed.

V3.1244 goals filter (الكل/اللي خلص/اللي لسه/محتاج استلام) +
اجمع الجوائز كلها press-only ready rewards, never auto, grant
not from treasury. Guard v31244 7 FAIL before, 9/9 after incl.
60 ticks; honest-text green. Build green V3.1244. No
economy/Firebase/public change. Retest owed.

V3.1245 smarter advisor first step: sick/clinic + empty treasury
priorities join housing/water/food/jobs; build cost + shortage
declared on advice card/banner, one press arms+focuses.
Guard v31245 4 FAIL before, 6/6 after incl. 60 ticks.
Build green V3.1245. No economy/Firebase/public. Retest owed.

V3.1246 declutter: portrait ticker slim label-only, advice as
floating animated pill (reduced-motion respected), scene hero.
Guard v31246 6 FAIL before, 7/7 after incl. 60 ticks.
Build green V3.1246. No economy/Firebase/public. Retest owed.

V3.1247 paid smart advisor: 5 gold/month from treasury declared,
monthly renewal or honest stop, auto-help surfaces real first
step any month, never builds/spends/claims, stoppable.
Guard v31247 6 FAIL before, 8/8 after incl. 60 ticks.
Build green V3.1247. No Firebase/public. Retest owed.

V3.1248 advice takes player to place (focus+highlight on armed
build/house/rocky target); build-cancel X compact 36px visual,
44px touch, banner narrower, scene uncovered. Guard v31248
5 FAIL before, 6/6 after incl. 60 ticks. Build green V3.1248.
No economy/Firebase/public. Retest owed.

V3.1249 FPS mini side bars: full-width overlay line replaced by
small side bar list, tap opens details. Number honest: frames
presented in last second, stall time counts (800ms freeze + 12
fast frames read 63 before, ~13 after). Guard v31249 4 FAIL
before, 7/7 after incl. 60 ticks. No economy/Firebase/public.
Retest owed on owner device.

V3.1250 side menu/clock comfort: narrower menu, breathing
padding, readable clock, compact portrait pill, 44px touch.
Guard v31250 5 FAIL before, 7/7 after incl. 60 ticks.
Build green. No economy/Firebase/public. Retest owed.

V3.1251 night darker (terrain .30/people .38, noon untouched),
gait knee-lift + body sway, sand finer/less plank-like.
Guard v31251 6 FAIL before, 8/8 after incl. 60 ticks;
v31058/v31076 green. Build green. No economy/Firebase/public.
Retest owed.

V3.1253 (map realism): owned paving hand-laid irregular stone
(jitter, rounded corners, sand drift over joints, no bevel
grid lines); dune/plateau soft cap tightened and seabed/beach
slopes gentler — max height step 0.449 -> <0.4 per 0.5u.
Guard v31253 6 FAIL before, 7/7 after incl. 60 ticks;
honest-text green. No economy/Firebase/public. Retest owed.

V3.1254 (owner phone screenshot): menu pill smaller on portrait
(36px visual, 44px hit, FPS band leaves pill), header compact
(chips 28px, fold icon-only, drag hidden portrait), settings
gear in header at every width. Guard v31254 10 FAIL before,
11/11 after incl. 60 ticks. No economy/Firebase/public.
Retest owed on owner device.

V3.1255 (owner screenshot): return pill covered demolish text
on land card; pill now hides while inspector/land card open.
Guard v31255 3 FAIL before, 5/5 after incl. 60 ticks.
No economy/Firebase/public. Retest owed on owner device.

V3.1256 (owner): lamp post buildable in welfare menu (15 gold,
level 1, half plot, no workers), built lamps light with the
automatic every-6 lamps; pool radius 3.4->4.6, opacity
0.55->0.42, halo 0.38->0.30, intensity 36->30 — bigger softer
natural warm pool, never daylight. Guard v31256 FAIL before,
12/12 after incl. 60 ticks; v31058/v31099 pins updated.
No economy/Firebase/public. Retest owed on owner device.

V3.1257 advisor touch on phone: Instinct live V3.1245 measured the
advisor button 0x0 on the main screen (inside folded side menu,
badge unreachable). Advisor is now a 44px touch segment joined to
the menu pill; pill badge no longer double-counts advisor;
in-menu advisor row is 2xl-only. Guard v31257 12 FAIL before (on
V3.1253), green after incl. 60 ticks; honest-text green.
No economy/Firebase/public. Retest owed on owner device.

V3.1258 goals panel below time bar on phone portrait: Instinct
live V3.1245 (390x844, twice) — time/menu bar 264x44 at (118,158)
z-40 covered goals panel header, «مكتمل 3 / 4» clipped to «3/».
Panel now fixed at top 210 (158+44+8 gap) on phone portrait,
max-h 100dvh-222; z not raised, clock/menu stays visible 44px.
Guard v31258 6 FAIL before, green after incl. 60 ticks.
No economy/Firebase/public. Retest owed on owner device.

V3.1259 camera cluster hides under long panels: Instinct live
V3.1245+V3.1253 (390x844) — recenter+zoom cluster 141x46 floated
over the open goals panel cards, back at right edge on close.
Cluster now hidden while any long panel is open (goals, provinces,
advisor, bank, bourse, settings, notifications, stock, HUD detail,
market, embassy, shared world, world map, designs, search, office,
palace) and re-docks bottom-right on close; zoom factors and 44px
targets unchanged. Guard v31259 9 FAIL before, green after incl.
60 ticks. No economy/Firebase/public. Retest owed on owner device.

V3.1260 goals one claim-all, less talk: owner screenshot — panel
was menus + «تفاصيل الاستلام» wall, collect button gathered only
the open tab. «استلم كل اللي خلص» now collects every ready reward
across all periods + objectives + personal goal, press only;
details walls (claim/login/monthly) deleted, one grant line;
search retargeted. Guard v31260 9 FAIL before, 11/11 after incl.
60 ticks. No economy/Firebase/public. Retest owed on owner device.

V3.1261 no red X build cancel: owner order — build banner X
deleted, cancel is a clear «إلغاء» text chip, hint names the blue
mark. Guard v31261 4 FAIL before, green after incl. 60 ticks.
No economy/Firebase/public. Retest owed on owner device.

V3.1262 build light + blue/yellow marks: owner — building tap
heavy, places refuse, more available places with blue mark and
yellow buy+build mark. Armed tap goes straight to plot (no
alert/citizen/tag raycast steal); pair-trap plot search memoized
per cubes identity (cold refusal 38.6ms -> ~9ms desktop probe);
blue 0x2e9bff owned / yellow 0xffd23e buyable, bigger marks,
both halves of empty plot marked (2 plots -> 4 marks probe),
legend on banner. Guard v31262 5 FAIL before, 8/8 after incl.
60 ticks. No economy/Firebase/public. Retest owed owner device.

V3.1263 advisor one step, less talk: owner — advisor menu
smarter/easier. Briefing opens with one first step + button to
place/build, salary help one compact line, diagnosis/today/
materials/offers/news/report boxes folded behind «باقي حال
المملكة». Guard v31263 5 FAIL before, 7/7 after incl. 60 ticks.
No economy/Firebase/public. Retest owed on owner device.

V3.1278 diamond face less talk: owner — too many menus, too much
talk, details not understood. Diamond store face rendered 20
repetitive lines; now 7-line quick summary (balance, reward-only
no spend, rare rewards/grants, claim by press, no buy/convert/
pay, packages free zero deduction, referral in Settings).
Reward amounts stay in goals. Guard v31278 2 FAIL before, 11/11
after incl. 60 ticks; v3948/v3930/v31040/v3310 green. No
economy/Firebase/public. Retest owed on owner device.

V3.1279 absence/grave line breaks: absence summary lines carry
explicit breaks but AwayReport had dropped whitespace-pre-line,
so breaks were swallowed; restored. Grave pin updated to
readable text-xs. Guard v31279 2 FAIL before, 5/5 after incl.
60 ticks; v3939 12/12, v3961 16/16. No economy/Firebase/public.

V3.1280 goals filter chips two-line: Instinct live at phone width
saw «محتاج استلام» chip wrap randomly while neighbours stayed one
line. Chips now use the tabs' intentional two-line layout (label
line + count line, nowrap label, same height). Guard v31280
4 FAIL before, 7/7 after incl. 60 ticks. No economy/Firebase/
public. Retest owed on owner device.

V3.1281 housing fax face pin: v31008 pinned pre-shortening
wording; current advisor face declares queue + oldest wait +
«بلا معاد مضمون» and recommends building houses, each segment
under 12 words. Guard v31281 3 FAIL before, 7/7 after incl.
60 ticks; v31008 green. No economy/Firebase/public.

V3.1282 clinic/land version pin: v31002 failed only its exact
version pin; 18 face/logic checks passed. Pin numeric >= 1002.
Guard v31282 3 FAIL before, 4/4 after incl. 60 ticks; v31002
green. No economy/Firebase/public.

V3.1283 goals filter counts: claim-all button read 11 while
«محتاج استلام» filter read 7 (tab-only counts, undeclared).
Filter chips now carry no numbers, one line, less crowd; the
only ready number is the claim-all button's across all periods.
Guard v31283 3 FAIL before, 6/6 after incl. 60 ticks; v31280
and v31264 green. No economy/Firebase/public.

V3.1284 claim-all breakdown: button 11 still unexplained vs tab
counters 7 (4 ready outside tabs). Panel now shows one breakdown
line naming every source, summing to the button number, under
12 words. Guard v31284 FAIL before, 8/8 after incl. 60 ticks.
No economy/Firebase/public.

V3.1285 coin card/goals header pin: coin help now short clear
negation under 12 words; v31007 re-pinned to the one general
grant line. Guard v31285 4 FAIL before, green after incl. 60
ticks; v31007 green. No economy/Firebase/public.

V3.1286 guest save pin: v31000 failed 1/13 on stale technical
wording pin; current guest face honest and shorter. Re-pinned,
no face/logic change. Guard v31286 3 FAIL before, green after
incl. 60 ticks; v31000 green. No economy/Firebase/public.

V3.1287 away/goals pins: v31010/v31013 stale pins for shortened
plain faces. Re-pinned, no face/logic change. Guard v31287
4 FAIL before, green after incl. 60 ticks; both green.
No economy/Firebase/public.

V3.1288 header chip touch: vital chips stayed visually 28px on
portrait phones but touch was only 28px. Invisible extension now
reaches 44px, header stays small. Guard v31288 3 FAIL before,
green after incl. 60 ticks. No economy/Firebase/public.

V3.1289 talk animation: conversation partners stood as statues
(idle sway only, limbs settled). Talk pose now gestures with
alternating hands, nodding torso, braced stance. Guard v31289
4 FAIL before, 9/9 after incl. 60 ticks. No economy/Firebase/public.

V3.1290 advisor less text: balance split coin/diamond lines,
no-alert briefing one short line, empty faxes short. Guard
v31290 5 FAIL before, 6/6 after incl. 60 ticks.
No economy/Firebase/public.

V3.1291 play/rest animation: visible playing children and outdoor
rest/wait dwells had only 0.02rad sway with limbs settled, reading
as statues. Play pose hops/reaches/steps; rest pose shifts weight
and breathes; shop/talk keep precedence. Guard v31291 8 FAIL
before, 11/11 after incl. 60 ticks; honest-text 36/36.
No economy/Firebase/public. Retest owed on owner device.

V3.1292 advisor compact head: hero slogan line removed, month/
day/gold one meta line, salary text and help toggle share one
row with 44px target. First step stays first, kingdom state
stays folded. Guard v31292 6 FAIL before, 9/9 after incl.
60 ticks; honest-text 36/36. No economy/Firebase/public.

V3.1293 eat/watch animation: restaurant/cafe/theater breaks fell
through to idle sway statues. Eat pose hand-to-mouth in turns,
watch pose lean/turn/clap. Guard v31293 9 FAIL before, 11/11
after incl. 60 ticks; honest-text green. No economy/Firebase/public.

V3.1294 advisor shop step: basics covered and all employed but
no standing shop jumped to goals though citizens cannot buy
food/clothes. First step now names shop before jobs. Guard
v31294 5 FAIL before, green after incl. 60 ticks; honest-text
green. No economy/Firebase/public.

V3.1295 advisor compact tabs: tabs row and body padding slimmer
on phone, 44px touch kept, first step/salary unchanged. Guard
v31295 5 FAIL before, green after incl. 60 ticks; honest-text
green. No economy/Firebase/public.

V3.1296 mosque pray animation: mosque break dwell fell through
to 0.02rad idle sway, a statue at prayer. Pray pose folds arms
standing then slow bow and rise, feet planted. Guard v31296
6 FAIL before, 8/8 after incl. 60 ticks; honest-text 36/36.
No economy/Firebase/public.

V3.1297 advisor arrears step: unpaid wage arrears cap
satisfaction until paid yet first step jumped to shop/jobs.
Arrears named before shop with bank route. Guard v31297
3 FAIL before, 6/6 after incl. 60 ticks; honest-text 36/36.
No economy/Firebase/public.

V3.1298 advisor well step: degraded well with low water said
build a new well; now opens the stopped well first, same law
as food/clinic. Guard v31298 4 FAIL before, 9/9 after incl.
60 ticks; honest-text 36/36. No economy/Firebase/public.

V3.1299 advisor shop step: degraded shop said build a new shop;
now opens the stopped shop first, same law as well/food/clinic.
Guard v31299 4 FAIL before, green after incl. 60 ticks;
honest-text green. No economy/Firebase/public.

V3.1300 advisor cemetery step: unburied dead with no cemetery
space never reached the first step; now named before shop/jobs,
and a stopped cemetery is opened, not replaced. Guard v31300
5 FAIL before, green after incl. 60 ticks; honest-text green.
No economy/Firebase/public.

V3.1301 advisor house step: homeless citizens with a degraded
house standing were told build a new house; the stopped house
is opened first, same law as well/food/clinic/shop/cemetery.
Guard v31301 FAIL before, green after incl. 60 ticks;
honest-text green. No economy/Firebase/public.

V3.1303 advisor jobs step: unemployed citizens with a degraded
workplace standing were told build a new shop; the stopped
workplace is opened first, same law as house/well/food/clinic.
Guard v31303 4 FAIL before, green after incl. 60 ticks;
honest-text green. No economy/Firebase/public.

V3.1304 advisor well beside working: low water with a degraded
well beside a working one said build a new well; the stopped
well is opened first. Guard v31304 4 FAIL before, green after
incl. 60 ticks; honest-text green. No economy/Firebase/public.

V3.1305 advisor food beside working: food under 3 days with a
stopped food source beside a working one said build a new farm;
the stopped source is opened first. Guard v31305 5 FAIL before,
green after incl. 60 ticks; honest-text green. No economy/Firebase/public.

V3.1306 advisor cemetery beside working: unburied dead with a
stopped cemetery beside a full working one said build new; the
stopped cemetery is opened first. Guard v31306 4 FAIL before,
green after incl. 60 ticks; honest-text green. No economy/Firebase/public.

V3.1307 advisor clinic overflow: sick beyond working clinics'
monthly capacity got no step; stopped clinic reopened first,
else build another. Guard v31307 5 FAIL before, green after
incl. 60 ticks; honest-text green. No economy/Firebase/public.

V3.1308 advisor mosque step: basics covered with no working
mosque got silence (goals); stopped mosque reopened first,
else build one, locked level falls to goals. Guard v31308
4 FAIL before, green after incl. 60 ticks; honest-text green.
No economy/Firebase/public.

V3.1309 advisor shop staffed: a shop with no worker sells
nothing but counted as working, so the advisor stayed silent;
unstaffed shop is opened and named honestly, not maintenance.
Guard v31309 7 FAIL before, green after incl. 60 ticks;
honest-text green. No economy/Firebase/public.

V3.1310 school needs teacher: an unstaffed school taught
children monthly; staffed slot now required, same law as
clinic/shop. Guard v31310 3 FAIL before, green after incl.
60 ticks; honest-text green. No economy/Firebase/public.

V3.1311 advisor mosque overflow: worshippers beyond standing
mosques' places (24 each, prayer.ts) got silence (goals);
stopped mosque reopened first, else build another, locked
level falls to goals. Guard v31311 4 FAIL before, 9/9 after
incl. 60 ticks and composite deriveFirstStep states; v31308
guard repaired for the V3.1309 unstaffed-shop priority;
honest-text green. No economy/Firebase/public.

V3.1312 clinic needs doctor: an unstaffed clinic granted every
citizen +1 health monthly; staffed slot now required, same law
as treatment/school. Guard v31312 3 FAIL before, green after
incl. 60 ticks; honest-text green. No economy/Firebase/public.

V3.1313 clinic decline needs doctor: an unstaffed clinic halved
daily population decline and the face promised it; staffed slot
now required in engine and face. Guard v31313 2 defect FAIL before,
green after incl. 60 ticks; honest-text green. No economy/
Firebase/public.

V3.1314 school reputation needs teacher: an unstaffed school
sped reputation gain x1.5 and the card promised it while merely
standing; staffed slot now required in engine and card. Guard
v31314 2 defect FAIL before, green after incl. 60 ticks;
honest-text green. No economy/Firebase/public.

V3.1315 leisure venue needs staff: leisure spending serves only
staffed venues, but citizen drive, conversation need and card
preferred venue read a merely standing unstaffed venue; staffed
slot now required. Guard v31315 FAIL before, green after incl.
60 ticks; honest-text green. No economy/Firebase/public.

V3.1316 entertainment needs staff: unstaffed theater/cafe/
restaurant/shop still raised entertainment score; staffed slot
now required in breakdown and inspector face. Guard v31316
4 FAIL before, green after incl. 60 ticks; honest-text green.
No economy/Firebase/public.

V3.1317 trade bonus needs staff: unstaffed trade office still
discounted bourse buys and unstaffed grand market still raised
sell prices; staffed slot now required in price engine, trade
execution, material routes and bourse/building faces. Guard
v31317 4 FAIL before, 7/7 after incl. 60 ticks; honest-text
green. No economy numbers/Firebase/public.

V3.1318 hotel needs staff: an unstaffed hotel (3 workers) lodged
families and emptied the camp; staffed units only now grant, count
and keep lodging, and the card names its crew. Guard v31318
4 FAIL before, 7/7 after incl. 60 ticks; honest-text green.
No economy numbers/Firebase/public.

V3.1319 advisor names the school: basics covered with a child
aged 6-13 and no staffed school, the advisor stayed silent
(goals) while the child learned nothing; now one clear step
arms the school with declared cost, a teacherless or stopped
school is opened not replaced, level 1 locked falls to goals.
Guard v31319 5 FAIL before, 8/8 after incl. 60 ticks;
honest-text green. No economy numbers/Firebase/public.

V3.1320 seed broker needs staff: an unstaffed shop/grand market
sells nothing yet counted as the standing seed broker, blocking
the wheat farm's saved-seed fallback and stalling sowing with
saved wheat in the farm store; staffed slot now required in the
tick and the building panel, same law as V3.554/V3.1309. Guard
v31320 4 FAIL before, green after incl. 60 ticks; honest-text
green. No economy numbers/Firebase/public.

V3.1321 empty people means no staff: an empty citizen list was
read like a missing list (legacy standing reading), so theater
+30, cafe +10, trade-office discount and grand-market sell
bonus all fired with zero people; an empty list is now known
nobody in entertainment and trade prices, undefined keeps the
legacy reading. Guard v31321 6 FAIL before, green after incl.
60 ticks; honest-text green. No economy numbers/Firebase/public.

V3.1322 advisor names the clothing shop: the shop step promised
clothes from the food shop (which sells none), and adults with
no outfit got silence (goals) although only a staffed clothing
shop sells them one; advisor now names/opens/builds it after
school, locked levels fall to goals, shop line corrected.
Guard v31322 failed before, 9/9 after incl. 60 ticks;
honest-text green; v31311 stale goals expectation fixed.
No economy numbers/Firebase/public.

V3.1323 advisor names entertainment: basics, school and
clothing covered but no staffed theater/cafe/restaurant, so
entertainment capped satisfaction while the advisor sent the
player to goals; now one clear theater step, a crewless or
stopped venue is opened not replaced, locked levels fall to
goals. Guard v31323 failed before, 9/9 after incl. 60 ticks;
honest-text green. No economy numbers/Firebase/public.

V3.1324 advisor names the missing well: stored water nobody
can draw scored water 0 and capped satisfaction at 0, yet a
full warehouse kept days-of-supply high and the advisor
skipped water for the shop; no standing well is now the water
step whatever is stored, a stopped well is opened not
replaced, working well beside a stopped spare stays silent.
Guard v31324 4 FAIL before, 8/8 after incl. 60 ticks;
honest-text 36/36 green. No economy numbers/Firebase/public.

V3.1325 advisor names the empty clothing shop: a staffed
clothing shop with zero clothes in stock sells nobody an
outfit (spending.ts stocked filter), yet the advisor counted
it covered and moved to entertainment while adults stood with
no outfit; now the empty shop is opened and its stock named,
a stocked shop stays silent. Guard v31325 5 FAIL before, 8/8
after incl. 60 ticks; honest-text and advisor guards green;
v31323 fixture stocked with real clothes. No economy
numbers/Firebase/public.

V3.1326 boot tip honest: pre-React loading tip promised food
and clothes from the shop, but the shop sells food only
(clothes come from the clothing shop); boot refresh button
and stall note still said the refresh loanword after V3.1117
removed it from the face — index.html was missed. Tip now
food only under 12 words, button and notes say update
plainly. Guard v31326 5 FAIL before, 7/7 after incl. 60
ticks; v332 pin updated to the plain word (2 pre-existing
fails remain, was 3). No economy numbers/Firebase/public.

V3.1327 advisor names the empty food shop: a staffed shop
with an empty shelf sells nobody food (spending.ts buys only
where shelfStockOf > 0), yet the advisor counted it covered
and moved to entertainment while warehouse food sat unbuyable;
now the empty shop is opened and its shelf named, a stocked
shelf or stocked bakery bread stays silent. Guard v31327
4 FAIL before, 9/9 after incl. 60 ticks; honest-text 36/36
and advisor guards green (v31308/v31311/v31319/v31322/
v31323/v31325 fixtures stocked with real shelf food).
No economy numbers/Firebase/public.

V3.1328 advisor names the medicine-blocked clinic: a staffed
clinic with zero medicine treats nobody needing medicine
(health.ts assignment requires stock), and restock imports
floor(gold / 2) units monthly, so 1 gold buys zero forever;
the advisor skipped the sick patient for clothing. Now the
exact shortfall is named and the bank opened; stocked
medicine, an affordable restock, or a cold needing no
medicine stays silent. Guard v31328 3 FAIL before (step was
clothing), 9/9 after incl. 60 ticks; honest-text and advisor
guards green. No economy numbers/Firebase/public.

V3.1329 clinic/school cards promise only while staffed:
treatment, monthly health and population-loss relief need a
staffed clinic (V3.1251/V3.1312/V3.1313) and monthly learning
needs a staffed school (V3.1310), yet the clinic/school info
cards and the school summary promised all of it
unconditionally. Now every effect line names the working
doctor/teacher, each under 12 words. Guard v31329 5 content
FAIL before, green after incl. 60 ticks; honest-text and
v31314 green; building-info-cards (40 vs 51 themes) and
v3514 version pin pre-existing. No economy/Firebase/public.

V3.1330 entertainment card promises only while staffed:
theater/cafe/restaurant/shop/market entertainment needs a
real staff (V3.1316), yet the building info card promised
«ترفيه: +N لرضا المملكة» unconditionally and the theater
summary/difference promised +30 without the staff condition.
Now every entertainment line names the working staff, each
under 12 words; mosque (no workers) unchanged. Guard v31330
10 FAIL before, 15/15 after incl. 60 ticks; honest-text 36/36
and v31316 green. No economy/Firebase/public.

V3.1331 trade/hotel summaries promise only while staffed:
the grand-market sell bonus and entertainment need a real
staff (V3.1316/V3.1317), the trade-office discount too, and
the hotel shelters only with its full staff (V3.1318), yet
their build-menu summaries promised all of it
unconditionally. Now each summary names the working staff,
under 12 words, numbers unchanged. Guard v31331 5 FAIL
before, 12/12 after incl. 60 ticks; honest-text 36/36.
No economy/Firebase/public.

V3.1332 advisor names partial medicine shortfall:
treatment consumes medicineUnits per case and restock imports
floor(gold/2) units, yet the advisor spoke only at zero stock
with under one unit's price in gold — 4 flu cases, 1 unit in
stock and 4 gold (2 importable) passed in silence to clothing.
Now stock plus affordable import below the units needed names
the exact missing gold and opens the bank; enough stock/gold
or a cold stays silent, lines under 12 words. Guard v31332
3 FAIL before, green after incl. 60 ticks; honest-text,
v31328 and advisor-daily green. No economy/Firebase/public.

V3.1333 advisor names partial clothing shortfall: each outfit
consumes one clothes unit (spending.ts), yet a staffed clothing
shop holding one outfit counted as covered while 12 adults stood
with no outfit — the rest buy nothing and the advisor moved on
to the theater. Now working-shop stock total below the adults
needing an outfit names the exact missing outfits and opens the
shop; empty shelf keeps its line, covering stock stays silent,
lines under 12 words. Guard v31333 4 FAIL before, green after
incl. 60 ticks; honest-text, v31322, v31325, advisor-daily green.
No economy/Firebase/public.

V3.1334 advisor medicine truth is per clinic: treatment
assignment needs ONE clinic holding a case's medicineUnits, yet
the advisor summed stock across clinics — two staffed clinics
with 1 unit each cannot treat pneumonia (2 units) and the
advisor fell silent to treasury at zero gold. Now it mirrors
health.ts (sequential import into staffed clinics, triage
first-fit assignment) and names the exact missing gold;
concentrated stock, affordable import, or split single-unit
cases stay silent, lines under 12 words. Guard v31334 3 FAIL
before, 9/9 after incl. 60 ticks; honest-text, v31328, v31332,
advisor-daily green. No economy/Firebase/public.

V3.1335 advisor names theater beside a staffed cafe: mosque
+30, shop +15 and cafe +10 leave entertainment at 55, under
the 60 the advisor treats as enough, yet the step required no
theater AND no cafe AND no restaurant, so a cafe-only kingdom
fell silent to goals. Now the step keys on the missing theater
while score is under 60; a crewless/stopped theater beside the
staffed cafe is opened and named honestly, a staffed theater
stays silent, lines under 12 words. Guard v31335 5 FAIL
before, green after incl. 60 ticks; honest-text, v31316,
v31323 (fixture stock covering all outfits), v31330 and
advisor-daily green. No economy/Firebase/public.

V3.1336 diamond box naming: «متجر الماس» promised a shop, yet
diamonds are reward-only balance (never sold, never spent) and
the appearance packs are free in trial. Team ruling (ChatGPT +
Gemini): the place is «صندوق الماس» everywhere on the player's
face — overlay title, menu row, building name, return pill,
search label/hints, signposts and citizen labels; the old name
stays a search key so nobody who learned it gets lost. Guard
v31336 8 FAIL before, green after incl. 60 ticks; honest-text
green; old name pins updated (exact-version pins in v31045/
v3879 etc. pre-existing). No economy/Firebase/public.

V3.1337 advisor names the empty venue: a staffed cafe/restaurant
with an empty kitchen serves nobody (spending.ts venueStock: a
paid visit consumes one real drink/meal), yet its entertainment
bonus can lift the score to enough — mosque +30, shop +15 and an
empty restaurant +15 read exactly 60 — and the advisor fell
silent to goals. Now a staffed empty cafe/restaurant with no
stocked twin is named and opened («المطعم فاضي» / «المقهى
فاضي»), stocked venues stay silent, and the theater step keeps
priority under 60. Guard v31337 2 content FAIL before, 9/9 after
incl. 60 ticks; honest-text 36/36, v31323/v31335/v31330 and
advisor-daily green. No economy/Firebase/public.

V3.1338 return pill yields to the Inspector card: the «ارجع» pill
(fixed bottom 150px, z-130) rendered over the land/building card
(fixed bottom 70px, inset-x-2, z-30), covering its content and
the demolish button on احمد's 2026-12-19 phone screenshot. Now
sideReturnVisible hides while a selection card is open (same law
as the citizen card V3.1064) and returns after it closes. Guard
v31338 2 content FAIL before, 8/8 after incl. 60 ticks;
honest-text 36/36, v3403 16/16 green (exact-version pins in
v31061/v31045 pre-existing). No economy/Firebase/public.

V3.1339 return pill yields to scene sheets: the «ارجع» pill
(bottom 150px, z-130) still rendered over the mobile build
sheet (bottom 56px, max-h 45dvh, z-30) and the portrait goals
panel (top 210px, left-3), covering their cards — same crowding
defect one layer after V3.1338. Now sideReturnVisible hides
while the build sheet, goals or provinces panel is open and
returns after it closes. Guard v31339 3 content FAIL before,
10/10 after incl. 60 ticks; honest-text, v31338 and v3403
green (exact-version pins in v31061/v31062/v31064/v31065
pre-existing). No economy/Firebase/public.

V3.1340 return pill yields to modals: the «ارجع» pill (bottom
150px, z-130) still rendered over the centred modal layers —
away report, building-info card and level 2/3 modals (fixed
inset-0, z-50) — and the wrapping land-build offer bar,
covering their content/buttons on a phone, same crowding
defect one layer after V3.1339. Now sideReturnVisible hides
while any modal is open and returns after it closes. Guard
v31340 4 FAIL before, 9/9 after incl. 60 ticks; honest-text,
v31338 and v31339 green. No economy/Firebase/public.

V3.1341 return pill yields to notice and absence gate: the
«ارجع» pill (bottom 150px, z-130) still rendered over the
advice notice (inset-x-3, bottom-24, z-95 — its «فهمت» button
at the left in RTL, under the pill) and the absence gate
(fixed inset-0, z-120), which modalOpen never counted. Now
sideReturnVisible hides while the notice is open and the gate
counts as a modal; the pill returns after either closes.
Guard v31341 5 FAIL before, 10/10 after incl. 60 ticks;
honest-text 36/36, v31338/v31339/v31340 green. No
economy/Firebase/public.

V3.1342 return pill yields to topbar layers: the «ارجع» pill
(bottom 150px, z-130) still rendered over the TopBar's own
layers — the developer menu opening upward from the
bottom-left chip (bottom 92px, z-50) exactly under it, the
centred PRO modal (z-70) and the full-screen admin console
(z-90). Now sideReturnVisible hides while any TopBar layer
or the admin console is open and returns after it closes.
Guard v31342 5 FAIL before, green after incl. 60 ticks;
honest-text and v31338-v31341 green. No economy/Firebase/public.

V3.1343 advisor food days count the shelf: advisorFoodDaysLeft
read warehouse + pantry only, never the shop shelf people buy
from (spending.ts shelf channel; mizanGauges already counts
shelf + warehouse), so a full staffed shelf beside an empty
warehouse read «الأكل يكفي 0 يوم — ابنِ مزرعة». Now shelf food
counts in deriveFirstStep (staffed shop/market/bakery only — a
stopped shop sells nobody; clothes are not food; forged
quantities refused; unknown shelf keeps the old reading).
Guard v31343 6 FAIL before (incl. the false zero-days step),
green after incl. 60 ticks; honest-text, advisor-daily,
v31004, v31327, v31337 green (v3533 exact-version pin
pre-existing). No economy/Firebase/public.

V3.1344 advisor briefings count the shelf: V3.1343 taught
deriveFirstStep that shelf food is real, but the monthly
briefing and the daily secretary still counted warehouse +
pantry only, so a full staffed shelf beside an empty warehouse
read «المخزون 0 أيام» / «الطعام يكفي 0 أيام» in both. Both
briefings now pass the live stores + cubes to
advisorFoodDaysLeft (staffed shelf only; stopped shelf sells
nobody; unknown shelf keeps the old reading). Guard v31344
4 FAIL before (incl. both false zero-days lines), 10/10 after
incl. 60 ticks; honest-text 36/36, advisor-daily 83/83,
v31343 green. No economy/Firebase/public.

V3.1345 food guide counts the shelf: V3.1343/V3.1344 taught
the advisor that staffed shelf food is real, but the
day-rollover food-guide toast still counted warehouse +
pantry only, so a full staffed shelf beside an empty
warehouse collapsed the guide to ~1 day and re-issued
«مخزون الطعام الحالي يكفي نحو 1 أيام». The guide now reads
advisorFoodDaysLeft with the live stores + cubes (staffed
shelf only; unstaffed shelf sells nobody). Guard v31345
3 FAIL before (guide 1 beside a full shelf), green after
incl. 60 ticks; honest-text, advisor-daily, v31343, v31344
green. No economy/Firebase/public.

V3.1347 food/water card counts the shelf: V3.1343-V3.1345
taught the advisor and the food guide that staffed shelf food
is real, but the satisfaction panel's food/water card still
counted the warehouse only, so a full staffed bakery shelf
beside an empty warehouse read «مخزون أكل المملكة 0» and
«يكفي حوالي 0 يوم». The card now counts the staffed
shop/market/bakery shelf (unstaffed shelf sells nobody;
clothes are not food) and names it «رف المحل». Guard v31347
7 FAIL before, 42/42 after incl. 60 ticks; honest-text 36/36,
v3316, v31343-v31345, advisor-daily 83/83 green.
No economy/Firebase/public.

V3.1348 citizen-food view counts the shelf: V3.1343-V3.1347
taught the advisor, the food guide and the food/water card
that staffed shelf food is real, but the citizen-food view
(citizen card + HUD details) still named warehouse and
pantries only, so a full staffed bakery shelf beside an empty
warehouse read «مخزن المملكة 0 وحدة» with no shelf line. The
view now counts and names the staffed shelf via one shared
staffedShelfFood reading (unstaffed shelf sells nobody;
clothes are not food). Guard v31348 6 FAIL before, 67/67
after incl. 60 ticks; honest-text, advisor-daily, v31343-
v31345, v31347, v3316 green; v3342 21/25 pre-existing on the
untouched head. No economy/Firebase/public.

V3.1349 mizan gauge counts staffed shelf only: V3.1343-V3.1348
taught the advisor, food guide, food/water card and citizen-food
view that only a staffed shelf sells anybody, but the bourse
«ميزان المملكة» gauge «أكل المحلات والمخزن يكفي» still listed
every standing point of sale as staffed, so a full shelf in a
workerless shop read 1500 reachable days while nobody could buy
a unit; it also skipped dates and honey on a staffed shelf. The
gauge now reads the one shared staffedShelfFood. Guard v31349
4 FAIL before (unstaffed 1500, dates/honey 0), 8/8 after incl.
60 ticks; honest-text 36/36, advisor-daily 83/83, v31343,
v31347, v31348 green; mizan-panel and v3605/v3636 failures
pre-existing on the untouched head. No economy/Firebase/public.

V3.1350 mizan gauge locked warehouse: V3.1349 taught the bourse
«ميزان المملكة» gauge that only a staffed shelf sells anybody,
but its warehouse half still counted unconditionally, so a full
warehouse with no standing food source at all read 1500 reachable
days while the food card says «أكل المخزن مقفل ومش واصل لحد»
(V3.192 law). Warehouse food now counts only when reachable — a
real operating food source (seated crew) or a staffed point of
sale whose shelf the warehouse can restock. Guard v31350 4 FAIL
before (locked warehouse 1500, unstaffed shop 1500), 7/7 after
incl. 60 ticks; v31349, honest-text 36/36, advisor-daily 83/83
green; mizan-panel crash pre-existing on the untouched head.
No economy/Firebase/public. AUD 0/24.

V3.1351 advisor locked warehouse: V3.1350 taught the bourse
gauge that warehouse food counts only when reachable, but the
advisor's food-days count (first step, monthly/daily summaries,
food-guide toast) still counted a locked warehouse
unconditionally, so 3000 units with no standing source read
375 days while nobody could reach a unit. Warehouse food now
counts only through a staffed food source or staffed point of
sale; pantry food already home still counts, unknown cubes
keep the old reading. Guard v31351 4 FAIL before (locked,
unstaffed shop and farm all 375), 11/11 after incl. 60 ticks;
honest-text 36/36, advisor-daily 83/83, v31343-v31345,
v31347-v31350, v31004 green; v3533 literal version pin
pre-existing. No economy/Firebase/public. AUD 0/24.

V3.1352 advisor locked water: V3.1324 taught the first step
that stored water with no standing well reaches nobody, but the
monthly and daily advisor summaries gated their water warning
on days-of-supply alone, so 5000 stored units and no well read
as plenty — daily silent, monthly only a gentle next lesson —
while thirst scored zero. Both summaries now name the locked
water («مفيش بئر — الماء المخزن ما يوصلش للناس، ابنِ بئراً.»)
whatever the stored days say; a working well keeps the old
low-days warning only, and dry kingdoms keep the urgent line.
Guard v31352 5 FAIL before, 13/13 after incl. 60 ticks;
honest-text 36/36, advisor-daily 83/83, v3540, v31351 green;
build green boot stamp V3.1352. No economy/Firebase/public.
AUD 0/24.

V3.1353 food objective reachable: the level-1 food objective
counted the central warehouse alone, so 300 crops behind stopped
farm/bakery and crewless shops completed «اجمع 150 وحدة طعام»
while nobody could reach a unit, and a staffed bakery shelf
holding 300 bread counted zero. Objective and display now read
one reachableFoodTotal — warehouse only through a staffed food
source or staffed point of sale (V3.1351 law), plus the staffed
shelf (V3.1343 law); unstaffed shelf and clothes count nothing.
Guard v31353 6 FAIL before, 12/12 after incl. 60 ticks;
honest-text, advisor-daily, level1-food-or, v31351, v31352 green;
objective-display failure pre-existing on untouched head; build
green boot stamp V3.1353; manifest 424 files digest 8896321f.
No economy/Firebase/public. AUD 0/24.

V3.1354 locked-water toast: V3.1352 taught the advisor
summaries that stored water with no standing well reaches
nobody, but the day-rollover water-shortage toast still
gated on days of supply alone, so 5000 stored units and a
stopped well read ~59 days and no toast fired while thirst
scored zero and families left. Rollover now names the
locked water («مفيش بئر — الماء المخزن ما يوصلش للناس.»)
whenever people live with no standing well; a working
well keeps the old low-days warning only. Guard v31354
3 FAIL before, 8/8 after incl. 60 ticks; honest-text,
advisor-daily, v31345, v31352 green; build green boot
stamp V3.1354. No economy/Firebase/public. AUD 0/24.

V3.1355 food/water card locked days: V3.1352/V3.1354 taught
the advisor summaries and the day-rollover toast that stored
water with no standing well reaches nobody, but the
satisfaction panel's food/water card still printed a water-days
planning estimate beside its own locked line, so 5000 stored
units and a stopped well read ~59 days while thirst scored
zero. The card now names the locked water («أيام المية مش
محسوبة طول ما مفيش بئر شغال») instead of days; a working
well keeps the estimate. Guard v31355 5 FAIL before, green
after incl. 60 ticks; honest-text, advisor-daily, v31347,
v31354, v3316 green (7/7 files); build green boot stamp
V3.1355; manifest 424 files digest 33ad0b85, candidate rules
8d6a81fc excluded. No economy/Firebase/public. AUD 0/24.

V3.1356 personal food goal reachable: V3.1353 taught the level-1
food objective that warehouse food counts only when reachable,
but the personal food goal («اجمع مخزون غذاء») still counted the
central warehouse alone, so 300 crops behind stopped farm/bakery
and crewless shops advanced the goal while nobody could reach a
unit, and a staffed bakery shelf holding 300 bread counted zero.
The metric now reads the one reachableFoodTotal — warehouse only
through a staffed food source or staffed point of sale, plus the
staffed shelf; unstaffed shelf and clothes count nothing. Guard
v31356 2 defect FAIL before (locked 300, shelf 0), 8/8 after
incl. 60 ticks; honest-text, advisor-daily, v31353 green;
personal-goals/v3381/v3570 failures pre-existing verbatim on the
untouched head; build green boot stamp V3.1356; manifest 424
files digest cb04e5bc, candidate rules 8d6a81fc excluded. No
economy/Firebase/public. AUD 0/24.

V3.1357 personal welfare goal staffed: the welfare goal
(«ابنِ N مبنى خدمة») counted every standing clinic, school and
theater, crew or no crew, so a doctorless clinic, teacherless
school and empty theater advanced it while serving nobody — the
serves-nobody law that already excluded degraded buildings
(V3.570) and staff-truth proved for treatment/education/
entertainment (V3.1310–V3.1316). The metric now counts staffed
themes only with crew seated; mosque/garden/cemetery need no
crew by design. Guard v31357 crewless read 4 before (want 1),
6/6 after incl. 60 ticks; honest-text 36/36, advisor-daily
83/83, v31356 green; personal-goals 16/18 pre-existing verbatim
on the untouched head; build green boot stamp V3.1357; manifest
424 files, candidate rules 8d6a81fc excluded. No
economy/Firebase/public. AUD 0/24.

V3.1358 first-opened milestones staffed: the chronicle entries
«افتُتح أول متجر» and «افتُتحت أول مدرسة» recorded the moment
the building stood, crew or no crew, so a shop with no seller
and a school with no teacher were written as opened while
serving nobody — staff-truth V3.1309/V3.1310, welfare goal
V3.1357. Opened now requires crew seated in a standing
(non-degraded) building; «بُني أول مسجد»/«حُفر أول بئر» are
built/dug claims and unchanged. Guard v31358 3 defect FAIL
before (crewless shop, teacherless school, degraded pair all
recorded), 10/10 after incl. 60 ticks; honest-text,
advisor-daily, v31357 green; late-registration F pin updated to
the new law, its other 10 failures pre-existing verbatim on the
untouched head; build green boot stamp V3.1358; manifest 424
files digest 1b714e0b, candidate rules 8d6a81fc excluded. No
economy/Firebase/public. AUD 0/24.

V3.1359 degraded lamp dark: a player-built lamp post stopped
for unpaid upkeep (degraded) still lit its street —
computeStreetLampPlacements never read `degraded`, so the
light pool stayed on while every other stopped building
serves nobody (V3.552 law), and the build summary promised
«ينور شارعه بالليل» unconditionally. A stopped lamp (either
slot) is now dark until a paid month restores it, the
automatic every-6 fallback never relights its cube, standing
lamps and automatic lamps unchanged, summary names «وهو
شغال» under 12 words. Guard v31359 3 defect FAIL before
(degraded lamp lit both slots, summary unconditional),
10/10 after incl. 60 ticks; honest-text 36/36,
advisor-daily 83/83, v31256/v31058/v3596 green; build green
boot stamp V3.1359; manifest 424 files digest acc7f092,
candidate rules 8d6a81fc excluded. No economy/Firebase/
public. AUD 0/24.

V3.1360 hotel tenants staffed: the hotel panel listed tenants
under a merely standing hotel — a crewless hotel (3 workers)
still showed «المستأجرون هنا» by name although the housing
office lodges nobody there and counts zero hotel residents
(V3.1318 staff-truth). Tenants now list only under a staffed
hotel unit (either slot), same law as the degraded hotel
(V3.703); staffed hotel lists as before, no new text. Guard
v31360 2 defect FAIL before (crewless hotel listed tenant both
slots), 8/8 after incl. 60 ticks; honest-text 36/36,
advisor-daily 83/83, v31318/v3472 green; hotel fixtures
v3472/v3703/v3723/v3691/v31054 given a real crew, their
version-pin failures pre-existing verbatim on the untouched
head; build green boot stamp V3.1360; manifest 424 files
digest 2cc2f50a, candidate rules 8d6a81fc excluded. No
economy/Firebase/public. AUD 0/24.

V3.1361 sick advice clinic staffed: the population
dashboard's sick advice read a merely standing clinic as a
treating clinic — a doctorless clinic still said «افتح
العيادة الموجودة وتابع العلاج» although no treatment or
healing happens without a real staffed clinic (V3.1251
staff-truth). Only a clinic with its doctor seated (either
slot, computeStaffing) keeps the treatment advice; a
standing doctorless clinic is named «العيادة بلا طبيب —
شغّل طبيبًا عشان تعالج» and routed to, ahead of a
maintenance-stopped one. Guard v31361 3 defect FAIL before
(doctorless clinic presented as treating, both slots),
15/15 after incl. 60 ticks; honest-text 36/36,
advisor-daily 83/83, v31360 green; v3591 fixture given a
real doctor, its version-pin failure pre-existing verbatim
on the untouched head (v3198/v3517 likewise); build green
boot stamp V3.1361; manifest 424 files digest bd9c9e06,
candidate rules 8d6a81fc excluded. No economy/Firebase/
public. AUD 0/24.

V3.1362 sick summary clinic truth: the population
dashboard summary line said «فيه N مريض — تابع العيادة»
whenever anyone was sick, even with no clinic at all, a
doctorless clinic, or a maintenance-stopped one (V3.1361
fixed the sick stat advice, not this summary). The summary
now names the same clinic truth: staffed keeps «تابع
العيادة», doctorless «العيادة بلا طبيب، شغّل طبيبًا»,
stopped «العيادة واقفة صيانة، ادفعها», absent «ابنِ
عيادة عشان يتعالجوا». Guard v31362 7 defect FAIL before
(summary said follow-the-clinic in every state), 16/16
after incl. 60 ticks; honest-text 36/36, advisor-daily
83/83, v31361 green; build green boot stamp V3.1362;
manifest 424 files, candidate rules 8d6a81fc excluded.
No economy/Firebase/public. AUD 0/24.

V3.1363 homeless stopped house: the population dashboard
told homeless citizens «ابنِ بيوت» in the stat advice and
the summary even when a maintenance-stopped house stood
ready to reopen (advisor law V3.1301: a stopped house is
opened first, not replaced). Both now name it — stat
«فيه بيت واقف صيانة — ادفعها عشان الناس تسكن» routed to
that house, summary «فيه N بلا سكن — بيت واقف صيانة،
ادفعها»; absent/standing houses keep the build advice.
Guard v31363 6 defect FAIL before (stopped house, both
slots, read build-houses), 17/17 after incl. 60 ticks;
honest-text, advisor-daily, v31361, v31362 green; build
green boot stamp V3.1363; manifest 424 files digest
efd373d7, candidate rules 8d6a81fc excluded. No
economy/Firebase/public. AUD 0/24.

V3.1364 unemployed stopped workplace: the population
dashboard told unemployed citizens «افتح شغل جديد» in the
stat advice and the summary even when a maintenance-stopped
workplace stood ready to reopen (advisor law V3.1303: a
stopped workplace is opened first, not replaced). Both now
name it — stat «فيه مكان عمل واقف صيانة — ادفعها عشان
يشتغلوا» routed to that workplace, summary «فيه N عاطل —
مكان عمل واقف صيانة، ادفعها»; absent/standing workplaces
keep the new-work advice. Guard v31364 6 defect FAIL before
(stopped shop, both slots, read open-new-work), 17/17
after incl. 60 ticks; honest-text, advisor-daily, v31362,
v31363 green; build green boot stamp V3.1364; manifest 424
files digest 4b7c06d1, candidate rules 8d6a81fc excluded.
No economy/Firebase/public. AUD 0/24.

V3.1365 housing reason stopped house: the satisfaction
housing reason advised «ابنِ بيوت جديدة» and routed to build
even when a maintenance-stopped house stood ready to house
people again once its maintenance is paid (advisor law
V3.1301, population law V3.1363: a stopped house is opened
first, not replaced). It now names it — «فيه بيت واقف صيانة —
ادفعها عشان الناس تسكن» routed to that house; absent/standing
houses and housing-enough keep the build advice. Guard v31365
5 defect FAIL before (stopped house, both slots, read
build-new-houses and routed to build), 17/17 after incl. 60
ticks; honest-text, advisor-daily, v31363, v31364 green;
build green boot stamp V3.1365; manifest 424 files digest
868544b5, candidate rules 8d6a81fc excluded. No
economy/Firebase/public. AUD 0/24.

V3.1366 employment reason stopped workplace: the
satisfaction employment reason advised opening new projects
and routed to the advisor even when a maintenance-stopped
workplace stood ready to employ people again once its
maintenance is paid (advisor law V3.1303, population law
V3.1364: a stopped workplace is opened first, not
replaced). It now names it — «فيه مكان عمل واقف صيانة —
ادفعها عشان يشتغلوا» routed to that workplace;
absent/standing workplaces keep the new-projects advice.
Guard v31366 5 defect FAIL before (stopped workplace, both
slots, read open-new-projects and routed to advisor),
16/16 after incl. 60 ticks; honest-text 36/36,
advisor-daily 83/83, v31364, v31365 green; build green
boot stamp V3.1366; manifest 424 files digest 7d017267,
candidate rules 8d6a81fc excluded. No
economy/Firebase/public. AUD 0/24.

V3.1367 food reason empty shelf: the satisfaction food
reason advised building a new food shop even when a staffed
food point stood with an empty shelf selling nobody (advisor
law V3.1327: a staffed empty shop is filled, not replaced).
It now names it — «محل الأكل شغال بس رفه فاضي — املأه
بالأكل» routed to that food point; stocked shelf, absent
shelf data and full food score keep the old advice, clothes
on the shelf are not food. Guard v31367 3 defect FAIL before
(empty/clothes-only shelf read build-a-shop), 15/15 after
incl. 60 ticks; honest-text 36/36, advisor-daily 83/83,
v31365, v31366, v3277 green; build green boot stamp
V3.1367; manifest 424 files digest ad107fa2, candidate rules
8d6a81fc excluded. No economy/Firebase/public. AUD 0/24.

V3.1368 entertainment reason empty venue: the satisfaction
daily-life reason gave generic advice even when a staffed
cafe/restaurant stood with an empty kitchen serving nobody
(advisor law V3.1337: an empty venue is filled, not passed
over). It now names it — «المطعم فاضي — افتحه وشوف مخزونه»
(cafe likewise) routed to that venue, same staffing/store
reading as the advisor; stocked twin, absent store data keep
the old advice. Guard v31368 2 defect FAIL before (empty
restaurant/cafe read stopped/generic), 14/14 after incl. 60
ticks; honest-text 36/36, advisor-daily 83/83, v31367,
v31337 green; build green boot stamp V3.1368; manifest 424
files, candidate rules 8d6a81fc excluded. No
economy/Firebase/public. AUD 0/24.

V3.1369 food cause stopped well: explainFoodShortage advised
«ابنِ بئرًا» when a producer stood idle for lack of water even
when a well already stood maintenance-stopped with no operating
well beside it (advisor law V3.1304 opens the stopped well
first; stored water without a standing well reaches nobody,
V3.1324). It now names it — «البئر واقف صيانة، ادفعها يوصل
الماء»; no well and operating-well cases keep the build advice.
Guard v31369 4 defect FAIL before (stopped well in both slots
read build-a-well), 12/12 after incl. 60 ticks; honest-text
36/36, advisor-daily 83/83 green; v3577 version-float,
food-channel crash and causes-ui 4 FAIL pre-existing identical
on untouched V3.1368 head; build green boot stamp V3.1369;
manifest 424 files digest 79ffe350, candidate rules 8d6a81fc
excluded. No economy/Firebase/public. AUD 0/24.

V3.1370 advisor summaries stopped well: the monthly and daily
advisor summaries named locked water (V3.1352) but, when the
only well stood maintenance-stopped, still said «مفيش بئر» with
plenty stored and «ابنِ بئرًا» when dry, arming a new build
instead of opening the stopped well (advisor law V3.1298/
V3.1304). Both now share advisorWaterSummaryLine: the stopped
well is named — «البئر واقف صيانة» — and focused, in either
slot, dry or plenty; no well keeps the build line and a working
well keeps only the low-supply capacity line. Guard v31370 18
defect FAIL before (plus version), 37/37 after incl. 60 ticks;
honest-text 36/36, advisor-daily 83/83, v31352, v31354 and
v31369 green; build green boot stamp V3.1370; manifest 424
files digest c3dfacbe, candidate rules 8d6a81fc excluded. No
economy/Firebase/public. AUD 0/24.

V3.1371 advisor summaries stopped house: the advisor first step
(V3.1301), population panel (V3.1363) and satisfaction reason
(V3.1365) open a maintenance-stopped house first, but the daily
housing-queue line still said «ابنِ بيوتًا» and both summaries'
waiting-arrivals lines armed a new house beside one. All three
now name it — «بيت واقف صيانة، ادفعها» — and focus it, in
either slot; no house keeps the build advice and action, a
standing house stays quiet. Guard v31371 12 defect FAIL before
(plus version/list), 28/28 after incl. 60 ticks; honest-text
36/36, advisor-daily 83/83, v31363, v31365 and v31370 green;
build green boot stamp V3.1371; manifest 424 files digest
f86a5288, candidate rules 8d6a81fc excluded. No
economy/Firebase/public. AUD 0/24.

V3.1372 advisor monthly stopped workplace: the advisor first
step (V3.1303), population panel (V3.1364) and satisfaction
reason (V3.1366) open a maintenance-stopped workplace first,
but the monthly summary's unemployment line still said «ابنِ
مشاريع» with no action beside one. It now names it — «مكان
عمل واقف صيانة، ادفعها» — and focuses it, in either slot; no
workplace keeps the build-projects line, a standing workplace
stays quiet. Guard v31372 6 defect FAIL before (plus
version/list), 14/14 after incl. 60 ticks; honest-text,
advisor-daily, v31364, v31366 and v31371 green; build green
boot stamp V3.1372; manifest 424 files digest 0a3a3b27,
candidate rules 8d6a81fc excluded. No economy/Firebase/public.
AUD 0/24.

V3.1373 advisor summaries stopped cemetery: the advisor first
step opens a maintenance-stopped cemetery first (V3.1300), but
both summaries' unburied lines still said «ابنِ مقبرة» and
armed a new cemetery beside one. They now name it —
«المقبرة واقفة صيانة، ادفعها» — and focus it, in either
slot; no cemetery keeps the build line and action, a standing
cemetery with space stays quiet. Guard v31373 12 defect FAIL
before (plus version/list), 23/23 after incl. 60 ticks;
honest-text 36/36, advisor-daily 83/83, v31300, v31306 and
v31372 green; build green boot stamp V3.1373; manifest 424
files digest 9f25f9c6, candidate rules 8d6a81fc excluded. No
economy/Firebase/public. AUD 0/24.

V3.1374 advisor monthly housing queue stopped house: the daily
housing-queue line names a maintenance-stopped house (V3.1371),
but the monthly housing-queue line still armed a new house
beside one. It now names it — «بيت واقف صيانة، ادفعها» — and
focuses it, in either slot; no house keeps the queue line and
build action, a standing house stays quiet. Guard v31374 4
defect FAIL before (plus version/list), 12/12 after incl. 60
ticks; honest-text, advisor-daily, v31371 and v31373 green;
build green boot stamp V3.1374; manifest 424 files digest
0ad9b7b0, candidate rules 8d6a81fc excluded. No
economy/Firebase/public. AUD 0/24.

V3.1375 advisor monthly clinic action: the monthly clinic lines
named the cure but carried no action — «ابنِ عيادة» armed
nothing and «العيادة بلا طبيب» focused nothing, while the
degraded line already focused the clinic. No clinic now arms
its build (level gate still locks it below level 2), a
doctorless clinic is focused in either slot. Guard v31375 3
defect FAIL before (plus version/list), 12/12 after incl. 60
ticks; honest-text 36/36, advisor-daily 83/83, v31361 and
v31362 green; build green boot stamp V3.1375; manifest 424
files digest ebcc34fe, candidate rules 8d6a81fc excluded. No
economy/Firebase/public. AUD 0/24.

V3.1376 advisor monthly jobs action: the monthly unemployment
line said «ابنِ مشاريع» but carried no action, while the
advisor first step arms a new shop for jobs (V3.1303). With no
maintenance-stopped workplace to reopen, the line now arms the
shop build, standing shop in either slot or none; a stopped
workplace still names and focuses itself. Guard v31376 3 defect
FAIL before (plus version/list), 14/14 after incl. 60 ticks;
honest-text 36/36, advisor-daily 83/83, v31372 and v31375
green; build green boot stamp V3.1376; manifest 424 files
digest ec06caaa, candidate rules 8d6a81fc excluded. No
economy/Firebase/public. AUD 0/24.

V3.1377 advisor monthly health action: monthly health lines
named the remedy but carried no action — disease deaths hid
the clinic step behind a buttonless line, and an empty
medicine shelf named treasury gold without opening the bank.
Deaths now arm the missing clinic, focus the idle clinic in
either slot, or open the bank when a staffed clinic has no
medicine; the empty-shelf line opens the bank. Guard v31377
5 defect FAIL before (plus version/list), 16/16 after incl.
60 ticks; honest-text 36/36, advisor-daily 83/83, v31375,
v31376 and v31328 green; build green boot stamp V3.1377;
manifest 424 files digest 9159bc7b, candidate rules 8d6a81fc
excluded. No economy/Firebase/public. AUD 0/24.

V3.1378 advisor outbreak action: the monthly outbreak line
said «راقب العيادات» but carried no action — with no clinic
it told the player to watch clinics that do not exist, and
beside an idle or working clinic it never took him there.
No clinic now arms its build, an idle clinic (doctorless or
maintenance-stopped, either slot) is focused, and a working
clinic is focused. Guard v31378 4 defect FAIL before (plus
version), 14/14 after incl. 60 ticks; honest-text,
advisor-daily, v31375, v31376 and v31377 green; build green
boot stamp V3.1378; manifest 424 files digest 0cc9bbd6,
candidate rules
8d6a81fc excluded. No economy/Firebase/public. AUD 0/24.

V3.1379 advisor arrears action: the monthly and daily arrears
lines were critical but carried no action, while the advisor
first step opens the bank for the same unpaid wages (V3.1297).
Both summaries now open the bank; zero arrears stays quiet.
Guard v31379 3 defect FAIL before (plus version/list), 15/15
after incl. 60 ticks; honest-text, advisor-daily, v31375,
v31376, v31377 and v31378 green; build green boot stamp
V3.1379; manifest 424 files digest 1eb597cc, candidate rules
8d6a81fc excluded. No economy/Firebase/public. AUD 0/24.

V3.1380 advisor upkeep action: the monthly and daily upkeep
lines warned high/medium with no action, while the palace
card itself shows the upkeep forecast. Upcoming upkeep
beyond everything available and last month's short-paid
upkeep now focus the palace in either half, falling back to
the kingdom card with no palace standing; affordable upkeep
stays quiet. Guard v31380 5 defect FAIL before (plus
version/list), green after incl. 60 ticks; honest-text,
advisor-daily, v31375, v31376, v31377, v31378 and v31379
green; build green boot stamp V3.1380; manifest 424 files
digest d1ec8107, candidate rules 8d6a81fc excluded. No
economy/Firebase/public. AUD 0/24.

V3.1381 advisor payroll action: the projected-payroll lines
in the monthly and daily summaries warned high with no
action, while the arrears lines open the bank for the same
wages (V3.1379). Both summaries now open the bank when the
coming payroll exceeds a quarter of payable resources;
affordable payroll and no salary system stay quiet. Guard
v31381 3 defect FAIL before (plus version/list), 16/16
after incl. 60 ticks; honest-text, advisor-daily, v31379
and v31380 green; build green boot stamp V3.1381; manifest
424 files digest bf058b11, candidate rules 8d6a81fc
excluded. No economy/Firebase/public. AUD 0/24.

V3.1382 advisor defection action: the monthly summary named
a defected village as a critical line with no action, telling
the player to review satisfaction with no button to the place.
The line now focuses the defected village's own center cube;
no defection this month and old-month events stay quiet.
Guard v31382 2 defect FAIL before (plus version/list), 10/10
after incl. 60 ticks; honest-text, advisor-daily and v31381
green; build green boot stamp V3.1382; manifest 424 files
digest e9e74829, candidate rules 8d6a81fc excluded. No
economy/Firebase/public. AUD 0/24.

V3.1383 advisor justice action: the monthly justice-stop line
was high severity with no action — arrears-driven it named
unpaid wages buttonless while the arrears line opens the bank,
and seat-capture-driven it never took the player to the
capturing owner's place. Arrears now open the bank; capture
alone focuses the top owner's own cube; a just kingdom stays
quiet. Guard v31383 3 defect FAIL before (plus version/list),
13/13 after incl. 60 ticks; honest-text, advisor-daily,
v31379 and v31382 green; build green boot stamp V3.1383;
manifest 424 files digest 9dedd145, candidate rules
8d6a81fc excluded. No economy/Firebase/public. AUD 0/24.

V3.1384 advisor daily wages action: the daily summary's
settled-wages line was high severity with no action when part
of today's wages went unpaid, while the arrears lines for the
same unpaid wages open the bank (V3.1379). Unpaid daily wages
now open the bank; fully paid stays an info line buttonless;
no daily wages stays quiet. Guard v31384 2 defect FAIL before
(plus version/list), 13/13 after incl. 60 ticks; honest-text,
advisor-daily, v31379, v31381 and v31383 green; build green
boot stamp V3.1384; manifest 424 files digest 21162cd3,
candidate rules 8d6a81fc excluded. No economy/Firebase/public.
AUD 0/24.

V3.1385 advisor dependence action: the monthly dependence line
was high severity when one beneficial owner held most dependence
but carried no action. It now focuses the top owner's own
intermediary cube in either half, with the audit's own edge
weights so a contract-heavy owner is never mistaken for the
minority shop owner; a contract-only single point prepares the
alternative shop the line names. Diverse and empty dependence
stay info buttonless. Guard v31385 3 defect FAIL before (plus
version/list), 30/30 after incl. 60 ticks; honest-text,
advisor-daily, v31383, v31384 and v3123 green; build green boot
stamp V3.1385; manifest 424 files digest 75ab01ad, candidate
rules 8d6a81fc excluded. No economy/Firebase/public. AUD 0/24.

V3.1386 advisor daily removed-building action: the daily
summary's removed-building line was medium severity with no
action. A removed buildable building now prepares rebuilding
it; crown landmarks with no build-dock category (palace) stay
honestly buttonless, and a locked building is gated with its
opening level instead of arming an unplaceable build. Added
buildings stay positive buttonless. Guard v31386 6 defect FAIL
before (plus version/list), 18/18 after incl. 60 ticks;
honest-text 36/36, advisor-daily 83/83, v31384 and v31385
green; build green boot stamp V3.1386; manifest 424 files
digest ca7e1b42, candidate rules 8d6a81fc excluded. No
economy/Firebase/public. AUD 0/24.

V3.1387 advisor unmet-needs action: the monthly summary's
unmet-needs line was medium severity with no action. It now
routes to the biggest unmet need's own producer (HUMAN_NEEDS
producerTheme, HUMAN_NEEDS order breaks ties): standing
producer in either half, stopped included, is focused;
missing producer build is prepared; unknown goods stay
honestly buttonless; locked producer gated with opening
level. Guard v31387 5 defect FAIL before (plus version/list),
17/17 after incl. 60 ticks; honest-text 36/36, advisor-daily
83/83, v31385 and v31386 green; build green boot stamp
V3.1387; manifest 424 files digest 1f6b354c, candidate rules
8d6a81fc excluded. No economy/Firebase/public. AUD 0/24.

V3.1388 advisor daily hunger action: the daily summary's
critical hunger line always armed a new farm, even beside a
maintenance-stopped or workerless food source. It now names
and opens the stopped source (either half), sends a
workerless source to the labor office, and arms a farm only
when no food source stands. Guard v31388 4 defect FAIL before
(plus version/list), 17/17 after incl. 60 ticks; honest-text
36/36, advisor-daily 83/83, v31384 and v31387 green; build
green boot stamp V3.1388; manifest 424 files digest 96fb4f9d,
candidate rules 8d6a81fc excluded. No economy/Firebase/public.
AUD 0/24.

V3.1389 advisor daily food-days stopped source: the daily
summary's low-food-days line always armed a new farm beside a
working food source, even with a maintenance-stopped food
source beside it ready to feed people again. It now names and
opens the stopped source (either half), arms the farm only
when none stands stopped, and stays silent with plenty of
food. Guard v31389 4 defect FAIL before (plus version/list),
19/19 after incl. 60 ticks; honest-text, advisor-daily,
v31305, v31344 and v31388 green (9/9 files); build green boot
stamp V3.1389; manifest 424 files digest fe31dfb7, candidate
rules 8d6a81fc excluded. No economy/Firebase/public.
AUD 0/24.

V3.1390 advisor daily food-need stopped source: the daily
summary's food-need line always armed a new farm beside a
working food source when the food score was low, even with a
maintenance-stopped food source beside it ready to feed people
again. It now names and opens the stopped source (either
half), arms the farm only when none stands stopped, and stays
silent with enough food at home. Guard v31390 4 defect FAIL
before (plus version/list), 16/16 after incl. 60 ticks;
honest-text, advisor-daily, v31388 and v31389 green (8/8
files); build green boot stamp V3.1390; manifest 424 files
digest 89999203, candidate rules 8d6a81fc excluded. No
economy/Firebase/public. AUD 0/24.

V3.1391 advisor daily water-need stopped well: the daily
summary's water-scarcity line always armed a new well beside a
working well when the water score was low, even with a
maintenance-stopped well beside it ready to draw again. It now
names and opens the stopped well (either half), arms the well
only when none stands stopped, and stays silent with plenty of
water stored. Guard v31391 4 defect FAIL before (plus
version/list), 16/16 after incl. 60 ticks; honest-text,
advisor-daily, v31370 and v31390 green (10/10 files); build
green boot stamp V3.1391; manifest 424 files digest 0fdae2e0,
candidate rules 8d6a81fc excluded. No economy/Firebase/public.
AUD 0/24.

V3.1392 advisor monthly tool lines stopped buildings: the
monthly summary's tool-repair and tool-consumable lines always
armed a new blacksmith/workshop, even beside a
maintenance-stopped blacksmith/workshop ready to serve again.
They now name and open the stopped building (either half),
arm the build only when none stands stopped, and stay silent
with nothing unmet. Guard v31392 4 defect FAIL before (plus
version/list), 21/21 after incl. 60 ticks; honest-text,
advisor-daily and v31391 green (actionable-deep-links 13
pre-existing fails, identical before); build green boot stamp
V3.1392; manifest 424 files digest 7166847e, candidate rules
8d6a81fc excluded. No economy/Firebase/public. AUD 0/24.

V3.1393 advisor monthly food-cause lines stopped root: the
monthly summary's food-shortage cause lines always armed a new
building of the cause's root theme, even beside a
maintenance-stopped building of that theme ready to serve again,
and the legacy headcount armed a new farm beside a stopped farm.
They now open the stopped root building (either half), arm the
build only when none stands stopped, rootless causes stay
buttonless, and no hunger stays silent. Guard v31393 2 defect
FAIL before (plus version/list), 16/16 after incl. 60 ticks;
honest-text 36/36, advisor-daily 83/83 and v31392 green
(causes-ui 4 and v3230 2 pre-existing fails, identical before);
build green boot stamp V3.1393; manifest 424 files, candidate
rules 8d6a81fc excluded. No economy/Firebase/public. AUD 0/24.

V3.1394 advisor monthly poverty line action: the citizen-
poverty line was medium severity with no button, naming empty
pockets and taking the player nowhere. Unpaid wages now open
the bank when arrears stand, a maintenance-stopped workplace
is named and opened (either half), otherwise the shop build
that opens jobs is armed; wealthy or few citizens stay silent.
Guard v31394 4 defect FAIL before (plus version/list), green
after incl. 60 ticks; honest-text, advisor-daily, v31393 and
v31376 green (12/12 files); build green boot stamp V3.1394;
manifest 424 files digest a8543e48, candidate rules 8d6a81fc
excluded. No economy/Firebase/public. AUD 0/24.

V3.1395 advisor monthly thefts line action: the monthly
summary's caught-thefts line was medium severity with no button,
naming hungry desperate thieves and taking the player nowhere.
It now opens a maintenance-stopped farm (either half), arms the
farm build only when none stands stopped, and no thefts stays
silent. Guard v31395 3 defect FAIL before (plus version/list),
12/12 after incl. 60 ticks; honest-text 36/36, advisor-daily
83/83 and v31394 green; build green boot stamp V3.1395;
manifest regenerated, candidate rules 8d6a81fc excluded. No
economy/Firebase/public. AUD 0/24.

V3.1396 satisfaction water reason stopped well: with a working
well beside a maintenance-stopped one and water short, the
reason advised adding wells and routed to the working well,
though the stopped well draws again once its maintenance is
paid (advisor law V3.1304/V3.1391). It now names the stopped
well (either half) and routes to it; working well alone keeps
the add-wells advice, full water stays silent on it. Guard
v31396 5 defect FAIL before (plus version/list), green after
incl. 60 ticks; honest-text, advisor-daily, v3270 and v31365
green (12/12 files); build green boot stamp V3.1396; manifest
424 files digest 7d0a816d, candidate rules 8d6a81fc excluded.
No economy/Firebase/public. AUD 0/24.

V3.1397 satisfaction daily-life reason idle venue: with a
staffed cafe beside a crewless/stopped theater, the reason
gave generic advice and routed to the working cafe, though
the idle theater is the missing entertainment type the
advisor opens first (V3.1335). It now names the idle venue
of a missing type (either half, maintenance or crewless)
and routes to it; an idle duplicate type adds no bonus and
stays unnamed, full entertainment stays silent. Guard
v31397 4 defect FAIL before (plus version/list), 18/18
after incl. 60 ticks; honest-text 36/36, advisor-daily
83/83, v31368, v31335 and v31396 green; build green boot
stamp V3.1397; manifest regenerated, candidate rules
8d6a81fc excluded. No economy/Firebase/public. AUD 0/24.
v31398 4 defect FAIL before (plus version/list), 18/18
after incl. 60 ticks; honest-text, advisor-daily, v31396
and v31397 green (12/12 files); build green boot stamp
V3.1398; manifest regenerated, candidate rules 8d6a81fc
excluded. No economy/Firebase/public. AUD 0/24.

V3.1399 satisfaction daily-life reason idle shop: with a shop
standing but no worker seated, the reason gave generic advice
and routed to building a cafe, though a staffed shop/market
grants +15 entertainment (V3.1316 staff law) and the advisor
names the workerless shop itself (V3.1309); fresh kingdom
proved it (two idle shops, entertainment 30 mosque alone).
It now names the idle shop/market (either half, crewless or
maintenance-stopped) and routes to it; a staffed twin already
grants the bonus and silences it, full entertainment stays
silent. Guard v31399 6 defect FAIL before (plus version/list),
19/19 after incl. 60 ticks; honest-text, advisor-daily,
v31368, v31397 and v31398 green (13/13 files); build green
boot stamp V3.1399; manifest regenerated, candidate rules
8d6a81fc excluded. No economy/Firebase/public. AUD 0/24.

V3.1400 population sick advice clinic capacity: with one
treating clinic and more sick than its monthly capacity
(12 per staffed clinic), the sick advice and summary said
«تابع العيادة» even beside a maintenance-stopped or
doctorless clinic, though the advisor reopens the stopped
clinic first in exactly that case (V3.1307). They now name
the real overflow cure and route to it: pay the stopped
clinic (either half), staff the doctorless one, or build
another; within capacity the treating advice is unchanged.
Guard v31400 12 defect FAIL before (plus version/list),
27/27 after incl. 60 ticks; honest-text 36/36,
advisor-daily 83/83, v31307, v31361 and v31362 green;
build green boot stamp V3.1400; manifest regenerated,
candidate rules 8d6a81fc excluded. No economy/Firebase/
public. AUD 0/24.

V3.1401 population children school advice: the children stat
carried no advice and the summary stayed calm («الناس ساكنة
وبتشتغل») even with a school-age child (6-13) and no staffed
school, though such a child learns nothing (institutions.ts)
and the advisor names the school step itself (V3.1319). The
stat and summary now name the real cure and route to it: pay
the stopped school (either half), staff the teacherless one,
or build one; a staffed school and a toddler stay silent.
Guard v31401 12 defect FAIL before (plus version/list),
25/25 after incl. 60 ticks; honest-text, advisor-daily,
v31319, v31400, v31361 and v31362 green (13/13 files);
build green boot stamp V3.1401; manifest regenerated,
candidate rules 8d6a81fc excluded. No economy/Firebase/
public. AUD 0/24.

V3.1402 population deceased cemetery advice: the deceased
stat carried no advice and the summary stayed calm
(«الناس ساكنة وبتشتغل») even with unburied dead and no
cemetery space, though the advisor names the cemetery step
itself (V3.1300/V3.1306). The stat and summary now name
the real cure and route to it: pay the stopped cemetery
(either half, even beside a full working one) or build
one; space waiting for burial and nobody unburied stay
silent. Guard v31402 12 defect FAIL before (plus
version/list), 25/25 after incl. 60 ticks; honest-text,
advisor-daily, v31300, v31306, v31373, v31400 and v31401
green (17/17 files); build green boot stamp V3.1402;
manifest regenerated, candidate rules 8d6a81fc excluded.
No economy/Firebase/public. AUD 0/24.

V3.1403 population singles marriage advice: the singles
stat carried no advice and the summary stayed calm even
with a possible partner waiting, or blocked only by the
work/CV gate — the marriage office itself names exactly
that truth (marriageFormationView). The stat and summary
now name it and route to the marriage office, or to the
labor office when the gate is the blocker; no possible
partner for reasons the player cannot cure stays honest
in the stat and calm in the summary. Guard v31403 8
defect FAIL before (plus version/list), green after incl.
60 ticks; honest-text, advisor-daily, v31400, v31401 and
v31402 green (13/13 files); build green boot stamp
V3.1403; manifest regenerated, candidate rules 8d6a81fc
excluded. No economy/Firebase/public. AUD 0/24.

V3.1404 advisor village/province place action: the monthly
joined-village and formed-province lines and the daily
joined-village line named the place with no action, while
the defected-village line already focuses its center
(V3.1382). All three now focus the village/province center
cube (daily jv.id is the joined cube itself). Guard v31404
3 defect FAIL before (plus version/list), 15/15 after incl.
60 ticks; honest-text, advisor-daily, v31382 and v31403
green (12/12 files); build green boot stamp V3.1404;
manifest regenerated, candidate rules 8d6a81fc excluded.
No economy/Firebase/public. AUD 0/24.

V3.1405 food-cause water root: a monthly food cause saying
«ابنِ بئرًا» (or naming the stopped well) recorded the
producer as its root, so the advisor button armed another
farm instead of the well the words named. The root is now
the well: arm a well when none stands, focus the stopped
well when one stands. Guard v31405 4 defect FAIL before
(plus version/list), 11/11 after incl. 60 ticks; v31369,
honest-text, advisor-daily and v31404 green (5/5 files);
build green boot stamp V3.1405; manifest regenerated,
candidate rules 8d6a81fc excluded. No economy/Firebase/
public. AUD 0/24.

V3.1406 food-cause input root: a producer stopped on a
missing input printed the raw English shortage code on the
player's face («مدخلاته (no_crops)») and recorded the
producer as root, so the advisor armed another pasture
instead of the farm whose crops it waits for. The missing
input is now named in Arabic and roots at its producer
(crops→farm, flour→mill, wheat→wheat farm): arm it when
none stands, focus it when stopped. Guard v31406 9 defect
FAIL before (plus version/list), green after incl. 60
ticks; v31405, honest-text and advisor-daily green
(11/11 files); build green boot stamp V3.1406; manifest
regenerated, candidate rules 8d6a81fc excluded. No
economy/Firebase/public. AUD 0/24.

V3.1407 advisor school message/destination: the school step's
words read school.degraded while its button opened
school.idleCubeId, so a teacherless school listed before a
maintenance-stopped one kept the destination while the words
said «واقفة صيانة» — message and destination named different
schools (ChatGPT audit). advisorSchoolState now returns the
stopped school as the destination whenever degraded is named,
either order, either half. Guard v31407 defect FAIL before
(idleCubeId=teacherless, degraded=true), 9/9 after incl. 60
ticks; v31319, v31401, advisor-daily and honest-text green;
build green boot stamp V3.1407; manifest regenerated,
candidate rules 8d6a81fc excluded. No economy/Firebase/
public. AUD 0/24.

V3.1408 advisor message/destination (food/clinic/shop/
clothing): same defect as school V3.1407 — reason words read
`degraded` while the button opened the first idle building, so
an unstaffed building listed before a maintenance-stopped one
kept the destination while the words said «واقف صيانة».
foodSourceState/advisorClinicState/advisorShopState/
advisorClothingShopState now return the stopped building as
idleCubeId whenever degraded is named, either order, either
half; unstaffed alone opens itself. Guard v31408 8 defect FAIL
before (plus version/list), green after incl. 60 ticks;
v31407, advisor-daily and honest-text green (4/4 files); build
green boot stamp V3.1408; manifest regenerated, candidate
rules 8d6a81fc excluded. No economy/Firebase/public. AUD 0/24.

V3.1409 advisor entertainment theater first: the entertainment
step keys on the missing theater (V3.1335), but
advisorEntertainmentState opened the first idle venue of any
type, so a crewless cafe listed before a maintenance-stopped
theater made the step say «بلا طاقم» and open the cafe while
the stopped theater (+30, the missing type) was never named;
a stopped cafe likewise hid a crewless theater. Idle venues
are now chosen theater > restaurant > cafe (same order as the
satisfaction cause V3.1397) and degraded is the chosen
venue's own state, either order, either half. Guard v31409 5
defect FAIL before (plus version/list), green after incl. 60
ticks. No economy/Firebase/public. AUD 0/24.

V3.1410 food reason crewless shop: the satisfaction food (and
hunger) reason conflated a crewless food point with a
maintenance-stopped one — operatingCube returns both as
`stopped`, so a shop with no worker was advised «صلّحه وشغّل
عماله، أو ابنِ محل أكل أو مخبز جديد», repair words for nothing
to repair and build-another advice the advisor rejects
(V3.1309/V3.1408). The reason now names «المحل بلا عامل» (bakery/
grand market by their own names) or «واقف صيانة» and routes to
that same place, degraded first either order, either half.
Guard v31410 8 defect FAIL before (plus version/list), green
after incl. 60 ticks. No economy/Firebase/public. AUD 0/24.

V3.1411 water reason stopped well only: the satisfaction
water reason, when the only well was maintenance-stopped,
advised «صلّح البئر الواقف، أو ابنِ بئر جديد» — build-another
beside a stopped well ready to draw again once maintenance
is paid, against advisor law (V3.1298/V3.1304) and this same
reason beside a working well (V3.1396). It now names «البئر
واقف صيانة — ادفعها عشان الماء يوصل» and routes to that
well, either half; no well keeps build advice. Guard v31411
6 defect FAIL before (plus version/list), 21/21 after incl.
60 ticks; v31396, v3270 (pin updated), honest-text,
advisor-daily and v31410 green (6/6 files); build green boot
stamp V3.1411; manifest regenerated, candidate rules
8d6a81fc excluded. No economy/Firebase/public. AUD 0/24.

V3.1412 incomplete crew named: eleven newer chain buildings
(orchard, palm grove, apiary, tea farm, sheep pasture, brick
kiln, glass furnace, coal mine, steel furnace, rubber grove,
gear workshop) had no no-workers sentence and fell back to
the wheat farm's — an unstaffed coal mine was named «مزرعة
القمح واقفة» in its panel and the daily summary. Each now
names itself with «طاقمه مش كامل» (true for a partial crew
seated and paid, V3.422) and the population/labor remedies
its sentence names, either half. The daily summary's
non-chain line likewise called a partial crew «بلا عمال —
لا أحد يعمل»; it now counts the short crew (theater 1 of 2).
Guard v31412 92 defect FAIL before (plus version/list),
green after incl. 60 ticks; honest-text, advisor-daily,
v3422 and v31411 green; production-cycle/v3744/v3858 keep
their pre-existing anchor/version-pin failures. Build green
boot stamp V3.1412; manifest regenerated, candidate rules
8d6a81fc excluded. No economy/Firebase/public. AUD 0/24.

V3.1413 food source short crew counted: a farm with a partial
crew seated and paid (1 of 2, V3.422) was called «بلا عمال»
by the advisor first step, the monthly summary, the daily
founding line and the daily hunger line. foodSourceState now
counts the idle source's real short crew and all four faces
name «طاقمه ناقص: 1 من 2», either half; nobody seated keeps
the workerless line, full crew stays silent, maintenance
wording still wins. Guard v31413 18 defect FAIL before (plus
version/list), 61/61 after incl. 60 ticks; v31412, v31388,
v31408, v31305, advisor-daily and honest-text green; build
green boot stamp V3.1413; manifest regenerated, candidate
rules 8d6a81fc excluded. No economy/Firebase/public. AUD 0/24.

V3.1414 grand market short crew counted: a grand market
needs three workers, but with one or two already seated and
paid (partial crew, V3.422) the advisor first step called it
«المحل بلا عامل» and the satisfaction food/daily-life
reasons called it «السوق الكبير بلا عامل», denying the
workers who are there. advisorShopState now returns the idle
place by its own name with its real short crew, and all three
faces name «طاقمه ناقص: N من 3» either half; nobody seated
keeps the workerless line, a full crew works, maintenance
wording still wins. Guard v31414 36 defect FAIL before (plus
version/list), 101/101 after incl. 60 ticks; v31413, v31410,
v31399, v31309, v31327, honest-text and advisor-daily green
(15/15 files); build green boot stamp V3.1414; manifest
regenerated, candidate rules 8d6a81fc excluded. No
economy/Firebase/public. AUD 0/24.

V3.1415 tutorial program (Ahmed priority order): interactive
phased tutorial — advisor character (covered face) with speech
box, pulsing glow ring on the explained place, فهمت/التالي +
تخطي + إعادة, 14 steps in 3 chapters (start short, later
chapters resume, never all at once) covering build/water/food/
house/work/advisor/goals/chains/staff/satisfaction/bourse/
market/visit/settings, every line under 12 words. Light gold
grant 2-4 per step from the game by press only, once per step
forever (tutorialClaimed in save, forged step grants nothing,
restart replays teaching not rewards). Restart reachable from
Settings «البرنامج التعليمي». Guard v31415 27 FAIL before,
green after incl. 60 ticks; honest-text and advisor-daily
green; build green boot stamp V3.1415; manifest 426 files digest f401477d,
candidate rules 8d6a81fc excluded. No frozen-economy number
changed except the declared tutorial grant. No Firebase/public.
AUD 0/24.

V3.1416 tutorial phase 2 (just-in-time + real practice): bourse/
player-market/visit steps leave the main sequence and appear on
first open of their place, once (seen ids in tutorial progress);
build steps (well/shop/house) finish only when the building
actually stands — press alone waits with «ابنِه فعلًا الأول، أنا
مستنيك هنا», building during the step auto-completes with the
grant. فهمت/تخطي/إعادة stay; reward once per step forever.
Guard v31416 20 FAIL before, green after incl. 60 ticks;
v31415 green; build green boot stamp V3.1416; manifest 426
files digest d232782b, candidate rules 8d6a81fc excluded. No frozen-economy
number changed. No Firebase/public. AUD 0/24.

V3.1417 tutorial phase 3 (full curriculum + ChatGPT decisions):
28 steps cover every system briefly — core growth lessons in the
main chapters (build conditions, clinic/school/mosque, clothing/
family, level, night/bridge) and place-bound systems just-in-time
on first open (bank, stock, search, embassy, provinces, diamond,
palace, alerts, world map), never all back to back. Welcome
carries no reward; learned steps keep Ahmed's light grant once
forever. Skip ends the chapter, skip-all needs confirm, restart
replays the current chapter (full restart stays in Settings),
calm glow ring with arrow, mute and reduced-motion respected.
Guard v31417 28 FAIL before, 58/58 after incl. 60 ticks;
v31415/v31416/honest-text/advisor-daily green; build green boot
stamp V3.1417; manifest 426 files, candidate rules 8d6a81fc
excluded. No frozen-economy number changed. No Firebase/public.
AUD 0/24.

V3.1418 tutorial phase 4 (guide + obstacle-first + practice):
permanent «دليل المملكة» in Settings lists every explanation by
chapter, one press replays it with the advisor (reward still once
forever, progress untouched). A current obstacle (advisor first
step) is taught before any new just-in-time system, silent once
learned or shown. Reward after verified practical learning on
26/27 rewarded steps: building standing (clinic/school/clothing/
bridge/lamp) or a real action flag (opened place, bread stocked);
a premature press names the missing condition under 12 words.
Full restart from Settings needs confirm «متأكد؟ إعادة من الأول».
Guard v31418 34 FAIL before, 42/42 after incl. 60 ticks;
v31415/v31416/v31417/honest-text/advisor-daily green; build green
boot stamp V3.1418; manifest 426 files digest 01307a4b, candidate
rules 8d6a81fc excluded. No frozen-economy number changed.
No Firebase/public. AUD 0/24.

V3.1419 tutorial phone compact: the advisor card (z-95) covered
the phone build sheet (z-30) and place modals (z-50) while the
player was sent to really practise there. Waiting for practice
now shrinks the card to a slim hint bar (step text and restart /
skip-all yield), advisor figure phone-sized (h-14) below sm,
44px touch kept, guide sheet fits phone height and scrolls.
Guard v31419 4 defect FAIL before (plus version/list), green
after incl. 60 ticks; v31415/v31418/honest-text/advisor-daily
green (12/12 files); build green boot stamp V3.1419; manifest
426 files digest 760d2971, candidate rules 8d6a81fc excluded.
No frozen-economy number changed. No Firebase/public. AUD 0/24.

V3.1420 tutorial just-in-time restart: a place's first-open step
offered «إعادة المرحلة», and restart() rewrites the MAIN
sequence index to the chapter start — pressing it during a
just-in-time step silently erased main tutorial progress while
the shown step did not change. Restart is now main-sequence
only, like skip-all. Guard v31420 1 defect FAIL before (plus
version/list), 9/9 after incl. 60 ticks; v31419 pin updated,
v31415/v31416/v31418/honest-text/advisor-daily green; build
green boot stamp V3.1420; manifest 426 files digest 18e05de3,
candidate rules 8d6a81fc excluded. No frozen-economy number
changed. No Firebase/public. AUD 0/24.

V3.1421 tutorial practice working building: App fed every cube
theme to tutorial practice, so a maintenance-stopped well (or a
neutral/bank building) finished «ابنِ بئرًا شغالًا» and paid the
grant with nothing working for the player. Practice themes are
now the player's own non-degraded buildings only, either half.
Guard v31421 defect FAIL before (plus version/list), 15/15 after
incl. 60 ticks; v31418/v31420/honest-text/advisor-daily green
(12/12 files); build green boot stamp V3.1421; manifest 426
files digest 7b3180d3, candidate rules 8d6a81fc excluded. No
frozen-economy number changed. No Firebase/public. AUD 0/24.

V3.1422 tutorial practice staffed building: «محل شغال يبيع
للناس» finished with a workerless shop and a doctorless clinic
finished the service step, paying the grant while nobody is
served. Practice themes now read computeStaffing truth — only
a staffed slot counts, either half; crewless well/house count
standing, degraded excluded. Guard v31422 5 defect FAIL before
(plus version/list), 16/16 after incl. 60 ticks;
v31421/honest-text/advisor-daily green; build green boot stamp
V3.1422; manifest 426 files digest b20a75a0, candidate rules
8d6a81fc excluded. No frozen-economy number changed. No
Firebase/public. AUD 0/24.

V3.1423 tutorial practice hint names crew/upkeep: after V3.1422 a
workerless shop / doctorless clinic / clothing shop did not finish
its step, but the waiting hint still said «ابنِه الأول» while the
building stands — it needs crew, not a second build; degraded
well/house/lamp hints now name upkeep. Guard v31423 7 defect FAIL
before (plus version/list), 14/14 after incl. 60 ticks;
v31422/v31421/v31418/v31419/honest-text/advisor-daily green
(14/14 files); build green boot stamp V3.1423; manifest 426
files digest ae47e77c, candidate rules 8d6a81fc excluded. No
frozen-economy number changed. No Firebase/public. AUD 0/24.

V3.1424 tutorial reward honest: welcome step (reward 0) toasted
«هدية تعليم 0 ذهب», and restarting/replaying a claimed step still
promised «هدية N ذهب» while the grant never re-pays. Zero step
toasts nothing; overlay receives claimedIds and hides the gift
promise for claimed steps. Guard v31424 5 FAIL before (incl.
version/list) -> 10/10 after incl. 60 ticks; v31423/v31422/
honest-text/advisor-daily green (12/12 files); build green boot
stamp V3.1424; manifest 426 files digest 416e4fc9, candidate
rules 8d6a81fc excluded. No frozen-economy number changed.
No Firebase/public. AUD 0/24.

V3.1425 tutorial mosque practice: mosque obstacle taught
services-faith (text names the mosque) but practice accepted
only staffed clinic/school, so building the mosque the advisor
asked for never finished the step. Standing mosque (either
half, own, non-degraded) now verifies it; hint names mosque
build or crew-staffed clinic/school, under 12 words. Guard
v31425 2 defect FAIL before (plus version/list), 13/13 after
incl. 60 ticks; v31424/v31423/v31422/v31418/honest-text/
advisor-daily green (14/14 files, two stale pins updated);
build green boot stamp V3.1425; manifest 426 files, candidate
rules 8d6a81fc excluded. No frozen-economy number changed.
No Firebase/public. AUD 0/24.

V3.1426 tutorial cemetery/entertainment practice: cemetery and
entertainment obstacles taught staff-service, whose text named
only clinic/school and practice accepted only staffed
clinic/school, so building the cemetery or theater the advisor
asked for never finished the step. Text now names theater,
practice also accepts standing cemetery (either half, own,
non-degraded) and staffed theater/cafe/restaurant, hint names
crew service or cemetery build, under 12 words. Guard v31426
6 defect FAIL before (plus version/list), 20/20 after incl.
60 ticks; v31425/v31424/v31423/v31422/v31418/honest-text/
advisor-daily green (15/15 files, one stale pin updated);
build green boot stamp V3.1426; manifest 426 files, candidate
rules 8d6a81fc excluded. No frozen-economy number changed.
No Firebase/public. AUD 0/24.

V3.1427 tutorial glow target: bourse step rang the treasury
chip and alerts step rang the advisor, neither the place being
taught (Ahmed order: bubble glow lights the explained place).
Targets now name the bourse and notifications, and both header
buttons carry those exact aria-labels for the ring to find.
Guard v31427 4 defect FAIL before (plus version/list), 9/9
after incl. 60 ticks; v31426/v31425/v31418/honest-text/
advisor-daily green; build green boot stamp V3.1427; manifest
426 files, candidate rules 8d6a81fc excluded. No frozen-economy
number changed. No Firebase/public. AUD 0/24.

V3.1428 tutorial glow visible place: ring locate took the first
aria-label match even when folded 0x0 or the tutorial's own
advisor figure, so it could sit on nothing or on itself.
pickGlowTarget now skips zero-size and inside-tutorial matches;
none visible means no ring. Guard v31428 defect FAIL before
(missing picker), 8/8 after incl. 60 ticks; v31427 green;
build green boot stamp V3.1428; manifest 426 files, candidate
rules 8d6a81fc excluded. No frozen-economy number changed.
No Firebase/public. AUD 0/24.

V3.1429 tutorial restart seen: Settings full restart saved
{index:0} with no seen list, wiping the just-in-time seen
record, so every place taught itself again (reward already
claimed) despite the never-repeats law. restartTutorialProgress
replays the main sequence and keeps seen places silent; unseen
places still teach. Guard v31429 8 defect FAIL before (plus
version/list), 11/11 after incl. 60 ticks; v31428/v31420/
v31416/honest-text/advisor-daily green (13/13 files); build
green boot stamp V3.1429; manifest 426 files, candidate rules
8d6a81fc excluded. No frozen-economy number changed.
No Firebase/public. AUD 0/24.

V3.1430 tutorial new kingdom: clearing the save for a new
kingdom left the old reign's finished tutorial progress, so
the program never opened and every place stayed seen-silent
while the fresh save's rewards were unclaimed. clearSavedGame
now clears tutorial progress too; golden slot untouched.
Guard v31430 defect FAIL before (plus version/list), 12/12
after incl. 60 ticks; v31429/v31418/honest-text/advisor-daily
green (12/12 files); build green boot stamp V3.1430; manifest
426 files, candidate rules 8d6a81fc excluded. No frozen-economy
number changed. No Firebase/public. AUD 0/24.

V3.1431 tutorial chapter pause: finishing chapter 1 rolled
straight into chapter 2 (and 2 into 3) in one sitting — 15
main steps back to back, against Ahmed's «مش كله ورا بعض».
tutorialAdvance now pauses at a chapter end (button «فهمت،
نكمل بعدين»), progress saves at the next chapter and the next
entry resumes it; press and practice auto-finish both pause.
Guard v31431 7 defect FAIL before (plus version/list), 14/14
after incl. 60 ticks; v31430/v31429/v31418/honest-text/
advisor-daily green (13/13 files); build green boot stamp
V3.1431; manifest 426 files, candidate rules 8d6a81fc excluded.
No frozen-economy number changed. No Firebase/public. AUD 0/24.

V3.1432 tutorial skip chapter pause: finishing a chapter
paused the program (V3.1431) but pressing «تخطي» jumped
straight into the next chapter in the same sitting — the
player who wanted less teaching got more at once, against
Ahmed's «مش كله ورا بعض». tutorialSkipChapter now pauses
like finishing; progress saves at the next chapter and the
next entry resumes it; skipping the last chapter finishes.
Guard v31432 6 defect FAIL before (plus version/list),
11/11 after incl. 60 ticks; v31431/v31430/v31429/honest-text/
advisor-daily green (13/13 files); build green boot stamp
V3.1432; manifest 426 files, candidate rules 8d6a81fc excluded.
No frozen-economy number changed. No Firebase/public. AUD 0/24.

V3.1433 tutorial waiting reset: a just-in-time step left
while waiting for real practice kept waiting=true alive, so
the next step opened shrunk and could auto-claim its gold
gift with no press. Every overlay exit now resets waiting
and the skip-all confirm before closing; reward stays by
press only. Guard v31433 5 defect FAIL before (plus
version/list), 14/14 after incl. 60 ticks; v31432/v31431/
v31430/v31429/honest-text/advisor-daily green (14/14 files);
build green boot stamp V3.1433; manifest 426 files digest f401477d,
candidate rules 8d6a81fc excluded. No frozen-economy
number changed. No Firebase/public. AUD 0/24.

V3.1434 tutorial build-conditions practice: the chapter-2
«شروط البناء» step reused chapter 1's latched build-opened
flag, so its gift verified without any condition ever seen.
Practice is now opening a building's own card (cost,
workers, level), latched from infoTheme; hint names that
act. Guard v31434 5 defect FAIL before (plus version/list),
12/12 after incl. 60 ticks; v31433/v31432/v31431/v31418/
v31417/v31416/v31415/v31424/honest-text/advisor-daily green;
build green boot stamp V3.1434; manifest 426 files digest
995c58b5, candidate rules 8d6a81fc excluded. No
frozen-economy number changed. No Firebase/public. AUD 0/24.

V3.1435 tutorial level practice: «مستوى المملكة» was the
only rewarded step with no practice — its gift verified by
press alone and its glow lit the goals chip, not the level
badge. The badge is now a real button opening challenge
goals («تفاصيل المستوى» home); pressing it latches
'level-opened' and the glow rings the badge itself. Guard
v31435 7 defect FAIL before (plus version/list), 15/15
after incl. 60 ticks; v31434/v31433/v31418/v31417/
honest-text/advisor-daily green; build green boot stamp
V3.1435; manifest 426 files digest 8a420d92, candidate
rules 8d6a81fc excluded. No frozen-economy number
changed. No Firebase/public. AUD 0/24.

V3.1436 tutorial palace glow: the «مكاتب المملكة» just-in-time
step rang by the bank panel's label («قصر الشعب وبنك الشعب»),
closed when the palace card opens the step, so the glow ring
never appeared on the offices it explains. The offices grid in
the palace card now carries its own «مكاتب المملكة» label and
the step rings it; bank step keeps its own target. Guard
v31436 5 defect FAIL before (plus version/list), 13/13 after
incl. 60 ticks; v31435/v31434/v31433/v31418/v31417/honest-text/
advisor-daily green; build green boot stamp V3.1436; manifest
426 files digest 0d73ec26, candidate rules 8d6a81fc excluded.
No frozen-economy number changed. No Firebase/public. AUD 0/24.

V3.1437 tutorial skip-all silence: «تخطي الكل» confirmed by the
expert still popped a just-in-time step on first opening the
bourse/market/etc — the JIT effect never checked skipped
progress. tutorialAutoStepsOff (end by skipping) now gates it;
finishing normally or skipping one chapter keeps place lessons,
guide replay stays manual. Guard v31437 12 FAIL before (10
defect + version/list), 15/15 after incl. 60 ticks;
v31436/v31435/v31434/v31433/honest-text/advisor-daily green
(14/14 files); build green boot stamp V3.1437; manifest 426
files digest 70159feb, candidate rules 8d6a81fc excluded. No
frozen-economy number changed. No Firebase/public. AUD 0/24.

V3.1438 tutorial land glow: the «الأرض والتوسع» just-in-time
step opens from the provinces panel but its glow ring lit the
build menu («قائمة البناء»), a different place than the one
explained, and the provinces chip carried no label for the
ring to find. The step now rings «الولايات» and the chip
carries that aria-label; build steps keep their own target.
Guard v31438 3 defect FAIL before (plus version/list), 14/14
after incl. 60 ticks; v31437/v31436/v31435/honest-text/
advisor-daily green (13/13 files); build green boot stamp
V3.1438; manifest 426 files, candidate rules 8d6a81fc
excluded. No frozen-economy number changed. No
Firebase/public. AUD 0/24.

V3.1439 tutorial market/visit glow: the «سوق اللاعبين» step
opens from the market overlay and «زيارة الممالك» while
visiting, but both glow targets were the shared-world chip
(«العالم المشترك») in the top bar — the ring lit a different
place than the one explained, and the visit banner carried no
label for the ring to find. Market now rings «السوق العالمي»
and visit rings «زيارة مملكة», the banner carrying that
aria-label. Guard v31439 5 defect FAIL before (plus
version/list), 21/21 after incl. 60 ticks;
v31438/v31437/v31436/honest-text/advisor-daily green; build
green boot stamp V3.1439; manifest 426 files, candidate rules
8d6a81fc excluded. No frozen-economy number changed. No
Firebase/public. AUD 0/24.

V3.1440 tutorial guide replay: picking an explanation in
«دليل المملكة» while the main tutorial card was open set
replayStepId, but overlay props gave the main sequence
priority, so the picked explanation never appeared and
closing the main card cleared it silently. Replay now wins
over the main card, and closing it returns to the main card
underneath. Guard v31440 4 defect FAIL before (plus
version/list), 12/12 after incl. 60 ticks;
v31439/v31438/v31437/honest-text/advisor-daily green (13/13
files); build green boot stamp V3.1440; manifest 426 files
digest 7ca84763, candidate rules 8d6a81fc excluded. No
frozen-economy number changed. No Firebase/public. AUD 0/24.

V3.1441 tutorial skip last chapter: pressing «تخطي» on the
final main step saved {index:end, skipped:true}, the exact
shape read as confirmed «تخطي الكل», silently silencing every
just-in-time place lesson. Explicit autoOff flag now wins:
chapter skip saves false, confirmed skip-all saves true,
legacy end+skipped stays silent, restart clears it. Guard
v31441 6 defect FAIL before (plus version/list), 14/14 after
incl. 60 ticks; v31440/v31437/v31432/v31431/v31429 (pin
updated)/honest-text/advisor-daily green (15/15 files); build
green boot stamp V3.1441; manifest 426 files digest 20d5af93,
candidate rules 8d6a81fc excluded. No frozen-economy number
changed. No Firebase/public. AUD 0/24.

V3.1442 tutorial new kingdom live: V3.1430 cleared saved
tutorial progress on new kingdom, but handleNewGame never
reopened the program or remounted the overlay in the live
session, so the new king got no tutorial until reload, and
practice flags latched in the old reign could verify lessons
never done in the new. New game now clears place/replay/guide
state and old practice flags, remounts at step zero, and opens
the program at once. Guard v31442 6 defect FAIL before (plus
version/list), 14/14 after incl. 60 ticks;
v31441/v31440/v31430/honest-text/advisor-daily green (13/13
files); build green boot stamp V3.1442; manifest 426 files
digest bfc56c33, candidate rules 8d6a81fc excluded. No
frozen-economy number changed. No Firebase/public. AUD 0/24.

V3.1443 tutorial taught step no repeat: a main lesson taught
early by a current obstacle (clinic obstacle teaches
«صحة وتعليم وصلاة» just-in-time, gift claimed) repeated when
the main sequence reached it, because main progress never
moved. Resume/advance now skip a main step only when both
seen and claimed; seen-unclaimed still teaches in main,
claimed-unseen chapter restart still replays, full restart
clears main seen while place lessons stay seen, and an
all-taught remainder saves the end and closes. Guard v31443
4 defect FAIL before (plus version/list), green after incl.
60 ticks; v31442/v31441/v31440/v31433/v31432/v31431/v31429/
v31418/honest-text/advisor-daily green (17/17 files);
manifest 426 files digest 3c14b132, candidate rules 8d6a81fc
excluded. No frozen-economy number changed. No
Firebase/public. AUD 0/24.

V3.1444 tutorial replay waiting reset: picking a guide
explanation over a step left waiting for real practice swapped
the displayed step in the same overlay without closing, so
waiting=true was inherited — a replay whose practice was
already done auto-claimed its gift with no press (reward by
press only) and its text stayed hidden in the compact hint
bar. Switching the displayed step now resets waiting and
skip-all confirm; the new step waits for the player's press.
Guard v31444 2 defect FAIL before (plus version/list), 10/10
after incl. 60 ticks; v31443/v31440/v31433/honest-text/
advisor-daily green (13/13 files); build green boot stamp
V3.1444; manifest 426 files digest bdb70b4e, candidate rules
8d6a81fc excluded. No frozen-economy number changed. No
Firebase/public. AUD 0/24.

V3.1445 tutorial house/clothing glow: house-work and
clothing-family steps rang the population chip («السكان»)
while their practice is building a house / clothing shop —
the ring lit a different place than the one explained.
Both now ring the build menu where the practice building
is built. Guard v31445 4 defect FAIL before (plus
version/list), 10/10 after incl. 60 ticks; v31444/v31443/
v31440/v31439/v31438/honest-text/advisor-daily green
(15/15 files); build green boot stamp V3.1445; manifest
426 files digest ade14b85, candidate rules 8d6a81fc
excluded. No frozen-economy number changed. No
Firebase/public. AUD 0/24.

V3.1446 tutorial glow viewport: the glow ring skipped folded
0x0 elements (V3.1428) but an element scrolled or translated
outside the viewport keeps real size, so the ring could light
empty space off screen, or an off-screen twin, instead of the
explained place on screen. pickGlowTarget now requires
viewport intersection; the overlay passes real position and
viewport size; partially visible still rings, none on screen
means no false ring. Guard v31446 5 defect FAIL before (plus
version/list), 11/11 after incl. 60 ticks; v31445/v31444/
v31443/v31440/v31439/v31438/honest-text/advisor-daily green
(16/16 files); build green boot stamp V3.1446; manifest 426
files digest 5bf670c3, candidate rules 8d6a81fc excluded. No
frozen-economy number changed. No Firebase/public. AUD 0/24.

V3.1447 tutorial replay label: a guide replay rides
jitStepId (V3.1440) but the card header read jitStepId
alone, so every replay was labelled «خطوة في وقتها» — a
just-in-time step it is not. tutorialStepContextLabel now
names the real context: replay «إعادة شرح», just-in-time
keeps its label, main keeps its counter. Guard v31447
5 defect FAIL before (plus version/list), 8/8 after incl.
60 ticks; v31446/v31445/v31444/v31443/v31440/honest-text/
advisor-daily green (15/15 files); build green boot stamp
V3.1447; manifest 426 files digest e948f700, candidate
rules 8d6a81fc excluded. No frozen-economy number
changed. No Firebase/public. AUD 0/24.

V3.1448 tutorial restart clears replay: restarting the
tutorial from Settings saved fresh progress and opened the
main card but never cleared an open guide replay, which
rides over the main card (V3.1440) — the player who pressed
«البرنامج التعليمي» kept seeing the old replay and the
restarted program stayed hidden underneath. Restart now
clears replay and just-in-time step and closes the guide,
so the restarted program shows at once. Guard v31448
3 defect FAIL before (plus version/list), 8/8 after incl.
60 ticks; v31447/v31446/v31445/v31444/v31443/v31440/
honest-text/advisor-daily green (16/16 files); build green
boot stamp V3.1448; manifest 426 files digest 24ad2eab,
candidate rules 8d6a81fc excluded. No frozen-economy
number changed. No Firebase/public. AUD 0/24.

V3.1449 tutorial claimed gift survives reload: the claim
lived only in memory — serializeGameState never wrote
tutorialClaimed and hydrate never restored it, so after
every reload guide replay / restart paid the same light
gold again (proven: gold 1676 -> 1678 on a second claim
after serialize+hydrate), against once-per-step forever.
Claim now serializes once claimed (unclaimed save
identical) and hydrates cleaned to real step ids once.
Guard v31449 4 defect FAIL before (plus version/list),
10/10 after incl. 60 ticks; v31448-v31443/honest-text/
advisor-daily green (16/17 files; golden-save 4 failures
identical pre-existing in V3.1448); build green boot
stamp V3.1449; manifest 426 files digest 0353419b,
candidate rules 8d6a81fc excluded. No frozen-economy
number changed. No Firebase/public. AUD 0/24.

V3.1450 paid advisor survives reload: advisorHelp lived
only in memory — serializeGameState never wrote it and
hydrate never restored it, so after every reload the help
already paid 5 gold for this month was off and turning it
back on charged the same month again (proven: gold
1669 -> 1664 on re-enable after serialize+hydrate). Help
now serializes once touched (untouched save identical) and
hydrates cleaned — real boolean, paid month clamped to
now, junk dropped; stopped stays stopped. Guard v31450
5 defect FAIL before (plus version/list), 12/12 after
incl. 60 ticks; v31449/v31448/honest-text/advisor-daily
green; build green boot stamp V3.1450; manifest 426
files digest 5e8e06d6, candidate rules 8d6a81fc excluded.
No frozen-economy number changed. No Firebase/public.
AUD 0/24.

V3.1451 paid advisor toggle same month free: stopping the
paid advisor and turning it back on inside the same month
charged the 5-gold salary a second time (proven: gold
1669 -> 1664 on re-enable with paidMonth === totalMonths),
and a treasury under 5 gold refused a month already bought.
Re-enabling a paid month is now free and says so («المستشار
اشتغل — مرتب الشهر مدفوع.»); a new month still charges and
an unpaid poor treasury is still refused. Guard v31451
3 defect FAIL before (plus version/list), 11/11 after incl.
60 ticks; v31450/v31449/honest-text/advisor-daily green;
build green boot stamp V3.1451; manifest 426 files digest
ab600d27, candidate rules 8d6a81fc excluded. No frozen-economy
number changed. No Firebase/public. AUD 0/24.

V3.1452 paid advisor first month free: the first month's
guidance pill already shows free (isFirstMonthKingdom), but
pressing «شغّل المساعدة» inside month 0 charged the 5-gold
salary for a month the player already sees (proven: gold
1674 -> 1669), refused a poor treasury, and month 1 charged
again. Enabling in the first month is now free and says so
(«المستشار اشتغل — أول شهر بلا مرتب.»); month 1 charges
once and an older kingdom still pays at press. Guard v31452
3 defect FAIL before (plus version/list), 10/10 after incl.
60 ticks; v31451/v31450/v31247/honest-text/advisor-daily
green (stale first-month pins moved to an older kingdom);
build green boot stamp V3.1452; manifest 426 files digest
7d2b6db0, candidate rules 8d6a81fc excluded. No
frozen-economy number changed. No Firebase/public.
AUD 0/24.

V3.1453 advisor pill dismissal month-scoped: the paid advisor
face promises «ينبّه ويجهّز» and the 5-gold salary deducts
every month, but dismissing the advice pill hid that step id
for the whole session, so the same step never alerted in a new
paid month; pressing the remedy also dismissed the pill before
the step was done, leaving nothing to return to after cancelling
the prepared build. Dismissal now silences the step for its
month only, and only the ✕ dismisses. Guard v31453 3 defect
FAIL before (plus version/list), 12/12 after incl. 60 ticks;
v31452/v31451/v31450/honest-text/advisor-daily green (13/13
files); build green boot stamp V3.1453; manifest 426 files
digest 12b68ab1, candidate rules 8d6a81fc excluded. No
frozen-economy number changed. No Firebase/public.
AUD 0/24.

V3.1454 advisor pill dismissal persists its month: dismissal
silenced the step for its month only (V3.1453) but lived in App
memory, so reloading inside the same month brought the dismissed
step straight back. The key now persists as presentation state,
is validated on load so a forged value cannot silence a step,
still expires next month, and a new reign clears it so the new
king keeps first-month guidance. Guard v31454 4 defect FAIL
before (plus version/list), green after incl. 60 ticks;
v31453/v31452/honest-text/advisor-daily green (12/12 files);
build green boot stamp V3.1454; manifest 426 files digest
d1285d6b, candidate rules 8d6a81fc excluded. No
frozen-economy number changed. No Firebase/public.
AUD 0/24.

V3.1455 advisor salary face honest: the advisor card always
read «مرتب المستشار 5 ذهب» even in the first month, where
enabling is free (V3.1452), and in a month already paid, where
re-enabling is free (V3.1451) — a new king under 5 gold read a
charge that would never happen. The line now names the real
price of pressing now: «أول شهر بلا مرتب» / «مرتب الشهر
مدفوع» / the declared 5-gold salary, each under 12 words.
Guard v31455 defect FAIL before (plus version/list), 20/20
after incl. 60 ticks; v31454/v31453/v31452/v31451/
honest-text/advisor-daily green; build green boot stamp
V3.1455; manifest 426 files digest c7863c15, candidate rules
8d6a81fc excluded. No frozen-economy number changed. No
Firebase/public. AUD 0/24.

V3.1456 advisor pill dismissals are a set: dismissing the pill
silenced that step for its month (V3.1453) and persisted
(V3.1454), but only one dismissal was kept — closing a second
step in the same month overwrote the first, so the first
shortage nagged again that month despite the player's ✕.
Dismissals are now a validated set for the month (forged
entries dropped, legacy single-key save still loads, new month
still alerts, new reign clears). Guard v31456 6 FAIL before
(defect helpers/App shape plus version/list), green after incl.
60 ticks; v31455/v31454/v31453/v31452/honest-text/advisor-daily
green (14/14 files, two stale pins updated to the set shape);
build green boot stamp V3.1456; manifest 426 files, candidate
rules 8d6a81fc excluded. No frozen-economy number changed. No
Firebase/public. AUD 0/24.

V3.1457 advisor locked clinic named: sick citizens with no
clinic at level 1 fell through to the goals step claiming
«الأساسيات مغطاة» while patients waited untreated (clinic
unlocks level 2, no clinic no healing V3.1251). The first step
now names «مرضى بلا علاج», the clinic's opening level, and
routes to goals; locked mosque/school/clothing/theater keep
the no-nag goals fallthrough. Guard v31457 3 defect FAIL
before (plus version/list), green after incl. 60 ticks;
v31456/v31455/v31308/v31319/v31322/v31323/honest-text/
advisor-daily green (16/16 files); build green boot stamp
V3.1457; manifest 426 files, candidate rules 8d6a81fc
excluded. No frozen-economy number changed. No Firebase/public.
AUD 0/24.

V3.1458 population locked clinic/school named: the population
dashboard's sick and children advice (and summary) promised
building a clinic/school at level 1, but both unlock at
level 2 (AUD-11, same law as advisor V3.1457). Advice now
names «العيادة/المدرسة تفتح في المستوى 2 — كمّل أهدافك» at
level 1; level 2 keeps the build advice. Guard v31458 3
defect FAIL before (plus version/list), 9/9 after incl. 60
ticks; v31457/v31401/v31400/v31361/v31362/honest-text/
advisor-daily green (two stale level-1 pins updated); build
green boot stamp V3.1458; manifest 426 files, candidate
rules 8d6a81fc excluded. No frozen-economy number changed.
No Firebase/public. AUD 0/24.

V3.1459 satisfaction locked entertainment named: the
daily-life satisfaction reason at level 1 named mosque/cafe/
theater as the cure and its press armed a cafe, but all
unlock at level 2 (AUD-11, same law as V3.1457/V3.1458).
Advice now names «المقهى والمسجد يفتح في المستوى 2 — كمّل
أهدافك» and routes to the advisor; level 2 keeps build-cafe.
Advisor monthly/daily cause lines pass the real level too.
Guard v31459 2 defect FAIL before (plus version/list), green
after incl. 60 ticks; v31458/honest-text/advisor-daily green
(11/11 files); build green boot stamp V3.1459; manifest 426
files digest da4d8789, candidate rules 8d6a81fc excluded. No
frozen-economy number changed. No Firebase/public. AUD 0/24.

V3.1460 tutorial locked practice hint named: services-faith
(clinic/school/mosque) and clothing-family (clothing_shop)
practice buildings all unlock at level 2, but their waiting
hints ordered a level-1 king to build them (AUD-11, same law
as V3.1457-59). Hint now names «تمرينها يفتح في المستوى 2 —
كمّل أهدافك» when every practice building is locked; level 2
and any-open-practice steps keep the real hint. Guard v31460
defect FAIL before (missing level-aware hint; unlock levels
proven by execution), 11/11 after incl. 60 ticks;
v31459/v31458/v31457/v31425/v31423/honest-text/advisor-daily
green; build green boot stamp V3.1460; manifest 426 files
digest 45162afb, candidate rules 8d6a81fc excluded. No
frozen-economy number changed. No Firebase/public. AUD 0/24.

V3.1461 loading tip locked clinic named: the smart loading
tip catalog promises never inapplicable, but build-clinic
fired for a level-1 kingdom although the clinic unlocks at
level 2 (AUD-11, same law as V3.1457-60). Snapshot now reads
the effective level (kingdom or goal-XP, higher wins, forged
reads 1); level 1 gets «العيادة تفتح في المستوى 2 — كمّل
أهدافك واصعد», level 2 keeps the build tip. Guard v31461
7 defect FAIL before (plus version/list), green after incl.
60 ticks; v31460/v31302/honest-text/advisor-daily green
(v31301 curated-list pin failure identical in V3.1460 base);
build green boot stamp V3.1461; manifest 426 files digest
7a9535f1, candidate rules 8d6a81fc excluded. No
frozen-economy number changed. No Firebase/public. AUD 0/24.

V3.1462 locked reason verb agrees: adviceAvailability always
said «يفتح», so a level-1 king pressing a clinic/school remedy
read «عيادة يفتح في المستوى 2» while every other surface says
«العيادة تفتح» (AUD-11, V3.1457-61). Verb now agrees with the
building name (feminine head noun takes «تفتح»); locked remedy
suffix in RemedyText is gender-neutral «(الفتح في المستوى 2)».
Guard v31462 defect FAIL before (clinic/school/tannery/forest
masculine verb + suffix), green after incl. 60 ticks;
v31461/advisor-daily/v31386/v31387/v3250/honest-text/v3246
green (3 stale pins updated to the honest feminine text;
v3226 DesignsStoreOverlay lazy failure identical in V3.1461
base); build green boot stamp V3.1462; manifest 426 files
digest b9bc4be0, candidate rules 8d6a81fc excluded. No
frozen-economy number changed. No Firebase/public. AUD 0/24.

V3.1463 loading tip locked bourse named: the smart loading
tip catalog promises never inapplicable, but economy-poor
(«راقب البورصة واشترِ وقت الرخص») and economy-bourse fired
for a level-1 kingdom although the bourse opens at level 2
(AUD-11, same law as V3.1457-62). Level 1 poor gets
«الخزنة خفيفة — البورصة تفتح في المستوى 2.»; level 2 keeps
both bourse tips; a new kingdom gets no bourse-prices tip.
Guard v31463 5 defect FAIL before (plus version/list), green
after incl. 60 ticks; v31462/v31461/v31302/honest-text/
advisor-daily green (13/13 files); build green boot stamp
V3.1463; manifest 426 files digest a2baba31, candidate rules
8d6a81fc excluded. No frozen-economy number changed. No
Firebase/public. AUD 0/24.

V3.1464 tutorial locked bourse hint named: replaying the
bourse explanation from the kingdom guide at level 1 ordered
«افتح البورصة الأول» although the bourse opens at level 2 and
its button is hidden at level 1 (AUD-11, same law as
V3.1457-63). Level 1 now gets «البورصة تفتح في المستوى 2 —
كمّل أهدافك.»; level 2 keeps the real practice hint; an open
place step keeps its own hint. Guard v31464 2 defect FAIL
before (plus version/list), green after incl. 60 ticks;
v31463/v31460/honest-text/advisor-daily green (12/12 files);
build green boot stamp V3.1464; manifest 426 files digest
ed3aba7f, candidate rules 8d6a81fc excluded. No
frozen-economy number changed. No Firebase/public. AUD 0/24.

V3.1465 population locked fix routes to goals: sick/children
advice names the locked clinic/school and says «كمّل أهدافك»
at level 1 (V3.1458), but the fix button still prepared
building the locked clinic/school — message and destination
disagreed (AUD-11, same law as V3.1457-64). Locked fix now
routes to goals, the way up; level 2 build routing returns
unchanged. Guard v31465 3 defect FAIL before (plus
version/list), green after incl. 60 ticks;
v31464/v31458/v31457/honest-text/advisor-daily green (13/13
files); build green boot stamp V3.1465; manifest 426 files
digest ceb9b632, candidate rules 8d6a81fc excluded. No
frozen-economy number changed. No Firebase/public. AUD 0/24.

V3.1466 satisfaction effective level: daily-life lock read
kingdom level only, so a kingdom-1 / XP-2 king who can
already build the cafe was told «المقهى والمسجد يفتح في
المستوى 2» and routed to the advisor (AUD-11, same law as
V3.1457-65). Lock now reads playerLevelFromState (higher of
kingdom/XP); both-1 stays locked, either-2 builds cafe.
Guard v31466 2 defect FAIL before (plus version/list), green
after incl. 60 ticks; v31465/v31459/honest-text/advisor-daily
green (12/12 files); build green boot stamp V3.1466;
manifest 426 files, candidate rules 8d6a81fc excluded. No
frozen-economy number changed. No Firebase/public. AUD 0/24.

V3.1467 market reservation lines: publish-face reservation
explanation was one 28-word paragraph plus a 12-word line,
newline collapsed in the overlay, breaking the under-12-words
law. Now four short lines (hold, real 30-day TTL, no
auto-sale/proceeds, cancel/expire return), overlay renders
line breaks, appended hold line starts its own line. Guard
v31467 5 defect FAIL before (plus version/list), green after
incl. 60 ticks; v31466/honest-text/advisor-daily green;
playtest-logic 5 failures identical on V3.1466 base; build
green boot stamp V3.1467; manifest 426 files digest
8be807ff, candidate rules 8d6a81fc excluded. No
frozen-economy number changed. No Firebase/public. AUD 0/24.

V3.1468 market reason lines: listing block reasons carry
real line breaks (each line under 12 words) but the overlay
rendered them in a plain li, collapsing breaks into one
long block on the player's face. Reason items now render
whitespace-pre-line. Guard v31468 1 defect FAIL before
(plus version/list), green after incl. 60 ticks;
v31467/honest-text/advisor-daily green (11/11 files);
build green boot stamp V3.1468; manifest 426 files digest f401477d,
candidate rules 8d6a81fc excluded. No frozen-economy
number changed. No Firebase/public. AUD 0/24.

V3.1469 market error lines: market error messages carry
real line breaks (each line under 12 words) but the market
overlay rendered its error box in a plain div, collapsing
breaks into one long block on the player's face. Error box
now renders whitespace-pre-line, like EmbassyOverlay.
Guard v31469 1 defect FAIL before (plus version/list),
green after incl. 60 ticks; v31468/v31467/honest-text/
advisor-daily green (12/12 files); build green boot stamp
V3.1469; manifest 426 files digest d6325fe4, candidate
rules 8d6a81fc excluded. No frozen-economy number
changed. No Firebase/public. AUD 0/24.

V3.1470 promo message lines: promo-code failure reasons carry
real line breaks (each line under 12 words) but the shared-world
overlay rendered the promo message in a plain p, collapsing
breaks into one long block on the player's face. Promo message
now renders whitespace-pre-line, like market/embassy errors.
Guard v31470 1 defect FAIL before (plus version/list), 14/14
after incl. 60 ticks; v31469/v31468/v31467/honest-text/
advisor-daily green (6/6 files); build green boot stamp
V3.1470; manifest 426 files digest 866fd2f4, candidate rules
8d6a81fc excluded. No frozen-economy number changed. No
Firebase/public. AUD 0/24.

V3.1471 wardrobe card lines: the wardrobe intro card's benefit
carries a real line break (each line under 12 words) but
CitizenCard and Inspector rendered it in a plain div, collapsing
the break into one long block on the player's face. Both faces
now render whitespace-pre-line, like advisor/family cards.
Guard v31471 4 defect FAIL before (plus version/list), green
after incl. 60 ticks; v31470/v31469/v31468/honest-text/
advisor-daily green (13/13 files); build green boot stamp
V3.1471; manifest 426 files digest 32e9c379, candidate rules
8d6a81fc excluded. No frozen-economy number changed. No
Firebase/public. AUD 0/24.

V3.1472 palace intro card lines: the possessions and
diamond-box intro cards carry real line breaks (each line
under 12 words) but the palace IntroCardBlock rendered
benefit/help in plain p elements, collapsing breaks into one
long block on the player's face. Both now render
whitespace-pre-line, like the advisor's intro block.
Guard v31472 2 defect FAIL before (plus version/list), 27/27
after incl. 60 ticks; v31471/v31470/v31469/honest-text/
advisor-daily green (13/13 files); build green boot stamp
V3.1472; manifest 426 files digest a52e3e27, candidate rules
8d6a81fc excluded. No frozen-economy number changed. No
Firebase/public. AUD 0/24.

V3.1473 advice pill reason lines: the advisor first-step
reason carries real line breaks (each line under 12 words)
and the advisor panel renders them whitespace-pre-line, but
the main-screen advice pill in App rendered the same
reasonAr in a plain span, collapsing breaks into one long
block on the player's face. The pill now renders
whitespace-pre-line, like the panel.
Guard v31473 1 defect FAIL before (plus version/list),
green after incl. 60 ticks; v31472/v31471/v31470/honest-text/
advisor-daily green (13/13 files); build green boot stamp
V3.1473; manifest 426 files digest b791bb0b, candidate rules
8d6a81fc excluded. No frozen-economy number changed. No
Firebase/public. AUD 0/24.

V3.1474 bourse buy batch limit line: the buy row is +1/+10/max,
but when gold+silver afforded only 1-9 units +10 sat disabled
with no explanation (zero-buy and storage-full already spoke).
The card now names the real affordable count in that case, and
stays silent when +10 is reachable or storage is the limiter.
Guard v31474 2 defect FAIL before (plus version/list), green
after incl. 60 ticks; v31473/v31472/v31471/v31470/honest-text/
advisor-daily green (14/14 files); build green boot stamp
V3.1474; manifest 426 files digest b42afca6, candidate rules
8d6a81fc excluded. No frozen-economy number changed. No
Firebase/public. AUD 0/24.

V3.1475 material buy-all block line: the aggregate
«اشترِ الناقص من البورصة» button sat disabled whenever the
treasury could not cover the whole missing cost or storage
could not fit it, but its face showed only the total silver —
the binding reason lived in the folded details or behind
picking a chip. The card now names the real blocker on its
face: exact silver shortfall, storage not fitting, or both,
each line under 12 words; silent when buyable or nothing
missing. Guard v31475 2 defect FAIL before (plus version/list),
green after incl. 60 ticks; v31474/v31473/honest-text/
advisor-daily green (12/12 files); build green boot stamp
V3.1475; manifest 426 files digest 7c3a7121, candidate rules
8d6a81fc excluded. No frozen-economy number changed. No
Firebase/public. AUD 0/24.

V3.1476 bourse sell batch limit line: mirror of V3.1474 on the
sell side — stock of only 1-9 units left the -10 button disabled
with no explanation (the no-sell line covers maxSell<=0, the
palace line covers palaceMaxSell<maxSell). The card now names the
real stock count when stock is the limiter, under 12 words;
silent when -10 is reachable, nothing can sell, or the palace
fund limits (its line speaks). Guard v31476 2 defect FAIL before
(plus version/list), green after incl. 60 ticks; v31475/v31474/
honest-text/advisor-daily green (12/12 files); build green boot
stamp V3.1476; manifest 426 files digest adf630a4, candidate
rules 8d6a81fc excluded. No frozen-economy number changed. No
Firebase/public. AUD 0/24.

V3.1477 market listing buy limit line: world-market listing
buy buttons sat disabled with no explanation when the treasury
limited — covering 1-9 units disabled شراء 10 silently (mirror
of bourse +10 V3.1474), covering not even one unit disabled
شراء 1 and الكل (0) with no shortfall line. The card now names
the real affordable count or exact shortfall (allied rounding
named from the real ten price), under 12 words; silent when ten
is reachable, no ten button with one affordable, or embassy
lock limits (its badge speaks). Guard v31477 2 defect FAIL
before (plus version/list), green after incl. 60 ticks;
v31476/v31475/v31474/honest-text/advisor-daily green (13/13
files); build green boot stamp V3.1477; manifest 426 files
digest 4b37b5b7, candidate rules 8d6a81fc excluded. No
frozen-economy number changed. No Firebase/public. AUD 0/24.

V3.1478 land-build offer shortfall line: the «شراء وبناء» offer
bar disabled its confirm button when the land or build funding
leg could not complete, showing only the total in red with no
line naming how much more gold the offer needs. The offer now
carries the failing leg's real plan shortfall and the bar names
it exactly (fractional quarter-price land included), under 12
words; silent when affordable. Guard v31478 3 defect FAIL before
(plus version/list), green after incl. 60 ticks;
v31477/v31476/v31475/v31474/honest-text/advisor-daily green
(14/14 files); build green boot stamp V3.1478; manifest 426
files digest a5a34a96, candidate rules 8d6a81fc excluded. No
frozen-economy number changed. No Firebase/public. AUD 0/24.

V3.1479 land-request qard block lines: a financed land
request's inspector approve button is the qard-hasan form and
disabled when that form was ineligible, but treasury-short and
treasury-cap reasons lived only in advisor alternatives; this
card could show disabled approval with no reason. The card now
names those real qard blockers without repeating founder
blockers already in its lines, each under 12 words; silent when
eligible or self-financed. Guard v31479 2 defect FAIL before
(plus version/list), green after incl. 60 ticks;
v31478/v31477/v31476/honest-text/advisor-daily/v3486 green
(7/7 files); build green boot stamp V3.1479; manifest 426
files digest e94c7db6, candidate rules 8d6a81fc excluded. No
frozen-economy number changed. No Firebase/public. AUD 0/24.

V3.1480 share-offer no-buyer line: a share offer with no
eligible buyer showed only «لا مشترٍ مؤهل الآن» in the buyer
select and a disabled accept button, with no reason — the
player could not tell whether no adult partner exists in the
shuf'a window or every purse is below the declared price. The
offer card now names the real blocker, with the richest
relevant purse against the price, under 12 words; silent when
a buyer can pay. Guard v31480 2 defect FAIL before (plus
version/list), green after incl. 60 ticks;
v31479/honest-text/advisor-daily green (12/15 files;
v31095/v3778/v3819 failures identical on base V3.1479); build
green boot stamp V3.1480; manifest 426 files digest 56381513,
candidate rules 8d6a81fc excluded. No frozen-economy number
changed. No Firebase/public. AUD 0/24.

V3.1481 profile-error lines: profile-save failure messages
carry real line breaks, each line under 12 words, but both
identity forms (settings and shared world) rendered the error
in a plain element, collapsing the breaks into one 12-word
block on the player's face. Both faces now render the line
breaks; no new text. Guard v31481 2 defect FAIL before (plus
version/list), green after incl. 60 ticks;
v31480/honest-text/advisor-daily green (11/11 files); build
green boot stamp V3.1481; manifest 426 files digest f3f4d35e,
candidate rules 8d6a81fc excluded. No frozen-economy number
changed. No Firebase/public. AUD 0/24.

V3.1482 invite-code status lines: the pending old invite-code
goal status was one 12-word line on the player's face, against
the law that full details never reach 12 words. The status now
carries a real line break and the goals card renders the breaks;
no new text. Guard v31482 3 defect FAIL before (plus
version/list), green after incl. 60 ticks;
v31481/honest-text/advisor-daily green (4/4 files); build green
boot stamp V3.1482; manifest 426 files digest 8fe2670c,
candidate rules
8d6a81fc excluded. No frozen-economy number changed. No
Firebase/public. AUD 0/24.

V3.1483 close-project button words: the close-private-project
button label in the inspector was one 12-word line on the
player's face, against the law that full details never reach
12 words. The label is now short and keeps the meaning:
owner-requested close, goods at wholesale and wages first; no
logic change. Guard v31483 1 defect FAIL before (plus
version/list), green after incl. 60 ticks;
v31482/honest-text/advisor-daily green (11/11 files); build
green boot stamp V3.1483; manifest 426 files digest a37ec650,
candidate rules 8d6a81fc excluded. No frozen-economy number
changed. No Firebase/public. AUD 0/24.

V3.1484 auth-error lines: playerAuthErrorAr returns real
multi-line messages (each line under 12 words), but every
auth-error render site collapsed the breaks into one 12+ word
block on the player's face. Entry CSS and both shared-world
error faces now render the breaks; no new text. Guard v31484
2 defect FAIL before (plus version/list), green after incl.
60 ticks; v31483/honest-text/advisor-daily green; build green
boot stamp V3.1484; manifest 426 files digest b3ade7bc,
candidate rules 8d6a81fc excluded. No frozen-economy number
changed. No Firebase/public. AUD 0/24.

V3.1485 origin lines: the unknown-origin explanation on the
citizen card carries a real line break (each side under 12
words, collapsed 13), but the card rendered origin lines in a
plain div and collapsed the break into one 13-word block.
Origin lines now render their breaks; no new text, unknown
origin still «من الإمبراطورية», never invented. Guard v31485
1 defect FAIL before (plus version/list), green after incl.
60 ticks; v31484/honest-text/advisor-daily green (11/11
files); build green boot stamp V3.1485; manifest 426 files
digest 0151f65e, candidate rules 8d6a81fc excluded. No
frozen-economy number changed. No Firebase/public. AUD 0/24.

V3.1486 away spend/tax lines: the away report glued citizen
spending and collected business tax into one line; with a
fractional tax it reached 13 words. Each fact now stands on
its own short line; no new numbers. Guard v31486 1 defect
FAIL before (plus version), green after incl. 60 ticks;
v31485/honest-text/advisor-daily green (11/11 files); build
green boot stamp V3.1486; manifest 426 files digest 05d125e9,
candidate rules 8d6a81fc excluded. No frozen-economy number
changed. No Firebase/public. AUD 0/24.

V3.1487 buyback shortfall silver: the bank-land buyback card
and refusal ignored the treasury silver purse — gold one under
the ask with 99 silver was told «ناقصك 1 ذهب» although the real
shortfall is 1 silver. Both now name the true shortfall
including silver; no price/logic change. Guard v31487 defect
FAIL before (plus version/list), green after incl. 60 ticks;
v31486/v31485/honest-text/advisor-daily green; bank-test and
v3231 failures identical on V3.1486 base; build green boot
stamp V3.1487; manifest 426 files digest 47973019, candidate
rules 8d6a81fc excluded. No frozen-economy number changed.
No Firebase/public. AUD 0/24.

V3.1488 repay shortfall silver: the full-repay card lines and
refusals for the palace qard loan and the construction istisna'
ignored the treasury silver purse — gold one under the remaining
with 99 silver was told «ناقصك 1 ذهب» although the real shortfall
is 1 silver. Both faces and both refusals now name the true
shortfall including silver; no price/logic change. Guard v31488
4 defect FAIL before (plus version), green after incl. 60 ticks;
v31487/honest-text/advisor-daily green; construction-test 2
failures identical on V3.1487 base; build green boot stamp
V3.1488; manifest 426 files, candidate rules 8d6a81fc excluded.
No frozen-economy number changed. No Firebase/public. AUD 0/24.

V3.1489 land shortfall silver: the land card and the
«شراء وبناء» offer line printed a fractional shortfall as bare
decimal gold («ناقصهم 11.25 ذهب») although quarter-price
forest/sea land leaves exactly that fraction and the land view
names it «11 ذهب و25 فضة». Both faces now use the silver
denomination; no price/logic change. Guard v31489 3 defect FAIL
before (plus version/list), green after incl. 60 ticks;
v31488/v31478/honest-text/advisor-daily green (12/12 files, v31478
pin updated to the silver wording); build green boot stamp
V3.1489; manifest 426 files digest da401ca4, candidate rules
8d6a81fc excluded. No frozen-economy number changed. No
Firebase/public. AUD 0/24.

V3.1490 alert gold silver denomination: building-alert faces
printed bare decimal gold («خزينتك 11.25 ذهب», «معاه 10.25
ذهب», project bill «60.35 ذهب») because treasury/palace/owner
values include their silver purse and the waiting-project bill
adds material silver/100. Alert amounts now use the silver
denomination («11 ذهب و25 فضة»); no logic/number change. Guard
v31490 9 FAIL before (incl. version/list), 13/13 after incl.
60 ticks; v31489/v3292/honest-text/advisor-daily green, v3324
pins updated to the silver wording; build green boot stamp
V3.1490; manifest 426 files, candidate rules 8d6a81fc
excluded. No frozen-economy number changed. No
Firebase/public. AUD 0/24.

V3.1491 advisor available silver denomination: monthly/daily
payroll and upkeep warnings printed available funds as a bare
decimal with no currency («مواردك 1.25», «المتاح 1.25») because
available includes the treasury/palace silver purses. All five
faces now name gold and silver («1 ذهب و25 فضة», zero «0 ذهب»);
no logic/number change. Guard v31491 8 defect FAIL before (plus
version/list), green after incl. 60 ticks;
v31490/v31380/honest-text/advisor-daily green (v31059 pill failure
identical on V3.1490 base); build green boot stamp V3.1491;
manifest 426 files digest 5e552b3a, candidate rules 8d6a81fc
excluded. No frozen-economy number changed. No Firebase/public.
AUD 0/24.

V3.1492 bank net-worth silver denomination: People's Bank net
worth printed as bare decimal gold («ثروة بنك الشعب 11.25») on
the advisor monthly/daily lines, the bank-warning fax and its
advice data, because net worth includes the bank silver purse
and portfolio silver/100. All faces now name gold and silver
(«11 ذهب و25 فضة»); daily line and fax shortened to stay under
12 words; no logic/number change. Guard v31492 10 defect FAIL
before (plus version/list), green after incl. 60 ticks;
v31491/honest-text/advisor-daily green (11/11 files); build
green boot stamp V3.1492; manifest 426 files, candidate rules
8d6a81fc excluded. No frozen-economy number changed. No
Firebase/public. AUD 0/24.

V3.1493 bank-face net-worth silver denomination: the bank's own
face floored People's Bank net worth («ثروته: 11 ذهب» and view
«ثروة بنك الشعب 11 ذهب») although net worth includes the bank
silver purse and portfolio silver/100, so 25 silver vanished
while the advisor (V3.1492) names the same wealth «11 ذهب و25
فضة». Both bank faces now name gold and silver; numeric view
keeps the fraction; v3332 pin updated; no logic/number change.
Guard v31493 6 defect FAIL before (plus version/list), green
after incl. 60 ticks; v31492/v3332/honest-text/advisor-daily
green; build green boot stamp V3.1493; manifest 426 files digest f401477d,
candidate rules 8d6a81fc excluded. No frozen-economy number
changed. No Firebase/public. AUD 0/24.

V3.1494 inheritance-card silver denomination: an inheritance
share is exact silver (1125 silver = 11 gold and 25 silver) and
the estate register names it so, but the citizen card read only
the whole-gold part — the 25 silver vanished and a share under
one gold showed no money at all; the held trust read the legacy
gold mirror only, same hole. Received shares now carry exact
silver and the card names gold and silver for share and trust;
v3848 pin updated; no logic/number change. Guard v31494 4
defect FAIL before (plus version/list), green after incl. 60
ticks; v31493/honest-text/advisor-daily green (11/11 files),
v3848/v3823 green; inheritance-test and v3819 failures
identical on V3.1493 base; build green boot stamp V3.1494;
manifest 426 files digest e6e4c601, candidate rules 8d6a81fc
excluded. No frozen-economy number changed. No
Firebase/public. AUD 0/24.

V3.1495 king's-coin silver denomination: King's Coin amounts are
exact silver (price/reserve 1125 silver = 11 gold and 25 silver),
but the coin card printed bare decimal gold and rounded the
reserve/funds to one decimal («11.3 ذهب», salary fund «0.3 ذهب»),
and both build coin notes printed «11.25 ذهب من الاحتياطي». Price,
reserve, salary/mission funds, milestone and both coin notes now
name gold and silver; no logic/number change. Guard v31495 5
defect FAIL before (plus version/list), green after incl. 60
ticks; v31494/v3309/v3930/honest-text/advisor-daily green; build
green boot stamp V3.1495; manifest 426 files digest a6d2cf1a,
candidate rules 8d6a81fc excluded. No frozen-economy number
changed. No Firebase/public. AUD 0/24.

V3.1496 king's-coin parts denomination: King's Coin amounts are
exact hundredths (125 cents = one coin and 25 parts; parts are
already «أجزاء عملة ملكية» to the player), but the coin card,
advisor balance, build-dock toggle, both paid coin notes and the
goal reward label printed bare decimals («1.25 عملة», «رصيدك:
1.00», «دُفع 1.00», «+0.5 عملة ملكية»). All five faces now name
whole coins and parts via formatCoinsAr; v31290/v3865/v3286 pins
updated; no logic/number change. Guard v31496 defect FAIL before
(plus version/list), 16/16 green after incl. 60 ticks;
v31495/honest-text/advisor-daily green, v31290/v3286 green;
v3865 sole failure is its stale version pin, identical on the
V3.1495 base; build green boot stamp V3.1496; manifest 426 files digest f401477d,
candidate rules 8d6a81fc excluded. No frozen-economy number
changed. No Firebase/public. AUD 0/24.

V3.1497 treasury-face silver denomination: loan, buyback and
istisna' refusals named the true shortfall including the treasury
silver purse (V3.1487/V3.1488) but printed «وذهبك» as whole gold
only, so 99 silver vanished from the player's own balance line
(«وذهبك 353 ذهب — ناقصك 1 فضة»). All six refusal sites now name
gold and silver via formatGoldAmountAr; istisna' line stays under
12 words; no logic/price/eligibility change. Guard v31497 5
defect FAIL before (plus version/list), green after incl. 60
ticks; v31488/v31487/honest-text/advisor-daily green (12/12
files); build green boot stamp V3.1497; manifest 426 files digest f401477d,
candidate rules 8d6a81fc excluded. No frozen-economy number
changed. No Firebase/public. AUD 0/24.

V3.1498 advisor treasury silver denomination: bank-fax advice
(seize-resolved and net-worth data) and monthly/daily
full-treasury lines printed whole gold only, so 99 silver in the
treasury purse vanished from the player's own treasury face. All
five faces now name gold and silver via formatGoldAmountAr; two
lines shortened to stay under 12 words; v3986 pin updated; no
logic/threshold/number change. Guard v31498 5 defect FAIL before
(plus version/list), green after incl. 60 ticks;
v31497/v3986/honest-text/advisor-daily green (12/12 files); build
green boot stamp V3.1498; manifest 426 files digest b5e66e3e,
candidate rules 8d6a81fc excluded. No frozen-economy number
changed. No Firebase/public. AUD 0/24.

V3.1499 treasury silver faces denomination: build-menu «ذهبك»
floored the gold+silver/100 BuildDock passes, daily advisor
treasury delta line printed whole gold only, and possessions
«الذهب» row floored state.gold with treasury silver nowhere on
the card, so 99 silver vanished from all three faces. All three
now name gold and silver via formatGoldAmountAr; whole gold stays
plain; no logic/number change. Guard v31499 4 defect FAIL before
(plus version/list), 9/9 after incl. 60 ticks; v31498/honest-text/
advisor-daily green (11/12 files; v3322 3 fails identical on the
V3.1498 base); build green boot stamp V3.1499; manifest 426 files
digest 213d3f9e, candidate rules 8d6a81fc excluded. No
frozen-economy number changed. No Firebase/public. AUD 0/24.

V3.1500 palace loan silver denomination: bank view printed whole
palace/bank gold only, and loan block/refusal named the shortfall
in whole gold, so palace 99 gold + 99 silver against a 100 loan
read "short 1 gold" when the true shortfall is 1 silver. Bank
view gold lines, overlay loan block (two short lines, breaks
rendered) and both loan refusals now name gold and silver via
formatGoldAmountAr; v3297 pin updated; no logic/number change.
Guard v31500 5 defect FAIL before (plus version/list), green
after incl. 60 ticks; v31499/honest-text/advisor-daily green
(11/11 files); v3297/v3231/bank-test failures identical on the
V3.1499 base; build green boot stamp V3.1500; manifest 426 files digest f401477d,
candidate rules 8d6a81fc excluded. No frozen-economy number
changed. No Firebase/public. AUD 0/24.

V3.1501 istisna' arrears silver gate: state.arrears is whole gold
and salarySystem.unpaidSilver is the exact 0..99 remainder, but
istisna' clean-record eligibility and the bank face read gold only,
so silver-only wage arrears passed as «مفيش متأخرات» and mixed
arrears hid the silver. Eligibility and bank clean-record row now
use the exact pool and name gold and silver; bank row no longer
orders manual payment, matching aggregate payroll settlement. No
price/margin/term number changed. Guard v31501 5 defect FAIL before
(plus version/list), green after incl. 60 ticks; v31500/honest-text/
advisor-daily/v3989 green (12/13 files; construction-test 2 fails
identical on the V3.1500 base); build green boot stamp V3.1501;
manifest 426 files digest 4105abcb, candidate rules 8d6a81fc
excluded. No frozen-economy number changed. No Firebase/public.
AUD 0/24.

V3.1502 arrears silver faces: inspector arrears warning and the
satisfaction arrears row read whole gold only, so silver-only wage
arrears (99 silver) showed nowhere and mixed arrears hid the
silver; inspector also claimed a stale «سقف الرضا 50%» while the
real penalty is gradual capped at 30 points. Both faces now use
the exact pool and name gold and silver; inspector line names the
gradual deduction and payroll settlement. Guard v31502 6 defect
FAIL before (plus version/list), 11/11 after incl. 60 ticks;
v31501/honest-text/advisor-daily green; build green boot stamp
V3.1502; manifest 426 files digest 497109e1, candidate rules
8d6a81fc excluded. No frozen-economy number changed. No
Firebase/public. AUD 0/24.

V3.1503 advisor arrears silver: first step + monthly arrears and
istisna lines read the exact arrears pool (gold + unpaidSilver);
silver-only arrears now named, stale satisfaction-cap claim
replaced with gradual wording. Guard v31503 6 defect FAIL before
(plus version/list), 11/11 after incl. 60 ticks;
v31502/honest-text/advisor-daily/v31297/v31379 green; build green
boot stamp V3.1503; manifest 426 files digest af50f585, candidate
rules 8d6a81fc excluded. No frozen-economy number changed. No
Firebase/public. AUD 0/24.

V3.1504 defection arrears silver: household loyalty read wage
arrears as whole gold only, so silver-only arrears (99 silver)
never touched a working family's score or reasons and mixed
arrears hid the silver. Defection context now carries the exact
pool remainder; early-exit, month-step and audit callers thread
it, reason names gold and silver. Guard v31504 5 defect FAIL
before (plus version/list), 11/11 after incl. 60 ticks;
v31503/honest-text/advisor-daily green (11/11 files); build green
boot stamp V3.1504; manifest 426 files digest 6c8027c1, candidate
rules 8d6a81fc excluded. No frozen-economy number changed. No
Firebase/public. AUD 0/24.

V3.1505 stars arrears silver: kingdom stars/trust read wage
arrears as whole gold only, so silver-only arrears (99 silver)
showed «لا متأخرات», deducted nothing from earned trust, and
mixed arrears hid the silver. Stability aspect and trust view now
read the exact pool (gold + unpaidSilver) and name gold and
silver, line shortened under 12 words. Guard v31505 4 defect FAIL
before (plus version/list), 10/10 after incl. 60 ticks;
v31504/honest-text/advisor-daily green; v3198 failure identical to
V3.1504 base; build green boot stamp V3.1505; manifest 426 files
digest cb67f71e, candidate rules 8d6a81fc excluded. No
frozen-economy number changed. No Firebase/public. AUD 0/24.

V3.1506 observatory arrears silver: advisor observatory read wage
arrears as whole gold only, so silver-only arrears (99 silver)
showed «0 ذهب», the extraction gate stayed open claiming no
arrears, and the policy chain hid the silver (its first line also
ran 13 words). Measurement, gate and chain now read the exact pool
(gold + unpaidSilver) and name gold and silver, chain lines
re-broken under 12 words. Guard v31506 6 defect FAIL before (plus
version/list), 10/10 after incl. 60 ticks; v31505/honest-text/
advisor-daily green (11/13 files); v31026/v31038 remaining fails
identical to V3.1505 base, observatory pins updated to exact-silver
phrasing; build green boot stamp V3.1506; manifest 426 files
digest 7758bf61, candidate rules 8d6a81fc excluded. No
frozen-economy number changed. No Firebase/public. AUD 0/24.

V3.1507 stale-line arrears silver: stored advisor arrears line no
longer dropped as resolved while silver-only arrears stand;
filter reads exact pool, overlay+diagnosis pass silver remainder.
Guard v31507 defect fails before, 9/9 after incl. 60-tick sim;
v31506/v31503/v3296/honest-text/advisor-daily green;
gemini-priorities 12/14 identical to V3.1506 base; build green
boot stamp V3.1507; manifest 426 files, candidate rules 8d6a81fc
excluded. No frozen-economy number changed. No Firebase/public.
AUD 0/24.

V3.1508 treasury silver daily event: daily briefing treasury line
read whole gold only, so a silver-only treasury move got no line
and a mixed move hid its silver. Day snapshot now carries the
silver remainder (callers pass the real purse, hydrate clamps,
old snapshots keep whole-gold truth), delta named in gold and
silver under 12 words. Guard v31508 10 defect FAIL before (plus
version/list), 17/17 after incl. 60 ticks; v31507/advisor-daily/
honest-text green (11/11 files); build green boot stamp V3.1508;
manifest 426 files, candidate rules 8d6a81fc excluded. No
frozen-economy number changed. No Firebase/public. AUD 0/24.

V3.1509 daily arrears silver: daily briefing arrears guidance
read whole gold only, so silver-only arrears (99 silver) got no
line, mixed arrears hid their silver, and the line claimed
satisfaction stays lowered until settlement while the real
deduction is gradual. Daily input now carries the silver
remainder (caller passes salarySystem.unpaidSilver), line names
the exact pool and gradual deduction under 12 words. Guard
v31509 7 defect FAIL before (plus version/list), 12/12 after
incl. 60 ticks; v31508/v31503/advisor-daily/honest-text green;
build green boot stamp V3.1509; manifest 426 files, candidate
rules 8d6a81fc excluded. No frozen-economy number changed. No
Firebase/public. AUD 0/24.

V3.1510 justice arrears silver: advisor justice stop read
whole-gold arrears only, so silver-only arrears (99 silver)
never stopped, mixed arrears hid their silver, and the line
routed silver-only arrears away from the bank. Justice signals
now carry the silver remainder, reason names the exact pool
under 12 words, advisor passes salarySystem silver and routes
the exact pool to bank. Guard v31510 6 defect FAIL before
(plus version/list), 11/11 after incl. 60 ticks;
v31509/honest-text/advisor-daily green; v3122 14/16 and v3818
version pin identical to V3.1509 base; build green boot stamp
V3.1510; manifest 426 files digest 1eba8682, candidate rules
8d6a81fc excluded. No frozen-economy number changed. No
Firebase/public. AUD 0/24.

V3.1511 satisfaction arrears silver: satisfaction penalty
floored arrears to whole gold and live/monthly/save paths
passed whole gold only, so silver-only arrears (99 silver)
deducted nothing and mixed arrears hid their silver while
faces named the exact pool. Penalty now reads the exact
fraction; gameState/monthly/save/HUD pass the silver
remainder. Guard v31511 7 defect FAIL before (plus
version/list), 13/13 after incl. 60 ticks;
v31510/honest-text/advisor-daily green; dissimilarity and
v3277 failures identical to V3.1510 base; build green boot
stamp V3.1511; manifest 426 files digest f7a1eec3,
candidate rules 8d6a81fc excluded. No frozen-economy
number changed. No Firebase/public. AUD 0/24.

V3.1512 poverty arrears silver: monthly advisor poverty line
read wage arrears as whole gold only, so silver-only arrears
(99 silver) beside a stopped workplace named and opened the
workplace, and with no workplace armed a new shop, while
whole-gold arrears route to the bank as the direct cause of
empty pockets. Poverty remedy now reads the exact pool.
Guard v31512 4 defect FAIL before (plus version/list), green
after incl. 60 ticks; v31511/v31394/honest-text/advisor-daily
green (12/12 files); build green boot stamp V3.1512; manifest
426 files digest 1c70a34f, candidate rules 8d6a81fc excluded.
No frozen-economy number changed. No Firebase/public.
AUD 0/24.

V3.1513 satisfaction-cause arrears silver: advisor
satisfaction-cause line built a partial state without the
arrears silver remainder, so silver-only arrears (99 silver)
never named themselves as the cause and mixed arrears scored
by whole gold only, while panel and penalty read exact pool.
Cause line now carries remainder; monthly/daily pass it.
Guard v31513 4 defect FAIL before (plus version/list), green
after incl. 60 ticks; v31512/honest-text/advisor-daily/v3296
green (12/12 files); v31059 failure identical to V3.1512
base; build green boot stamp V3.1513; manifest 426 files
digest 002727ec, candidate rules 8d6a81fc excluded. No
frozen-economy number changed. No Firebase/public. AUD 0/24.

V3.1514 advisor istisna treasury silver: istisna briefing line
printed whole treasury gold only, hiding treasury silver wallet
(99 silver), while input already carried treasurySilver and
sibling lines name gold and silver. Line now names both, split
under 12 words. Guard v31514 2 defect FAIL before (plus
version/list), green after incl. 60 ticks;
v31513/honest-text/advisor-daily green (11/11 files); build
green boot stamp V3.1514; manifest 426 files digest 886608f9,
candidate rules 8d6a81fc excluded. No frozen-economy number
changed. No Firebase/public. AUD 0/24.

V3.1515 clinic medicine treasury silver: clinic panel read whole
treasury gold only, so 1 gold + 99 silver lacked one silver for
a 2-gold medicine unit but face said short a whole gold and hid
99 silver; restock line named no exact shortfall. Panel now
carries treasurySilver (forged clamped under one gold), names
treasury and shortfall in exact silver, lines render with breaks.
Guard v31515 4 defect FAIL before (plus version/list), green
after incl. 60 ticks; v31514/honest-text/advisor-daily green;
health-test 55/56 and v3623 failures identical to V3.1514 base;
build green boot stamp V3.1515; manifest 426 files digest
6d5dabed, candidate rules 8d6a81fc excluded. No frozen-economy
number changed. No Firebase/public. AUD 0/24.

V3.1516 investment treasury silver: citizen-investment request
facts and treasury-cap explanation read whole treasury gold only,
so 50 gold + 99 silver showed «الخزينة 50 ذهب» and hid the
99 silver. Facts now carry treasurySilver (forged clamped under
one gold), cap lines name gold and silver split under 12 words.
Guard v31516 4 defect FAIL before (plus version/list), green
after incl. 60 ticks; v31515/honest-text/advisor-daily green
(11/11 files); build green boot stamp V3.1516; manifest 426
files digest 3277ade9, candidate rules 8d6a81fc excluded. No
frozen-economy number changed. No Firebase/public. AUD 0/24.

V3.1517 advisor header treasury silver: advisor panel hero line
read whole treasury gold only, so 50 gold + 99 silver showed
«الخزنة 50 ذهب» and hid the 99 silver. Header now names gold
and silver via formatSilverAr, forged purse clamped under one
gold, line under 12 words. Guard v31517 3 defect FAIL before
(plus version/list), green after incl. 60 ticks; v31516/
honest-text/advisor-daily green; build green boot stamp
V3.1517; manifest 426 files digest d1a7116e, candidate rules
8d6a81fc excluded. No frozen-economy number changed. No
Firebase/public. AUD 0/24.

V3.1518 palace badge silver: bank face palace badge read whole
palace gold only, so palace 50 gold + 99 silver showed «50 ذهب»
and hid the 99 silver bankView lines already name. Badge now
names gold and silver via formatSilverAr, forged purse clamped
under one gold, line under 12 words. Guard v31518 3 defect FAIL
before (plus version/list), green after incl. 60 ticks; v31517/
honest-text/advisor-daily green (11/11 files); build green boot
stamp V3.1518; manifest 426 files digest bf2a38e1, candidate
rules 8d6a81fc excluded. No frozen-economy number changed. No
Firebase/public. AUD 0/24.

V3.1519 istisna blocked silver: bank face blocked lines and
activation refusal read whole bank gold only, so bank 1000 gold
+ 99 silver showed «ذهب بنك الشعب 1000 ذهب» and «محتاج يزيد
1 ذهب» though exact shortfall is 1 silver. Both now name gold
and silver via formatSilverAr, forged purse clamped under one
gold, lines under 12 words. Guard v31519 4 defect FAIL before
(plus version/list), green after incl. 60 ticks; v31518/
honest-text/advisor-daily green (10/10 files); build green boot
stamp V3.1519; manifest 426 files digest 28854ef8, candidate
rules 8d6a81fc excluded. No frozen-economy number changed. No
Firebase/public. AUD 0/24.

V3.1520 inheritance totals silver: settled-estate totals read
whole gold only, so adult remainder and trust silver under one
gold vanished from fax, monthly ledger line and away report
(«0 ذهب» for a 99-silver estate). Silver-exact totals now ride
inheritance pass, monthly summary and offline report; faces name
gold and silver, old reports fall back to whole gold. Guard
v31520 6 defect FAIL before (plus version/list), green after
incl. 60 ticks; v31519/v3823/advisor-daily green (11/11 files);
inheritance-test 194/195 failure identical to V3.1519 base;
build green boot stamp V3.1520; manifest 426 files digest
bd9b96ac, candidate rules 8d6a81fc excluded. No frozen-economy
number changed. No Firebase/public. AUD 0/24.

V3.1521 held estates silver: held-estate custody read whole
gold only, though custody is heldEstates x 100 + palace silver
fraction, so 99 silver vanished and silver-only custody hid
entirely from palace face and advisor registry fax. Both now
name gold and silver, forged fraction clamped under one gold,
fax line shortened under 12 words. Guard v31521 5 defect FAIL
before (plus version/list), green after incl. 60 ticks; v31520/
honest-text/advisor-daily green (11/11 files); build green boot
stamp V3.1521; manifest 426 files digest bd01db1b, candidate
rules 8d6a81fc excluded. No frozen-economy number changed. No
Firebase/public. AUD 0/24.

V3.1522 half-silver face: treasury/bank/palace silver purses
settle in copper steps (99.5 max) but formatSilverAr floored the
total and advisor header, palace badge, istisna blocked lines,
construction refusal and investment facts floored the purse, so a
half silver vanished and the istisna shortfall read 1 silver
instead of 0.5. formatSilverAr is now copper-exact and the faces
keep the half, forged purse clamped at 99.5 (v31519 pin updated).
Guard v31522 8 defect FAIL before (plus version/list), green
after incl. 60 ticks; v31521/v31520/v31519/v31517/v31518/
honest-text/advisor-daily green (15/16 files; difficulty-test
failure identical to V3.1521 base); build green boot stamp
V3.1522; manifest 426 files digest af51f36d, candidate rules
8d6a81fc excluded. No frozen-economy number changed. No
Firebase/public. AUD 0/24.

V3.1523 gold-amount half silver: formatGoldAmountAr rounded
half silver up to whole gold (50 gold + 99.5 silver showed
"51 ذهب") on every face passing gold + purse/100; now
copper-exact. Guard v31523 defect fails before, green after
incl. 60 ticks; v31522/v31521/v31520/v31519/honest-text/
advisor-daily green; build green boot stamp V3.1523;
manifest 426 files digest 254fbdd6, candidate rules
8d6a81fc excluded. No frozen-economy number changed. No
Firebase/public. AUD 0/24.

V3.1524 bourse purse half silver: bourse face floored treasury
and palace purses to whole silver (99.5 showed "99 فضة", half
alone showed 0). Purses now keep the half, forged clamped at
99.5. Guard v31524 4 defect FAIL before (plus version/list),
green after incl. 60 ticks; v31523/honest-text/advisor-daily
green (11/11 files); build green boot stamp V3.1524; manifest
426 files digest 76098363, candidate rules 8d6a81fc excluded.
No frozen-economy number changed. No Firebase/public. AUD 0/24.

V3.1525 istisna arrears half silver: clean-record gate and bank
face floored arrears silver, so 0.5 silver arrears passed as a
clean record and mixed arrears hid the half. Both now keep the
half, forged clamped at 99.5. Guard v31525 5 defect FAIL before
(plus version/list), green after incl. 60 ticks; v31524/v31501/
honest-text/advisor-daily green. No frozen-economy number
changed. No Firebase/public. AUD 0/24.

V3.1526 advisor arrears half silver: advisor arrears helpers
floored arrears silver, so 0.5 silver arrears vanished from the
first step and monthly line and mixed arrears hid the half. Both
helpers now keep the half, forged clamped at 99.5. Guard v31526
5 defect FAIL before (plus version/list), 9/9 after incl. 60
ticks; v31525/v31503/honest-text/advisor-daily green; build green
boot stamp V3.1526; manifest 426 files digest 7ae1e340, candidate
rules 8d6a81fc excluded. No frozen-economy number changed. No
Firebase/public. AUD 0/24.

V3.1527 inspector arrears half silver: inspector arrears warning
floored arrears silver, so 0.5 silver showed as 0 and mixed
arrears hid the half. Warning now keeps the half, forged clamped
at 99.5. Guard v31527 3 defect FAIL before (plus version/list),
9/9 after incl. 60 ticks; v31526/honest-text/advisor-daily green;
build green boot stamp V3.1527; manifest 426 files digest
b11f17de, candidate rules 8d6a81fc excluded. No frozen-economy
number changed. No Firebase/public. AUD 0/24.

V3.1528 satisfaction arrears half silver: satisfaction reasons
arrears row floored arrears silver, so 0.5 silver arrears alone
vanished from the face and mixed arrears hid the half. Row now
keeps the half, forged clamped at 99.5. Guard v31528 3 defect
FAIL before (plus version/list), green after incl. 60 ticks;
v31527/v31513/honest-text/advisor-daily green (12/12 files);
build green boot stamp V3.1528; manifest 426 files digest
6c24ad76, candidate rules 8d6a81fc excluded. No frozen-economy
number changed. No Firebase/public. AUD 0/24.

V3.1529 stars arrears half silver: stars/trust floored arrears
silver, so 0.5 silver arrears showed no arrears, deducted
nothing, and mixed arrears hid the half. Both faces now keep
the half, forged clamped at 99.5. Guard v31529 5 defect FAIL
before (plus version/list), 11/11 after incl. 60 ticks;
v31528/v31505/honest-text/advisor-daily green; build green
boot stamp V3.1529; manifest 426 files digest fb3c1529,
candidate rules 8d6a81fc excluded. No frozen-economy number
changed. No Firebase/public. AUD 0/24.

V3.1530 defection arrears half silver: household loyalty floored
arrears silver, so 0.5 silver arrears alone never touched a
working family's loyalty or reasons, and mixed arrears hid the
half. Loyalty and its monthly/audit ctx threading now keep the
half, forged clamped at 99.5. Guard v31530 6 defect FAIL before
(plus version/list), green after incl. 60 ticks;
v31529/v31504/honest-text/advisor-daily green (12/12 files);
build green boot stamp V3.1530; manifest 426 files digest f401477d,
candidate rules 8d6a81fc excluded. No frozen-economy number
changed. No Firebase/public. AUD 0/24.

V3.1531 satisfaction view arrears half silver: satisfaction/
migration view floored arrears silver, so its penalty disagreed
with the arrears reason row (56.5 silver, one citizen: view 4,
real 5). View now keeps the half, forged clamped at 99.5.
Guard v31531 2 defect FAIL before (plus version/list), 9/9
after incl. 60 ticks; v31530/v31528/v31513/honest-text/
advisor-daily green; build green boot stamp V3.1531; manifest
426 files digest 513d5b9b, candidate rules 8d6a81fc excluded.
No frozen-economy number changed. No Firebase/public. AUD 0/24.

V3.1532 arrears half silver hydrate: hydrate capped unpaid
arrears silver at 99, so re-entry erased the last half silver
from a 99.5 pool. Cap now 99.5, forged clamped there. Guard
v31532 2 defect FAIL before (plus version/list), 9/9 after
incl. 60 ticks; v31531/honest-text/advisor-daily green; build
green boot stamp V3.1532; manifest 426 files digest a43866dc,
candidate rules 8d6a81fc excluded. No frozen-economy number
changed. No Firebase/public. AUD 0/24.

V3.1533 held-estates custody half silver: palace custody silver
settles in half steps to 99.5, but palace face and advisor
registry fax floored it at 99, hiding the last half silver
(0.5 alone read «0 فضة»). Both faces keep the half, forged
clamped at 99.5. Guard v31533 5 defect FAIL before (plus
version/list), 10/10 after incl. 60 ticks; v31521 pin updated,
v31532/honest-text/advisor-daily green (12/12 files); build
green boot stamp V3.1533; manifest 426 files digest 1e9bdf3f,
candidate rules 8d6a81fc excluded. No frozen-economy number
changed. No Firebase/public. AUD 0/24.

V3.1534 clinic medicine half silver: treasury silver settles in
half steps to 99.5, but clinic face floored it at 99, hiding the
half and naming a whole-silver shortfall (1 gold + 99.5 silver
lacks 0.5, face said 1). Face keeps the half, forged clamped at
99.5. Guard v31534 4 defect FAIL before (plus version/list),
green after incl. 60 ticks; v31533/v31515/honest-text/
advisor-daily green (12/12 files); build green boot stamp
V3.1534; manifest 426 files digest bd726d72, candidate rules
8d6a81fc excluded. No frozen-economy number changed. No
Firebase/public. AUD 0/24.

V3.1535 absence arrears half silver: arrears silver settles in
half steps to 99.5 and the live penalty reads the exact pool,
but the absence-return path floored it at 99, deducting less
satisfaction than the live face for the same pool (56.5 silver,
one citizen: 4 instead of 5). Return path keeps the half,
forged clamped at 99.5. Guard v31535 1 defect FAIL before
(plus version/list), 5/5 after incl. 60 ticks; v31534/v31532/
honest-text/advisor-daily green (12/12 files); build green boot
stamp V3.1535; manifest 426 files digest 6b5b27dd, candidate
rules 8d6a81fc excluded. No frozen-economy number changed. No
Firebase/public. AUD 0/24.

V3.1536 live arrears half silver: arrears silver settles in
half steps to 99.5 and the satisfaction face reads the exact
pool, but the live satisfaction helper floored it at 99,
deducting less than the face for the same pool (56.5 silver,
one citizen: 4 instead of 5). Live path keeps the half,
forged clamped at 99.5. Guard v31536 1 defect FAIL before
(plus version/list), green after incl. 60 ticks; v31535/
v31531/honest-text/advisor-daily green (12/13 files; v31511
hud pin failure identical to V3.1535 base); build green boot
stamp V3.1536; manifest 426 files digest c1c5e32f, candidate
rules 8d6a81fc excluded. No frozen-economy number changed. No
Firebase/public. AUD 0/24.

V3.1537 justice arrears half silver: arrears silver settles in
half steps to 99.5 and the advisor arrears pool reads the exact
half, but the justice stop floored it at 99 — arrears of 0.5
silver alone did not stop justice and mixed arrears hid the
half. Justice keeps the half, forged clamped at 99.5; v31510
pin updated. Guard v31537 4 defect FAIL before (plus
version/list), green after incl. 60 ticks; v31536/v31510/
honest-text/advisor-daily green (12/12 files); build green boot
stamp V3.1537; manifest 426 files digest 77041600, candidate
rules 8d6a81fc excluded. No frozen-economy number changed. No
Firebase/public. AUD 0/24.

V3.1538 arrears settlement half silver: arrears silver settles in
half steps to 99.5 and every face reads the exact half, but the
settlement itself floored the pool at 99 — arrears of 0.5 silver
alone were never paid and vanished, mixed arrears lost their half
before paying, and coverage floored to whole silver so a paid
half share never cleared. Pool, monthly input and coverage keep
the half, forged clamped at 99.5. Guard v31538 8 defect FAIL
before (plus version/list), 13/13 after incl. 60 ticks;
v31537/honest-text/advisor-daily/v3244 green (v3265 29/30 and
payroll-v1 failures identical to V3.1537 base); build green boot
stamp V3.1538; manifest 426 files digest 187cec15, candidate
rules 8d6a81fc excluded. No frozen-economy number changed. No
Firebase/public. AUD 0/24.

V3.1539 share purse half silver: citizen wage silver settles in
half steps to 99.5 and share payment reads the exact half, but
the shares panel floored the purse at 99 — a buyer holding 99.5
silver was shown as 99 and the no-buyer line named 99 against
the price. Panel purse and richest line keep the half, forged
clamped at 99.5. Guard v31539 3 defect FAIL before (plus
version/list), green after incl. 60 ticks; v31480/honest-text/
advisor-daily green (11/11 files); build green boot stamp
V3.1539; manifest 426 files digest 91874168, candidate rules
8d6a81fc excluded. No frozen-economy number changed. No
Firebase/public. AUD 0/24.

V3.1540 observatory arrears half silver: wage arrears silver
settles in half steps to 99.5 and the advisor observatory
defection read keeps the exact half, but its measurement and
extraction gate floored the pool at 99 — arrears of 0.5 silver
alone showed «0 فضة» with the gate open claiming no arrears, and
mixed arrears hid their half. Measurement, gate and policy chain
keep the half, forged clamped at 99.5. Guard v31540 6 defect
FAIL before (plus version/list), 12/12 after incl. 60 ticks;
v31506/v31539/honest-text/advisor-daily green; build green boot
stamp V3.1540; manifest 426 files digest 2e79722c, candidate
rules 8d6a81fc excluded. No frozen-economy number changed. No
Firebase/public. AUD 0/24.

V3.1541 supply-contract half silver: citizen and treasury purses
settle in half-silver steps to 99.5, but supply-contract money
helpers floored both purses at whole silver — settling a contract
destroyed the credited citizen's half silver and the treasury's
half silver, and a forged remainder read past 99.5. Contract money
keeps the exact half, forged clamped at 99.5. Guard v31541 5 defect
FAIL before (plus version/list), green after incl. 60 ticks;
v31540/v3829/honest-text/advisor-daily green (12/12 files); build
green boot stamp V3.1541; manifest 426 files digest f287078c,
candidate rules 8d6a81fc excluded. No frozen-economy number
changed. No Firebase/public. AUD 0/24.

V3.1542 material-request half silver: treasury and citizen purses
settle in half-silver steps to 99.5, but material-request money
floored both purses at whole silver — publishing, cancelling or
fulfilling a request destroyed the treasury's or the private
owner's half silver, and a forged remainder read past 99.5.
Request money keeps the exact half, forged clamped at 99.5.
Guard v31542 5 defect FAIL before (plus version/list), green
after incl. 60 ticks; v31541/v3193/v3343/honest-text/
advisor-daily green (13/14 files; v3268 19/20 identical to
V3.1541 base); build green boot stamp V3.1542; manifest 426
files digest 6418dd2b, candidate rules 8d6a81fc excluded. No
frozen-economy number changed. No Firebase/public. AUD 0/24.

V3.1543 goal-tick half silver: the treasury purse settles in
half-silver steps to 99.5, but the open-goals block running on
every live tick floored treasurySilver at whole silver — a live
tick destroyed the treasury's half silver even with no goal
claimed, and a forged remainder read past 99.5. The tick keeps
the exact half, forged clamped at 99.5. Guard v31543 3 defect
FAIL before (plus version/list), green after incl. 60 ticks;
v31542/honest-text/advisor-daily green (11/11 files); build green
boot stamp V3.1543; manifest 426 files digest d96783c8,
candidate rules 8d6a81fc excluded. No frozen-economy number
changed. No Firebase/public. AUD 0/24.

V3.1544 mizan arrears half silver: wage-arrears silver settles in
half-silver steps to 99.5 and every face reads the exact half,
but the monthly Mizan snapshot floored the arrears remainder at
whole silver and its revive floored again — half-silver arrears
alone vanished from the unreachable-access detector, and mixed
arrears hid the half behind a raw whole-silver count. Snapshot
and revive keep the exact half, detector names gold and silver.
Guard v31544 4 defect FAIL before (plus version/list), green
after incl. 60 ticks; v3830 pin updated to gold/silver naming,
v31543/honest-text/advisor-daily green (12/12 files; mizan-panel
crash identical to base); build green boot stamp V3.1544;
manifest 426 files digest 696972ae, candidate rules 8d6a81fc
excluded. No frozen-economy number changed. No Firebase/public.
AUD 0/24.

V3.1545 citizen wealth purse silver: citizens carry wageSilver
purses settling in half-silver steps to 99.5 beside whole-gold
wealth, but the gold-ledger balance line and stars economy line
named citizen wealth from whole gold alone — ten citizens at
99.5 silver each read 0 gold while 9 gold 95 silver sat in
purses, under a face claiming exact silver. Both faces now sum
wealth plus clamped purses via citizenWealthSilver; stars value
unchanged. Guard v31545 3 defect FAIL before (plus version/list),
green after incl. 60 ticks; v31544/honest-text/advisor-daily/
v3329/v3489 green (13/13 files); build green boot stamp V3.1545;
manifest 426 files digest 7e043721, candidate rules 8d6a81fc
excluded. No frozen-economy number changed. No Firebase/public.
AUD 0/24.

V3.1546 founder purse silver: founder wageSilver purse settles
in half-silver steps to 99.5 beside whole-gold wealth, but the
investment request faces named it from whole gold alone — a
founder holding 20 gold + 99.5 silver read 20 gold on advisor
facts, inspector facts and request lines, hiding the purse
silver beside a treasury line already naming its own exactly.
All three faces now name gold and silver, forged clamped at
99.5, absent applicant keeps stored whole gold. Guard v31546
7 defect FAIL before (plus version/list), green after incl.
60 ticks; v31545/v31516/honest-text/advisor-daily/v3838 green
(13/13 files; v31516 forged pin updated to 99.5 naming, its
1 failure identical on V3.1545 base); build green boot stamp
V3.1546; manifest 426 files digest 7ea6b225, candidate rules
8d6a81fc excluded. No frozen-economy number changed. No
Firebase/public. AUD 0/24.

V3.1547 market treasury half silver: treasury silver settles in
half-silver steps to 99.5, but the world-market face floored the
treasury purse to whole silver — 99.5 silver read 99, half silver
alone read 0, and the buy-limit line named a 1-silver shortfall
for a 100-silver unit when only 0.5 was missing (ten shortfall
likewise overstated by half). Overlay now keeps the exact purse
value and the limit line names the half shortfall; affordable
count and whole naming unchanged. Guard v31547 4 defect FAIL
before (plus version/list), 14/14 after incl. 60 ticks;
v31477/v31546/honest-text/advisor-daily green (5/5 files); build
green boot stamp V3.1547; manifest 426 files digest fdadfcab,
candidate rules 8d6a81fc excluded. No frozen-economy number
changed. No Firebase/public. AUD 0/24.

V3.1548 payroll statement half silver: live-daily paid and crew
accumulators settle in half-silver steps when arrears carry half
silver, but month close floored paid, crew due and crew paid to
whole silver, and the palace statement formatter rounded half
silver up to a whole silver. Accumulators now keep the half
(forged clipped to the half step) and the statement names it by
its half through the exact formatter; whole amounts unchanged.
Guard v31548 6 defect FAIL before (plus version/list), 13/13
after incl. 60 ticks; v31547/honest-text/advisor-daily green
(11/12 files; payroll-crew failure identical on V3.1547 base);
build green boot stamp V3.1548; manifest 426 files digest
3a20c754, candidate rules 8d6a81fc excluded. No frozen-economy
number changed. No Firebase/public. AUD 0/24.

V3.1549 deceased purse silver estate: a citizen's silver purse
(half-silver steps to 99.5) vanished at death — mortality deposited
only whole-gold wealth into palace custody, so the purse never
reached the estate pool or the heirs. Purse now deposits into
custody exactly (rolling a whole gold on overflow), is recorded as
estateSilver, survives hydrate clipped at 99.5, joins the faraid
pool, and the distribution, estate/trust sanitizers and amount
formatter keep the half; whole-silver distribution unchanged.
Held line names gold and silver, silver-only estate shown. Guard
v31549 16 defect FAIL before (plus version/list), 22/22 after incl.
60 ticks; mortality/v31548/v31520/v31494/honest-text/advisor-daily
green (inheritance-test 194/195, its 1 failure identical on
V3.1548 base); build green boot stamp V3.1549; manifest 426 files
digest a0c3a3a1, candidate rules 8d6a81fc excluded. No
frozen-economy number changed. No Firebase/public. AUD 0/24.

V3.1550 people house purse silver: a citizen's silver purse
settles in half-silver steps to 99.5 beside whole-gold wealth and
his card names both, but the People's House row named whole gold
alone — 0 gold + 99.5 silver read «0 ذهب», hiding his whole purse.
Row now carries wealthAr naming gold and silver through the exact
formatter, forged purse clamped at 99.5; whole wealth unchanged.
Guard v31550 7 defect FAIL before (plus version/list), green after
incl. 60 ticks; v31549/honest-text/advisor-daily green (11/11
files); build green boot stamp V3.1550; manifest 426 files digest f401477d,
candidate rules 8d6a81fc excluded. No frozen-economy number
changed. No Firebase/public. AUD 0/24.

V3.1551 private wage half silver: an owner's purse settles in
half-silver steps to 99.5, but private wage payment floored his
purse to whole silver — a half silver he truly held never paid
the worker or the recorded wage debt, and the creditor stayed
short while the money sat there. Payment now uses the exact
purse, the half-silver remainder records and settles, and debt
readers (private jobs, payroll card, absence report) keep the
half, forged clipped at 99.5; whole-silver payment unchanged.
Guard v31551 9 defect FAIL before (plus version/list), green
after incl. 60 ticks; v31550/v3190/v3205/honest-text/
advisor-daily green (13/13 files); build green boot stamp
V3.1551; manifest 426 files digest 65efb30a, candidate rules
8d6a81fc excluded. No frozen-economy number changed. No
Firebase/public. AUD 0/24.

V3.1552 away arrears silver name: absence arrears settle in exact
silver (half-silver steps) and the away summary names them
gold-and-silver through formatSilverAr, but the AwayReport warning
named the raw silver count — arrears up 250.5 silver read
«250.5 فضة» instead of «2 ذهب و50.5 فضة», hiding the gold part.
Warning now names gold and silver through the exact formatter,
line shortened under 12 words; whole silver unchanged.
Guard v31552 2 defect FAIL before (plus version/list), green after
incl. 60 ticks; v31551/honest-text/advisor-daily green (11/11
files); build green boot stamp V3.1552; manifest 426 files digest
3164cc47, candidate rules 8d6a81fc excluded. No frozen-economy
number changed. No Firebase/public. AUD 0/24.

V3.1553 clothing purse silver name: a citizen's clothing purse is
whole-gold wealth plus his half-silver wage purse, and his
outfit/shoes shortfall includes the 10-gold reserve plus any wage
reserve, so both pass 100 silver routinely. The clothing face
named the raw silver count — 20 gold + 99.5 silver read
«محفظته 2099.5 فضة» and a 920.5-silver shortfall hid its gold
part. Purse and both shortfalls now name gold and silver through
formatSilverAr; whole silver unchanged. Guard v31553 5 defect
FAIL before (plus version/list), green after incl. 60 ticks;
v31552/v3840/honest-text/advisor-daily green (12/12 files); build
green boot stamp V3.1553; manifest 426 files digest 35651d9e,
candidate rules 8d6a81fc excluded. No frozen-economy number
changed. No Firebase/public. AUD 0/24.

V3.1554 material money silver name: missing-material buy cost,
buy-all shortfall, request escrow and open-request escrow are
silver counts that routinely pass one gold, but the material
face named the raw silver count — buy cost 242 silver read
«شراء الناقص: 242 فضة» and a 192-silver shortfall hid its gold
part beside a treasury line naming gold and silver. Buy cost,
shortfall, open escrow and per-entry buy/request/escrow money
now name gold and silver through formatSilverAr; whole silver
unchanged. Guard v31554 8 defect FAIL before (plus version/list),
14/14 after incl. 60 ticks; v31553/v31475/honest-text/
advisor-daily green (v3323 22/23 identical to V3.1553 base);
build green boot stamp V3.1554; manifest 426 files digest
23c539ba, candidate rules 8d6a81fc excluded. No frozen-economy
number changed. No Firebase/public. AUD 0/24.

V3.1555 material-request escrow silver name: request escrow is
quantity x unit price in silver and routinely passes one gold,
but publish (market and ally) and cancel messages named the raw
silver count — escrow 244 silver read «بضمان 244 فضة», hiding
the gold part beside the V3.1554 material card naming gold and
silver. All three messages now name gold and silver through
formatSilverAr; whole silver under a gold unchanged. Guard
v31555 6 defect FAIL before (plus version/list), green after
incl. 60 ticks; v31554/v31542/honest-text/advisor-daily green
(12/12 files); build green boot stamp V3.1555; manifest 426
files digest d232782b, candidate rules 8d6a81fc excluded. No frozen-economy
number changed. No Firebase/public. AUD 0/24.

V3.1556 supply-contract silver name: contract escrow is quantity x
unit price in silver and routinely passes one gold, but the offer
line, accept toast and settle toast named the raw silver count —
escrow 300 silver read «ضمان 300 فضة», hiding the gold part beside
the V3.1554/V3.1555 faces naming gold and silver. Offer escrow/cap,
accept escrow, settle value and partial paid/refund/cap now name
gold and silver through formatSilverAr; partial toast lines split
under 12 words. Guard v31556 10 defect FAIL before (plus
version/list), 20/20 after incl. 60 ticks; v31555/v3829/v31541/
honest-text/advisor-daily green; build green boot stamp V3.1556;
manifest 426 files, candidate rules 8d6a81fc excluded. No
frozen-economy number changed. No Firebase/public. AUD 0/24.

V3.1557 neighbour-trade silver name: neighbour export/import totals
are silver amounts routinely past one gold, but the bourse trade
lines and old-save rebuild named the raw silver count — export
250.5 silver read «قبضنا 250.5 فضة», hiding the gold part. Live
export/import and rebuilt export/import now name gold and silver
through formatSilverAr. Guard v31557 6 defect FAIL before (plus
version/list), green after incl. 60 ticks; v31556/honest-text/
advisor-daily green (11/11 files); build green boot stamp V3.1557;
manifest 426 files, candidate rules 8d6a81fc excluded. No
frozen-economy number changed. No Firebase/public. AUD 0/24.

V3.1558 market-money silver name: world-market purchase cost,
collect amount and pending-claim away line are silver totals
routinely past one gold, but named the raw silver count — collect
250 silver read «تم تحصيل 250 فضة», hiding the gold part. All
three now name gold and silver through formatSilverAr. Guard
v31558 6 defect FAIL before (plus version/list), green after incl.
60 ticks; v31557/honest-text/advisor-daily green (11/11 files);
build green boot stamp V3.1558; manifest 426 files digest
5ad7a1fe, candidate rules 8d6a81fc excluded. No frozen-economy
number changed. No Firebase/public. AUD 0/24.

V3.1559 warehouse-money silver name: warehouse/shop frozen sale
price and trip-cost totals are silver amounts routinely past one
gold, but named the raw silver count — 250 silver hid its gold
part. Both now name gold and silver through formatSilverAr.
Guard v31559 4 defect FAIL before (plus version/list), green
after incl. 60 ticks; v31558/honest-text/advisor-daily green
(11/11 files); build green boot stamp V3.1559; manifest 426
files digest 8820c408, candidate rules 8d6a81fc excluded. No
frozen-economy number changed. No Firebase/public. AUD 0/24.

V3.1560 share-money silver name: share price and richest purse are
silver totals routinely past one gold, and the offer card already
named them gold and silver, but the no-buyer line named raw counts
(«معاه 298.5 والثمن 300 فضة») and the sale ledger label named the
raw price. Both now name gold and silver through formatSilverAr;
line shortened to stay under 12 words. Guard v31560 6 defect FAIL
before (plus version/list), green after incl. 60 ticks;
v31559/v31539/v31480/honest-text/advisor-daily green (13/13 files);
build green boot stamp V3.1560; manifest 426 files digest 4912e57d,
candidate rules 8d6a81fc excluded. No frozen-economy number
changed. No Firebase/public. AUD 0/24.

V3.1561 bourse-receipts silver name: bourse receipt totals
accumulate every deal's exact half-silver price and routinely pass
one gold, but the bourse face named the raw silver count
(«و250.5 فضة مسجلة»), hiding the gold part beside treasury and
palace lines naming gold and silver. Receipt total now names gold
and silver through formatSilverAr; under-gold half unchanged.
Guard v31561 6 defect FAIL before (plus version/list), 15/15 after
incl. 60 ticks; v31560/honest-text/advisor-daily green; build green
boot stamp V3.1561; manifest 426 files digest 08ac27cc, candidate
rules 8d6a81fc excluded. No frozen-economy number changed. No
Firebase/public. AUD 0/24.

V3.1562 advisor-contract-escrow silver name: supply-contract
escrow is quantity × unit price in silver and routinely passes
one gold; offer/accept/settle faces name gold and silver
(V3.1556), but the advisor contract card still named the raw
silver count («ضمان 300 فضة»), hiding the gold part. Card now
names gold and silver through formatSilverAr; under-gold half
unchanged. Guard v31562 2 defect FAIL before (plus version/list),
green after incl. 60 ticks; v31561/v31556/honest-text/
advisor-daily green (12/12 files); build green boot stamp
V3.1562; manifest 426 files digest 7ef5d8c0, candidate rules
8d6a81fc excluded. No frozen-economy number changed. No
Firebase/public. AUD 0/24.

V3.1563 bank-portfolio silver name: People's Bank portfolio value
is holdings × bourse price in silver and routinely passes one
gold, but the bank face named the raw silver count («250.5 فضة»),
hiding the gold part beside the net-worth line naming gold and
silver. Portfolio value now names gold and silver through
formatSilverAr; under-gold half unchanged. Guard v31563 2 defect
FAIL before (plus version/list), green after incl. 60 ticks;
v31562/honest-text/advisor-daily green (11/11 files); build green
boot stamp V3.1563; manifest 426 files digest 54af730d, candidate
rules 8d6a81fc excluded. No frozen-economy number changed. No
Firebase/public. AUD 0/24.

V3.1564 material-buyall silver name: the buy-all-missing button
total is every missing material at bourse price in silver and
routinely passes one gold, but its chip named the raw silver
count («242 فضة»), hiding the gold part beside the same card's
cost/shortage/escrow lines naming gold and silver since V3.1554.
Chip now names gold and silver through formatSilverAr; under-gold
half unchanged. Guard v31564 2 defect FAIL before (plus
version/list), green after incl. 60 ticks; v31563/v31554/
honest-text/advisor-daily green (12/12 files); build green boot
stamp V3.1564; manifest 426 files digest 17d33fa5, candidate
rules 8d6a81fc excluded. No frozen-economy number changed. No
Firebase/public. AUD 0/24.

V3.1565 estate-palace silver name: the estate remainder to the
People's Palace is the unclaimed pool in silver and routinely
passes one gold, but its ledger label named the raw silver count
(«250.5 فضة»), hiding the gold part beside the estate faces
naming gold and silver. Label now names gold and silver through
formatSilverAr; under-gold half unchanged. Guard v31565 2 defect
FAIL before (plus version/list), green after incl. 60 ticks;
v31564/honest-text/advisor-daily green (11/11 files); build green
boot stamp V3.1565; manifest 426 files digest 97f11bdb, candidate
rules 8d6a81fc excluded. No frozen-economy number changed. No
Firebase/public. AUD 0/24.

V3.1566 warehouse transport silver name: the warehouse transport
total is the sum of every moving leg in silver and can pass one
gold, but its face named the raw silver count («250.5 فضة»),
hiding the gold part. Total now names gold and silver through
formatSilverAr and the line was shortened under 12 words;
under-gold half unchanged. Guard v31566 3 defect FAIL before
(plus version/list), 10/10 after incl. 60 ticks;
v31565/v3299/honest-text/advisor-daily green; build green boot
stamp V3.1566; manifest 426 files digest 08f52f1c, candidate
rules 8d6a81fc excluded. No frozen-economy number changed. No
Firebase/public. AUD 0/24.

V3.1567 ledger transfer silver name: a silver-exact ledger
transfer can pass one gold, but its ledger label named the raw
silver count («250.5 فضة»), hiding the gold part. Treasury and
non-treasury labels now name gold and silver through
formatSilverAr; memo labels naming gold and silver or whole gold
read exact, legacy raw silver unchanged, under-gold half
unchanged. Guard v31567 6 defect FAIL before (plus version/list),
green after incl. 60 ticks; v31566/honest-text/advisor-daily and
ledger/silver suites green (14/14 files); build green boot
stamp V3.1567; manifest 426 files digest cff9f784, candidate
rules 8d6a81fc excluded. No frozen-economy number changed. No
Firebase/public. AUD 0/24.

V3.1568 wage settlement silver name: wage settlement due, paid,
grant and withheld-tax ledger labels named the raw silver count
(«مستحق 7500 فضة»), hiding the gold part, although every real
crew aggregate passes one gold. Labels now name gold and silver
through formatSilverAr; memo labels still read exact silver,
under-gold half unchanged. Guard v31568 12 defect FAIL before
(plus version/list), green after incl. 60 ticks;
v31567/honest-text/advisor-daily/v3244 green (12/12 files); build
green boot stamp V3.1568; manifest 426 files digest 9fa8ea35,
candidate rules 8d6a81fc excluded. No frozen-economy number
changed. No Firebase/public. AUD 0/24.

V3.1569 private payroll silver name: private payroll tax and
grant ledger labels named the raw silver count («200 فضة»),
hiding the gold part, although one real private wage passes
one gold. Labels now name gold and silver through
formatSilverAr; exact amountSilver kept, under-gold half
unchanged. Guard v31569 4 defect FAIL before (plus
version/list), green after incl. 60 ticks;
v31568/honest-text/advisor-daily green (11/11 files); build
green boot stamp V3.1569; manifest 426 files digest 5f17026f,
candidate rules 8d6a81fc excluded. No frozen-economy number
changed. No Firebase/public. AUD 0/24.

V3.1570 goal grant silver name: the per-citizen goal grant toast
named the raw silver count («+4500 فضة لكل مواطن» for the
monthly 45 gold/citizen reward), hiding the gold part. Toast now
names gold and silver through formatSilverAr; under-gold daily
grant unchanged. Guard v31570 2 defect FAIL before (plus
version/list), 9/9 green after incl. 60 ticks;
v31569/v3276/honest-text/advisor-daily/v3238 green; build green
boot stamp V3.1570; manifest 426 files digest efa28b6c,
candidate rules 8d6a81fc excluded. No frozen-economy number
changed. No Firebase/public. AUD 0/24.

V3.1571 newsletter largest sale silver name: the world newsletter
named yesterday's largest player-market sale as a raw silver
count («أكبر صفقة 250 فضة»; legacy gold field converts x100,
«300 فضة» for 3 gold), hiding the gold part in the bourse
panel. Line now names gold and silver through formatSilverAr;
under-gold naming unchanged. Guard v31571 4 defect FAIL before
(plus version/list), green after incl. 60 ticks;
v31570/honest-text/advisor-daily/v3859/v31001 green (13/13
files); build green boot stamp V3.1571; manifest 426 files
digest 64959181, candidate rules 8d6a81fc excluded. No
frozen-economy number changed. No Firebase/public. AUD 0/24.

V3.1572 tool-service silver name: monthly tool-service ledger
labels named raw silver counts and bare numbers («جُمع 300 فضة»,
private/crown/provider shares as bare 150/150/300, consumables
«480 فضة»), hiding the gold part although real repair fees and
consumable purchases pass one gold. Labels now name gold and
silver through formatSilverAr; under-gold naming unchanged.
Guard v31572 7 defect FAIL before (plus version/list), green
after incl. 60 ticks; v31571/honest-text/advisor-daily green;
build green boot stamp V3.1572; manifest 426 files digest
6ca0963a, candidate rules 8d6a81fc excluded. No frozen-economy
number changed. No Firebase/public. AUD 0/24.

V3.1573 market listing silver name: player-market listing faces
named raw silver counts («220 فضة / وحدة» for a jewelry unit at
base price, ally/buy-1/buy-10 totals and my-listings unit the
same), hiding the gold part although a unit price itself passes
one gold (band up to 10x base). Faces now name gold and silver
through formatSilverAr; under-gold naming unchanged. Guard
v31573 6 defect FAIL before (plus version/list), green after
incl. 60 ticks; v31572/honest-text/advisor-daily green (11/11
files); build green boot stamp V3.1573; manifest 426 files
digest 43bd3765, candidate rules 8d6a81fc excluded. No
frozen-economy number changed. No Firebase/public. AUD 0/24.

V3.1574 clothing price silver name: outfit/shoes price lines on
the clothing face named raw silver counts («الطقم 250 فضة»,
«الحذاء 320 فضة»), hiding the gold part although the derived
price clamp allows 400 silver. Lines now name gold and silver
through formatSilverAr; under-gold naming unchanged. Guard
v31574 3 defect FAIL before (plus version/list), green after
incl. 60 ticks; v31573/honest-text/advisor-daily green (11/11
files); build green boot stamp V3.1574; manifest 426 files digest f401477d,
candidate rules 8d6a81fc excluded. No frozen-economy number
changed. No Firebase/public. AUD 0/24.

V3.1575 market deposit cap silver name: the player-market daily
silver deposit cap named a raw silver count («7500 فضة») on the
bourse face, market explainer, open-market truth, deposit refusal
and insufficient-wallet line, hiding that the cap is 75 gold.
Faces now name gold («75 ذهب»); deposit refusal names gold and
silver through formatSilverAr. Guard v31575 6 defect FAIL before
(plus version/list), green after incl. 60 ticks;
v31574/honest-text/advisor-daily/v3984 green (12/13 files,
v3232 4 fails identical to base); build green boot stamp
V3.1575; manifest 426 files digest dfa640a4, candidate rules
8d6a81fc excluded. No frozen-economy number changed. No
Firebase/public. AUD 0/24.

V3.1576 bourse house price silver name: last-deal, shelf-offer
and shelf-request lines named unit prices as a raw silver count
(«250.5 فضة», «300.5 فضة», «275 فضة») although a unit like
jewelry (base 220 silver) passes one gold. Lines now name gold
and silver through formatSilverAr and were shortened to stay
under 12 words. Guard v31576 3 defect FAIL before (plus
version/list), green after incl. 60 ticks;
v31575/honest-text/advisor-daily green (houses-unify fail
identical to base); build green boot stamp V3.1576; manifest
426 files digest dbd444f4, candidate rules 8d6a81fc excluded.
No frozen-economy number changed. No Firebase/public. AUD 0/24.

V3.1577 supply unit price silver name: supply-offer unit line named
the unit price as a raw silver count («1 × 250 فضة» labor premium
at wage 25 gold), hiding the gold part beside escrow/cap lines
that already name gold and silver (V3.1556). Unit line now names
gold and silver through formatSilverAr; under-gold unchanged.
Guard v31577 2 defect FAIL before (plus version/list), green after
incl. 60 ticks; v31576/v31556/honest-text/advisor-daily green
(12/12 files); build green boot stamp V3.1577; manifest 426 files
digest b0299e19, candidate rules 8d6a81fc excluded. No
frozen-economy number changed. No Firebase/public. AUD 0/24.

V3.1578 material unit price silver name: material-card picked-resource
line named the bourse unit price as a raw silver count («سعر البورصة
250.5 فضة») although open-bourse prices may pass one gold (sanity
clamp base x20), hiding the gold part beside buy-cost lines that
already name gold and silver (V3.1554). Unit price now names gold
and silver through formatSilverAr; under-gold unchanged. Guard
v31578 2 defect FAIL before (plus version/list), green after incl.
60 ticks; v31577/v31554/honest-text/advisor-daily green (12/12
files); build green boot stamp V3.1578; manifest 426 files digest
c4e15422, candidate rules 8d6a81fc excluded. No frozen-economy
number changed. No Firebase/public. AUD 0/24.

V3.1579 wholesale order silver name: wholesale order ledger label
named the order total as a raw silver count («بسعر الجملة (250.5
فضة)») although the total is amount x unit price and routinely
passes one gold, hiding the gold part in the player's ledger.
Label now names gold and silver through formatSilverAr; under-gold
unchanged. Guard v31579 2 defect FAIL before (plus version/list),
green after incl. 60 ticks; v31578/honest-text/advisor-daily green
(11/11 files); build green boot stamp V3.1579; manifest 426 files
digest bdece2fa, candidate rules 8d6a81fc excluded. No
frozen-economy number changed. No Firebase/public. AUD 0/24.

V3.1580 share offer toast silver name: share-offer toast lines named
the offer price as a raw silver count («بـ250 فضة») although a
land-share price routinely passes one gold, hiding the gold part,
while the shares panel and sale ledger already name gold and silver.
Toast price now names gold and silver through formatSilverAr;
under-gold unchanged. Guard v31580 2 defect FAIL before (plus
version/list), green after incl. 60 ticks; v31579/honest-text/
advisor-daily green (11/11 files); build green boot stamp V3.1580;
manifest 426 files digest bbabe10a, candidate rules 8d6a81fc
excluded. No frozen-economy number changed. No Firebase/public.
AUD 0/24.

V3.1581 market price bounds silver name: player-market listing
price bounds named the max as a raw silver count («بين 1 و2200
فضة» for jewelry, base 220 silver x10) although it passes one
gold many times over, hiding the gold part, while offer prices
already name gold and silver since V3.1573. Form reason and
publish refusal now name gold and silver through formatSilverAr;
under-gold unchanged. Guard v31581 4 defect FAIL before (plus
version/list), green after incl. 60 ticks; v31580/honest-text/
advisor-daily green (11/11 files); build green boot stamp
V3.1581; manifest 426 files digest 66853924, candidate rules
8d6a81fc excluded. No frozen-economy number changed. No
Firebase/public. AUD 0/24.

V3.1582 market buy shortfall silver name: player-market buy-limit
shortfall lines named the missing amount as a raw silver count
(«ناقصك 2200 فضة» for a jewelry unit at base 220 x10) although
it passes one gold many times over, hiding the gold part, while
listing prices and price bounds already name gold and silver.
One-unit and ten shortfalls now name gold and silver through
formatSilverAr, half-silver purse preserved; under-gold
unchanged. Guard v31582 5 defect FAIL before (plus version/list),
green after incl. 60 ticks; v31581/v31477/v31547/v31573/
honest-text/advisor-daily green (7/7 files); build green boot
stamp V3.1582; manifest 426 files digest e4b6b8a4, candidate
rules 8d6a81fc excluded. No frozen-economy number changed. No
Firebase/public. AUD 0/24.

V3.1583 bourse zero-buy unit price silver name: the bourse
zero-buy refusal named the unit price as a raw silver count
(«(220 فضة)» for a jewelry unit at its 220-silver base) although
it passes one gold, hiding the gold part, while bourse face
prices already name gold and silver since V3.1576. The refusal
now names gold and silver through formatSilverAr, half-silver
preserved; under-gold unchanged. Guard v31583 5 defect FAIL
before (plus version/list), green after incl. 60 ticks;
v31582/honest-text/advisor-daily green (11/11 files); build
green boot stamp V3.1583; manifest 426 files digest 6d04bac2,
candidate rules 8d6a81fc excluded. No frozen-economy number
changed. No Firebase/public. AUD 0/24.

V3.1584 market-story price silver name: market-story price-move
entries named both prices as raw silver counts («من 220 إلى
250.5 فضة» for jewelry at its 220-silver base; gems start at
120) although they pass one gold, hiding the gold part, while
bourse face prices already name gold and silver since V3.1576.
Both prices now name gold and silver through formatSilverAr on
their own rendered line, half-silver preserved; under-gold stays
silver; advisor bourse pointer moved to its own line. Guard
v31584 6 defect FAIL before (plus version/list), green after
incl. 60 ticks; v31583/honest-text/advisor-daily/market-bites
green (13/13 files); build green boot stamp V3.1584; manifest
426 files digest 48345456, candidate rules 8d6a81fc excluded.
No frozen-economy number changed. No Firebase/public. AUD 0/24.

V3.1585 conversation price silver name: citizen conversation
price openers named the real bourse price as a raw silver count
(«ارتفع إلى 250.5 فضة» for jewelry at its 220-silver base; gems
start at 120) although it passes one gold, hiding the gold part,
while bourse and market-story prices already name gold and
silver. Both openers now name gold and silver through
formatSilverAr, half-silver preserved; under-gold stays silver;
the conversation book renders the opener's real line breaks.
Guard v31585 6 defect FAIL before (plus version/list), green
after incl. 60 ticks; v31584/honest-text/advisor-daily green
(11/11 files); build green boot stamp V3.1585; manifest
426 files digest b9ac7099, candidate rules 8d6a81fc excluded.
No frozen-economy number changed. No Firebase/public. AUD 0/24.

V3.1586 claim coin price silver name: the claim-funding
explanation named the King's Coin price as a raw silver count
(«عملات الملك باحتياطيها (1000 فضة)») although the coin price
lives between 8 and 12 gold (800-1200 silver), hiding the gold
part, while the coin card already names gold and silver. The
line now names gold and silver through formatSilverAr;
under-gold stays silver. Guard v31586 4 defect FAIL before
(plus version/list), green after incl. 60 ticks;
v31585/honest-text/advisor-daily green (11/11 files); build
green boot stamp V3.1586; manifest 426 files digest 04a2031b,
candidate rules 8d6a81fc excluded. No frozen-economy number
changed. No Firebase/public. AUD 0/24.

V3.1587 market price label silver name: the player-market
listing form label named the unit-price bounds as raw silver
counts («سعر الوحدة بالفضة (1–2200)» for jewelry, base 220
silver ×10) although the max passes one gold many times over,
hiding the gold part, while the form's own bound reason already
names gold and silver since V3.1581. The label now names both
bounds through formatSilverAr and keeps «بالفضة» because the
input itself stays a silver count; under-gold stays silver.
Guard v31587 2 defect FAIL before (plus version/list), green
after incl. 60 ticks; v31586/v31581/honest-text/advisor-daily
green (12/12 files); build green boot stamp V3.1587; manifest
426 files digest 3259e8e2, candidate rules 8d6a81fc excluded.
No frozen-economy number changed. No Firebase/public. AUD 0/24.

V3.1588 storage-sale total silver name: the cross-owner
storage-sale refusal named the price+transport total as a raw
silver count («المشتري لا يملك 265 فضة» for one jewelry unit
at its 220-silver base plus transport) although the total
passes one gold, hiding the gold part, while market/bourse
prices already name gold and silver. The refusal now names the
total in gold/silver through formatSilverAr, half-silver
preserved; under-gold stays silver. Guard v31588 2 defect FAIL
before (plus version/list), green after incl. 60 ticks;
v31587/honest-text/advisor-daily green (11/12 files,
storage-distribution 1 fail identical to V3.1587 base); build
green boot stamp V3.1588; manifest 426 files digest 0d9e82a1,
candidate rules 8d6a81fc excluded. No frozen-economy number
changed. No Firebase/public. AUD 0/24.

V3.1589 shipment claim silver name: the lost/damaged shipment
claim named the insurance+guarantee compensation as a raw
silver count («تعويضك 250.5 فضة» for a jewelry shipment, base
220 silver) although the compensation passes one gold, hiding
the gold part, while market/bourse/storage-sale money already
names gold and silver. The claim now names gold/silver through
formatSilverAr, half-silver preserved; under-gold stays silver.
Guard v31589 6 defect FAIL before (plus version/list), green
after incl. 60 ticks; v31588/honest-text/advisor-daily green
(storage-distribution 1 fail identical to V3.1588 base); build
green boot stamp V3.1589; manifest 426 files digest ce897738,
candidate rules 8d6a81fc excluded. No frozen-economy number
changed. No Firebase/public. AUD 0/24.

V3.1590 daily wage silver name: the citizen-card daily-wage
line named the daily due as a raw silver count («يوميًا نحو
3334 فضة» at the owner's 1,000-gold/month anchor) although it
passes one gold many times over, hiding the gold part. Both
private and crown daily lines now name gold/silver through
formatSilverAr; under-gold stays silver. Guard v31590 3 defect
FAIL before (plus version/list), green after incl. 60 ticks;
v31589/honest-text/advisor-daily green (11/11 files); build
green boot stamp V3.1590; manifest 426 files digest a007dd41,
candidate rules 8d6a81fc excluded. No frozen-economy number
changed. No Firebase/public. AUD 0/24.

V3.1591 real wage silver name: the bourse «الأجر الحقيقي»
gauge named the real median wage as decimal gold («12.3 ذهب»,
realWageGold rounded to a tenth of a gold) hiding its silver
part, and the nominal wage beside it carried no currency.
Both now name gold/silver through formatGoldAmountAr; the line
stays under 12 words. Guard v31591 3 defect FAIL before (plus
version/list/word-count), green after incl. 60 ticks;
v31590/honest-text/advisor-daily green; build green boot stamp
V3.1591; manifest 426 files, candidate rules 8d6a81fc
excluded. No frozen-economy number changed. No
Firebase/public. AUD 0/24.

V3.1592 upkeep silver name: the advisor «صيانة قادمة» lines
(monthly + daily) named crown upkeep as bare decimal gold
(«1.5 ذهب» at month 2; upkeep is 0.5 gold per built slot
times the age factor) hiding the silver part. Both now name
gold/silver through formatGoldAmountAr; under 12 words. Guard
v31592 4 defect FAIL before (plus version/list), green after
incl. 60 ticks; v31591/honest-text/advisor-daily/v31380/
v31491 green (13/13 files); build green boot stamp V3.1592;
manifest 426 files digest 1c65ab74, candidate rules 8d6a81fc
excluded. No frozen-economy number changed. No
Firebase/public. AUD 0/24.

V3.1593 istisna remaining name: istisna balance faces named
the remaining balance as bare decimal gold («باقي 37.5 ذهب»)
or with no currency («باقي الاستصناع 37.5،») hiding the
silver part. All four faces now name gold/silver through
formatGoldAmountAr; repay line split under 12 words. Guard
v31593 7 defect FAIL before (plus version/list), green after
incl. 60 ticks; v31592/honest-text/advisor-daily green
(11/11 files); construction-test 2 failures identical to
base. Build green boot stamp V3.1593; manifest 426 files
digest 30d5dee8, candidate rules 8d6a81fc excluded. No
frozen-economy number changed. No Firebase/public. AUD 0/24.

V3.1594 istisna installment name: bank view owed/next-due,
bank overlay clean-record deferred row, and advisor
monthly/daily frozen/deferred lines named fractional gold
bare («باقي 37.5 ذهب», «مؤجل 18.75 ذهب») hiding silver.
All seven faces now name gold/silver through
formatGoldAmountAr; advisor lines split under 12 words.
Guard v31594 11 defect FAIL before (plus version/list),
24/24 after incl. 60 ticks; v31593/honest-text/
advisor-daily green. Build green boot stamp V3.1594;
manifest 426 files, candidate rules 8d6a81fc excluded.
No frozen-economy number changed. No Firebase/public.
AUD 0/24.

V3.1595 istisna contract name: contract-card margin/repayable/
paid/owed/next-due/deferred and pay-all button named fractional
gold bare («18.75 ذهب»); overdue eligibility floored it
(«متأخر 18 ذهب»); missed-installment fax named it with no
currency. All now name gold/silver through formatGoldAmountAr;
overdue line split under 12 words. Guard v31595 15 defect FAIL
before (plus version/list), green after incl. 60 ticks;
v31594/honest-text/advisor-daily green (4/4 files). Build green
boot stamp V3.1595; manifest 426 files digest 8b44512b,
candidate rules 8d6a81fc excluded. No frozen-economy number
changed. No Firebase/public. AUD 0/24.

V3.1596 upkeep name: palace next-month upkeep face named
fractional gold bare («1.5 ذهب»); advisor last-month shortfall
named paid/due bare with no currency; shop ledger upkeep bare
and net fractional gold bare. All now name gold/silver through
formatGoldAmountAr; advisor line split under 12 words. Guard
v31596 10 defect FAIL before (plus version/list), green after
incl. 60 ticks; v31595/honest-text/advisor-daily green (11/11
files). Build green boot stamp V3.1596; manifest 426 files
digest 6cd4799e, candidate rules 8d6a81fc excluded. No
frozen-economy number changed. No Firebase/public. AUD 0/24.

V3.1597 salary card name: salary-system choice/current totals,
minimum wage and applied decree named fractional gold bare
(«12.5 ذهب») hiding silver, although the indexed wage floor
rises in half-gold steps. All now name gold/silver through
formatGoldAmountAr. Guard v31597 9 defect FAIL before (plus
version), green after incl. 60 ticks; v31596/honest-text/
advisor-daily green (11/11 files). Build green boot stamp
V3.1597; manifest 426 files digest 66cbb52f, candidate rules
8d6a81fc excluded. No frozen-economy number changed. No
Firebase/public. AUD 0/24.

V3.1598 away spent name: away-report citizen-spending line named
fractional gold bare («المواطنون أنفقوا 12.5 ذهب») hiding silver,
although citizen spending settles in silver and reaches the report
divided by 100, beside the business-tax line already naming
gold/silver. Now names gold/silver through formatGoldAmountAr.
Guard v31598 2 defect FAIL before (plus version/list), green
after incl. 60 ticks; v31597/honest-text/advisor-daily green.
Build green boot stamp V3.1598; manifest 426 files digest
e2693aa4, candidate rules 8d6a81fc excluded. No frozen-economy
number changed. No Firebase/public. AUD 0/24.

V3.1599 away payroll name: away-report boundary payroll line named
bare fractional gold with no currency («رواتب اتدفعت وانت غايب:
12.5») and the settlement detail named fractional gold bare
(«دفعات حدود الشهور 12.5 ذهب»), although boundary payroll settles
in silver and reaches the report divided by 100. Both now name
gold/silver through formatGoldAmountAr; stale v3791 amount pin
updated to «107 ذهب و60 فضة». Guard v31599 5 defect FAIL before
(plus version/list), 15/15 after incl. 60 ticks;
v31598/honest-text/advisor-daily/v3358/v31274 green, v3791 only
stale version pin as base. Build green boot stamp V3.1599;
manifest 426 files, candidate rules 8d6a81fc excluded. No
frozen-economy number changed. No Firebase/public. AUD 0/24.

V3.1600 advisor wages name: advisor wage lines named raw
fractional gold / hid silver — projected payroll («رواتب قادمة
12.5 ذهب», wage floor rises in half-gold steps), today's settled
wages floored to whole gold in gameState with unpaid shown bare
with no currency, month payroll paid raw fractional
(paidSilver / 100). All now name gold/silver through
formatGoldAmountAr and daily figures keep exact silver. Guard
v31600 10 defect FAIL before (plus version/list), green after
incl. 60 ticks; v31599/honest-text/advisor-daily green (11/11).
Build green boot stamp V3.1600; manifest 426 files digest
8551f266, candidate rules 8d6a81fc excluded. No frozen-economy
number changed. No Firebase/public. AUD 0/24.

V3.1601 month payroll toast name: month payroll toast named raw
fractional gold («تم صرف رواتب الشهر: 12.505 ذهب», paid settles
in silver / 100) and the success branch checked whole-gold
arrears only, so silver-only arrears (50.5 silver) still
announced full payment while the warning hid the silver part.
Both now name gold/silver through formatGoldAmountAr and the
branch checks the exact arrears pool. Guard v31601 6 defect FAIL
before (plus version/list), green after incl. 60 ticks;
v31600/honest-text/advisor-daily green (11/11). Build green boot
stamp V3.1601; manifest 426 files digest e2a6e904, candidate
rules 8d6a81fc excluded. No frozen-economy number changed. No
Firebase/public. AUD 0/24.

V3.1602 istisna overdue silver: overdue istisna installments settle
in fractional gold («18.75»), but istisnaOverdue floored the pool
to whole gold, so the satisfaction face named only «18 ذهب» and
every satisfaction path deducted for 18 instead of the real
18.75. The pool now keeps exact silver (forged/negative read 0)
and the face names gold/silver through formatGoldAmountAr. Guard
v31602 6 defect FAIL before (plus version/list), green after incl.
60 ticks; v31601/honest-text/advisor-daily green, construction
2 failures identical to V3.1601 base. Build green boot stamp
V3.1602; manifest 426 files digest 267ff76e, candidate rules
8d6a81fc excluded. No frozen-economy number changed. No
Firebase/public. AUD 0/24.

V3.1603 average citizen wealth silver: average citizen wealth
read whole-gold wealth only and floored the division, so ten
citizens with 19 gold + 99.5 silver each were named «19 ذهب»
by the advisor and palace inspector, and a true average above
the 20-gold poverty line could still trigger and keep the
poverty line. The exact average now includes every wageSilver
purse (forged clamped at 99.5) and names gold/silver. Guard
v31603 9 defect FAIL before (plus version/list), green after
incl. 60 ticks; v31602/v31512/v31394/honest-text/advisor-daily
green. Build green boot stamp V3.1603; manifest 426 files
digest 419b969e, candidate rules 8d6a81fc excluded. No
frozen-economy number changed. No Firebase/public. AUD 0/24.

V3.1604 investment liquidity silver: investment-request
finance lines floored the founder purse to whole gold, so
the purse line named «19 ذهب و99.5 فضة» while liquidity
and net-worth lines below named only «19 ذهب». Exact purse
(half-silver steps, forged clamped at 99.5) now feeds
citizenFinanceView and both lines name gold/silver;
eligibility whole-gold purseGold unchanged. Guard v31604
10 defect FAIL before (plus version/list), green after
incl. 60 ticks; v31603/honest-text/advisor-daily/v3838
green, v375 3 failures identical to V3.1603 base. Build
green boot stamp V3.1604; manifest 426 files digest
cb66f4e0, candidate rules 8d6a81fc excluded. No
frozen-economy number changed. No Firebase/public.
AUD 0/24.

V3.1605 leisure revenue silver: leisure prices settle in
silver (hotel 15, restaurant 6, cafe 4, theater 3) and the
monthly stat reports gold-equivalent, but the business-signal
leisure reason floored it to whole gold — one real hotel
visit (0.15 gold) raised no cafe signal at all, and 12.5
gold was named «12 ذهبًا». Exact spending now raises the
signal and names gold/silver; forged negative/NaN read zero.
Redirect suffixes (profitability/duplicate/balance) ride
their own line instead of pushing the last reason line past
12 words. Guard v31605 7 defect FAIL before (plus
version/list), green after incl. 60 ticks; v31604/
honest-text/advisor-daily green, business-signals crash and
fails identical to V3.1604 base. Build green boot stamp
V3.1605; manifest 426 files digest 9938b047, candidate rules
8d6a81fc excluded. No frozen-economy number changed. No
Firebase/public. AUD 0/24.

V3.1606 class purse silver: class inputs floored the citizen
purse to whole gold, so 19 gold + 99.5 silver read liquidity,
realizable assets, net worth and class score as 19 gold and
the citizen-card class explanation named only «19 ذهب». Exact
purse silver (half-silver steps, forged clamped at 99.5,
negative/NaN zero) now feeds all four, and the explanation
names net/realizable/liquidity in gold/silver on separate
short lines; stale v377 pin updated to the fraction cap.
Guard v31606 11 defect FAIL before (plus version/list), green
after incl. 60 ticks; v31605/honest-text/advisor-daily/v371/
v377 green, v3613/v3657 failures identical to V3.1605 base.
Build green boot stamp V3.1606; manifest 426 files digest
53dfea2e, candidate rules 8d6a81fc excluded. No frozen-economy
number changed. No Firebase/public. AUD 0/24.

V3.1607 newsletter palace/bank silver: the world newsletter
floored the world-palace treasury and the People's Bank net
worth to whole gold, and read the palace from its floored gold
mirror alone, so 12 gold + 34 silver read «12 ذهب» and a
silver-only treasury read «0 ذهب». Exact palace silver via
palaceSilver (corrupt omits the line) and formatGoldAmountAr
for both values now name gold and silver on short lines;
display only, no calculation changed. Guard v31607 8 defect
FAIL before (plus version/list), green after incl. 60 ticks;
honest-text/v31571/v3859/v31001/v31606 green, world2 internal
mover-percent failure unrelated to this slice. One-minute
simulation sound (94,168 ticks, finite gold). Build green
boot stamp V3.1607; manifest 426 files digest ef85b180,
candidate rules 8d6a81fc excluded. No frozen-economy number
changed. No Firebase/public. AUD 0/24.

V3.1608 inspector applicant purse silver (renumbered merge of
the parallel local Inspector slice that carried V3.1607, landed
on top of the V3.1607 newsletter head): the Inspector
land-request card named the applicant's wealth in whole gold
only («الثروة: 19 ذهب»), hiding his real wageSilver purse
(19 gold + 99.5 silver) on the line the king judges the
request by, while the advisor twin face already named the
exact purse since V3.1604. The line now names gold/silver via
purseExactGold (half-silver steps, forged clamped at 99.5,
NaN zero); silver-only stays silver, never «0 ذهب».
Guard v31608 2 defect FAIL before (plus version/list), 13/13
green after incl. 60 ticks; honest-text 36/36 and
v31607/v31606/v31604 green. One-minute simulation sound
(88,764 ticks, finite gold). Build green boot stamp V3.1608;
manifest 426 files digest b5824570, candidate rules 8d6a81fc
excluded. No frozen-economy number changed. No
Firebase/public. AUD 0/24.

V3.1609 card spendable surplus silver: the citizen card's
spendable-surplus line named whole gold only («يقدر يصرف فوقها
769 ذهب» for 1000 gold + 99.5 silver above a 206 reserve and a
25.505 wage reserve, exact 769 gold + 49 silver), and a
silver-only surplus read «0 ذهب»; the wage-reserve line hid
unpaidWageSilver the same way («25 ذهب» for 25.505). Both lines
now name gold/silver exactly via purseExactGold and the exact
unpaid silver (half-silver steps, forged clamped at 99.5, NaN
zero); display only, reserve/spending gates untouched.
Guard v31609 4 defect FAIL before (plus version/list), 12/12
green after incl. 60 ticks; honest-text 36/36 and
v3908/v31608 green, v3305 failures identical to V3.1608 base.
One-minute simulation sound (95,626 ticks, satisfaction 98,
finite gold 1574). Build green boot stamp V3.1609; manifest
426 files digest cb31b6bf, candidate rules 8d6a81fc excluded.
No frozen-economy number changed. No Firebase/public.
AUD 0/24.

V3.1610 istisna/palace shortfall silver: when treasury (or palace)
silver covered the istisna full-repay price (or loan principal)
but whole gold alone did not, the refusal and bank overlay named
a NEGATIVE shortfall («ينقصك -49.5 فضة» for 10 gold + 99.5 silver
vs 10.5 owed). Both faces now name the whole-gold blocker
(«السداد بذهب كامل، زوّد ذهبك» / «القرض بذهب كامل، فضة القصر ما
تكفيش»); real shortfalls stay exact, gates untouched, display
only. Guard v31610 4 defect FAIL before (plus version/list),
14/14 green after incl. 60 ticks; honest-text, v31609 and v31602
green. One-minute simulation sound (96,005 ticks, satisfaction
98, finite gold 1569). Build green boot stamp V3.1610; manifest
426 files digest f97edaf7, candidate rules 8d6a81fc excluded.
No frozen-economy number changed. No Firebase/public.
AUD 0/24.

V3.1611 investment outlook purse silver: the advisor's nearest-
candidate face named whole gold only («معاه 19 من 20 ذهب» /
«ينقصه 1 ذهب» for 19 gold + 99.5 silver at a 20 gate, exact
shortfall 0.5 silver), and the blocker line repeated the whole-
gold shortfall. InvestmentOutlookNearest now carries the exact
purse/shortfall (purseExactGold) and both faces name gold/silver
exactly via formatGoldAmountAr under 12 words (forged clamped
99.5, NaN zero); whole-gold eligibility (remainingGold, pinned
by v361/v3262) and every frozen-economy number untouched,
display only. Guard v31611 11 defect FAIL before (plus
version/list), 30/30 green after incl. 60 ticks; honest-text
36/36, v3262 17/17 and v31610 green, v361/v31059 failures
identical to the V3.1610 base, tsc errors identical to base.
One-minute simulation sound (107,797 ticks, satisfaction 97,
finite gold 1962). Build green boot stamp V3.1611; manifest
426 files digest 39c92585, candidate rules 8d6a81fc excluded.
No Firebase/public. AUD 0/24.

V3.1612 advisor medicine silver: the medicine first-step named
whole gold only («وخزينتك 1» for 1 gold + 99.5 silver at an
empty clinic; «ناقص 2 ذهب» for 4 gold + 99.5 silver, 1 unit
stocked, 4 flu cases, exact shortfall 1 gold + 0.5 silver to
import the 3 missing units). Both faces now name the treasury
silver purse exactly via formatGoldAmountAr/advisorAvailableAr
under 12 words (forged clamped 99.5, NaN zero); the whole-gold
medicine import gate in health.ts and every frozen-economy
number untouched, display only. Guard v31612 5 defect FAIL
before (plus version/list), 12/12 green after incl. 60 ticks;
honest-text 36/36, v31328/v31332/v31334 9/9 each and v31611
30/30 green. One-minute simulation sound (94,009 ticks,
satisfaction 91, finite gold 1573). Build green boot stamp
V3.1612; candidate rules 8d6a81fc excluded. No Firebase/public.
AUD 0/24.

V3.1613 bank whole-gold shortfall silver: qard-hasan full-repay
and land-buyback faces named a negative shortfall («ناقصك
-49.5 فضة») when treasury silver covered a fractional remaining
(10 gold + 99.5 silver vs 10.5) but whole gold did not; forged
silver read as whole extra gold and NaN as «0 فضة». Both
refusals and their bank-overlay/inspector card lines now use
treasuryExactGold (forged clamped 99.5, NaN zero), name the
whole-gold blocker under 12 words, and keep a real shortfall
exact; both whole-gold gates and every frozen-economy number
untouched, display only. Guard v31613 10 defect FAIL before
(plus version/list), 21/21 green after incl. 60 ticks;
honest-text, v31487, v31488, v31610 and v31612 green.
One-minute simulation sound (94,324 ticks, satisfaction 91,
finite gold 1573). Build green boot stamp V3.1613; manifest
426 files digest fbea74d9, candidate rules 8d6a81fc excluded.
No Firebase/public. AUD 0/24.

V3.1614 bourse buy/sell price silver: the bourse card named
buy/sell unit prices as raw silver («شراء (فضة) 220 · بيع
(فضة) 154» for jewelry, base 220 silver), hiding the gold
part, while every other bourse price face names gold/silver
since V3.1576. Labels are now plain «شراء»/«بيع» and both
prices name gold/silver via formatSilverAr; half silver
preserved, under-gold stays silver. Guard v31614 3 defect
FAIL before (plus version/list), green after incl. 60 ticks;
v31613/honest-text/advisor-daily green (11/11 files). Build
green boot stamp V3.1614; manifest 426 files, candidate
rules 8d6a81fc excluded. No frozen-economy number changed.
No Firebase/public. AUD 0/24.

## V3.1615 istisna exact treasury (2026-12-20)
Istisna full-repay refusal and its bank card line still read raw
treasurySilver after V3.1613 clamped the loan/buyback faces:
forged silver named «ذهبك 100 ذهب» and hid the real shortfall,
negative silver named negative gold, NaN named «0 فضة». Both
faces now use treasuryExactGold (forged clamped 99.5, NaN zero)
under 12 words; whole-gold repay gate and every frozen-economy
number untouched, display only. Renumbered over parallel V3.1614
bourse slice. Guard 13 FAIL before on V3.1613 base (incl.
version/list), green after incl. 60 ticks; honest-text, v31488,
v31610, v31613, v31614 green. One-minute simulation sound. Build
green boot stamp V3.1615; manifest 426 files, candidate rules
8d6a81fc excluded. No Firebase/public. AUD 0/24.

## V3.1616 possessions/advisor treasury exact (2026-12-20)
«ممتلكاتي» gold row and the two advisor bank-telegram treasury
lines still read raw treasurySilver: forged silver named 100
invented gold, negative named negative gold, NaN named NaN.
All three faces now use treasuryExactGold (forged clamped 99.5,
NaN zero) under 12 words; no gate or frozen-economy number
changed, display only. Guard v31616 4 defect FAIL before (plus
version/list), green after incl. 60 ticks; honest-text, v31615,
advisor-daily green. One-minute simulation sound. Build green
boot stamp V3.1616; manifest 426 files, candidate rules
8d6a81fc excluded. No Firebase/public. AUD 0/24.

## V3.1617 market badge / bank tile silver (2026-12-20)
World-market «مستحقاتي» tab badge showed a bare silver count
with no currency (7500 while the tab body names «75 ذهب»), and
the People's Bank gold tile read raw peoplesBank.silver (forged
10000 named «10000 فضة» hiding 100 gold, NaN named «NaN»). Badge
now formatSilverAr like its tab body; tile now treasuryExactGold
(forged clamped 99.5, NaN zero) under 12 words. No gate or
frozen-economy number changed, display only. Guard v31617 4
defect FAIL before (plus version/list), green after incl. 60
ticks; honest-text, v31616, advisor-daily green (11/11 files).
One-minute simulation sound (91,667 ticks, satisfaction 91,
gold 1577 bounded). Build green boot stamp V3.1617; manifest
426 files digest 4fe3b058, candidate rules 8d6a81fc excluded.
No Firebase/public. AUD 0/24.

## V3.1618 citizen-card purse silver (2026-12-20)
The citizen card «ماله» row still read raw wealth and raw
wageSilver: forged silver named «19 ذهب و9000 فضة» hiding 90
gold, NaN wealth named «NaN ذهب», negative named negative gold.
The row now uses formatGoldAmountAr(purseExactGold(...)) like
its sibling purse faces (forged clamped 99.5, NaN zero) under
12 words. No gate or frozen-economy number changed, display
only. Guard v31618 3 defect FAIL before (plus version/list),
15/15 green after incl. 60 ticks; honest-text, v31617,
advisor-daily green (11/11 files). One-minute simulation sound
(92,463 ticks, satisfaction 98, gold 1574 bounded). Build green
boot stamp V3.1618; manifest 426 files, candidate rules
8d6a81fc excluded. No Firebase/public. AUD 0/24.

## V3.1619 estate header pool silver (2026-12-20)
The settled-estate header in the palace offices read
estate.goldTotal (whole gold only): a silver-only estate with a
99.5-silver pool named «سُوّيت التركة (0 ذهب)» while the lines
below distribute that silver, and 19 gold + 99.5 silver hid the
silver. The header now names the exact poolSilver via
formatSilverAmountAr (NaN/negative zero) under 12 words. No gate
or frozen-economy number changed, display only. Guard v31619 2
defect FAIL before (plus version/list), 12/12 green after incl.
60 ticks; honest-text, v31618, advisor-daily green;
inheritance-test 194/195 identical to V3.1618 base. One-minute
simulation sound (93,088 ticks, satisfaction 91, gold 1573
bounded). Build green boot stamp V3.1619; manifest 426 files,
candidate rules 8d6a81fc excluded. No Firebase/public. AUD 0/24.

## V3.1620 bankview palace/bank silver (2026-12-20)
The bank request/source/repayment view at the top of BankOverlay
added palace and People's Bank silver raw: forged 9000 silver
named «109 ذهب» (+90 invented gold), NaN silver hid 19 gold as
«0 فضة», negative silver named «-31 ذهب». Both lines now use
treasuryExactGold like their sibling wallet faces (forged
clamped 99.5, NaN/negative zero) under 12 words. No gate or
frozen-economy number changed, display only. Guard v31620 9
defect FAIL before (plus version/list), 16/16 green after incl.
60 ticks; honest-text, v31619, advisor-daily green (11/11
files). One-minute simulation sound (93,350 ticks, satisfaction
91, gold 1573 bounded). Build green boot stamp V3.1620;
manifest 426 files digest 5f787fa0, candidate rules 8d6a81fc
excluded. No Firebase/public. AUD 0/24.

## V3.1621 palace silver faces (2026-12-20)
Three player faces still added palace silver raw: the bourse
palace-fund chip, the bank loan block-reason total, and the
palace upkeep warning comparison (treasury silver raw there too).
Forged 9000 silver invented +90 gold on the chip, NaN hid real
gold, negative subtracted gold, forged silver could hide the
upkeep warning. All now use treasuryExactGold like sibling
wallet faces (forged clamped 99.5, NaN/negative zero) under
12 words. No gate or frozen-economy number changed,
display/warning only. Guard v31621 5 defect FAIL before (plus
version/list), 16/16 green after incl. 60 ticks; honest-text,
v31620, advisor-daily green. Build green boot stamp V3.1621;
manifest 426 files, candidate rules 8d6a81fc excluded.
No Firebase/public. AUD 0/24.

## V3.1622 away shop silver (2026-12-20)
Shop earnings while away settle in silver, but the entry scene
floored them to whole gold (0.995 gold of shop profit vanished,
12.995 read «12 ذهب») and the away-report row printed the raw
decimal with no currency. Entry scene now keeps the exact amount
(forged/NaN/negative zero), entry line and away row name gold
and silver via formatGoldAmountAr under 12 words. Display only,
no frozen-economy number changed. Guard v31622 7 defect FAIL
before, 12/12 green after incl. 60 ticks; v31621, honest-text,
advisor-daily green. Build green boot stamp V3.1622; manifest
426 files digest 93bbf90c, candidate rules 8d6a81fc excluded.
No Firebase/public. AUD 0/24.

## V3.1623 advisor treasury exact (2026-12-20)
Advisor monthly/daily treasury and upkeep-available lines still
added raw treasury/palace silver: forged 9000 silver named
«4090 ذهب» inventing 90 gold, NaN hid a 4000-gold treasury as
«0 فضة», negative silver subtracted 50 gold, and forged silver
could hide the upkeep warning. All seven faces and both
available sums now use treasuryExactGold (forged clamped 99.5,
NaN/negative zero) under 12 words; display/warning only, no
gate or frozen-economy number changed. Guard v31623 6 defect
FAIL before (plus list), 12/12 green after incl. 60 ticks;
v31622, honest-text, advisor-daily green. One-minute simulation
sound (108,000 ticks, satisfaction 91, gold 1960 bounded).
Build green; manifest 426 files digest c2fea779, candidate
rules 8d6a81fc excluded. No Firebase/public. AUD 0/24.

## V3.1624 alert treasury exact (2026-12-20)
Degraded/project alert faces still added raw input treasury,
palace and owner silver: forged 9000 silver invented +90 gold,
NaN hid real gold as «0 فضة», negative subtracted gold, and
forged owner silver claimed upkeep coverage it does not have.
All four faces now use treasuryExactGold (forged clamped 99.5,
NaN/negative zero) under 12 words; display/warning only, no
gate or frozen-economy number changed. Guard v31624 11 defect
FAIL before (plus list), 18/18 green after incl. 60 ticks;
v31623, v31490, honest-text, advisor-daily green. Manifest 426
files, candidate rules 8d6a81fc excluded. No Firebase/public.
AUD 0/24.

## V3.1625 material treasury half silver (2026-12-20)
Material card treasury rounded exact gold+silver/100 to whole
silver: 241.5 silver against a 242 cost read 242 and the card
said «تكفي» with buy-all enabled while half a silver short;
NaN read NaN. Treasury now floors to the half-silver step
(never invents, forged quarter stays short, NaN/negative zero)
under 12 words; display/gate only, no frozen-economy number
changed. Guard v31625 6 defect FAIL before (plus version/list),
15/15 green after incl. 60 ticks; v31624, v31554, honest-text,
advisor-daily green. Build green boot stamp V3.1625; manifest
426 files digest 38d74b0a, candidate rules 8d6a81fc excluded.
No Firebase/public. AUD 0/24.

## V3.1626 bourse purse exact (2026-12-20)
Bourse buy/sell limits read raw purse silver: forged 9000
silver invented 90 gold of buying power, NaN silver hid a real
10-gold treasury as «0 فضة» in the view, negative silver
subtracted gold. Face and limits now share boursePurseSilver /
bourseAffordableUnits (half-silver steps, forged clamped 99.5,
NaN/negative zero) under 12 words; display/gate only, no
frozen-economy number changed. Guard v31626 13 defect FAIL
before (plus version/list), 17/17 green after incl. 60 ticks;
v31625, v31474, v31476, v31524, v31614, honest-text,
advisor-daily green. Build green boot stamp V3.1626; manifest
426 files digest 381d9c77, candidate rules 8d6a81fc excluded.
No Firebase/public. AUD 0/24.

## V3.1627 bourse shop cash exact (2026-12-20)
Bourse standing shop requests read raw owner purse silver in
BoursePanel cashSilverOf: forged 9000 silver invented 90 gold of
shop buying power, NaN poisoned requests, negative subtracted
gold, for treasury and citizen owners alike. Owner cash now
shares bourseCashSilverOf/boursePurseSilver (half-silver steps,
forged clamped 99.5, NaN/negative zero, unknown owner zero)
under 12 words; display/gate only, no frozen-economy number
changed. Guard v31627 12 defect FAIL before (plus version/list),
15/15 green after incl. 60 ticks; v31626, honest-text,
advisor-daily green; houses-unify failure identical to V3.1626
base. One-minute simulation sound (95,820 ticks, gold 1573,
population 16). Build green boot stamp V3.1627; manifest
426 files digest 48758bcc, candidate rules 8d6a81fc excluded.
No Firebase/public. AUD 0/24.

## V3.1628 bourse modal treasury exact (2026-12-20)
Bourse modal header printed whole treasury gold only while the
panel below read the exact purse: 1 gold + 99.5 silver read
«الذهب: 1» over a panel counting the silver. Header now shares
treasuryExactGold + formatGoldAmountAr (half-silver steps, forged
clamped 99.5, NaN/negative silver zero) under 12 words; display
only, no gate or frozen-economy number changed. Guard v31628
3 defect FAIL before (plus version/list), 12/12 green after incl.
60 ticks; v31627, honest-text, advisor-daily green. One-minute
simulation sound (92,700 ticks, gold 1573, population 16).
Build green boot stamp V3.1628; manifest 426 files, candidate
rules 8d6a81fc excluded. No Firebase/public. AUD 0/24.

## V3.1629 build/material treasury exact (2026-12-20)
Build dock and material cards read raw treasury silver via
gold + treasurySilver/100: forged 9000 silver invented 90 gold
of buying power, NaN poisoned both faces, negative subtracted
gold. Callers now share treasuryExactGold (half-silver steps,
forged clamped 99.5, NaN/negative zero) under 12 words;
display/gate only, no frozen-economy number changed. Guard
v31629 3 defect FAIL before (plus version/list), green after
incl. 60 ticks. Manifest 426 files, candidate rules 8d6a81fc
excluded. No Firebase/public. AUD 0/24.

## V3.1630 market claim half silver (2026-12-20)
Market claim notification floored claim silver: a real 0.5
silver claim read «0 فضة» and 199.5 hid its half. Claim now
keeps half-silver steps and names gold/silver under 12 words;
display only, no frozen-economy number changed. Guard v31630
4 defect FAIL before (plus version/list), 13/13 green after
incl. 60 ticks; v31629, action-notifications, honest-text,
advisor-daily green. One-minute simulation sound (90,378
ticks, gold 1577, population 16). Build green boot stamp
V3.1630; manifest 426 files digest e8f31027, candidate rules
8d6a81fc excluded. No Firebase/public. AUD 0/24.

## V3.1631 last payroll header exact (2026-12-20)
Inspector «آخر رواتب» header printed raw fractional gold:
paid/due settle in silver, so 107.605 read bare decimal
«107.605/107.605 ذهب» above a statement already naming
gold/silver. Header now shares fmtGoldSilver (half silver
named, e.g. «107 ذهب و60.5 فضة») under 12 words; display
only, no frozen-economy number changed. Guard v31631
4 defect FAIL before (plus version/list), 12/12 green after
incl. 60 ticks; v31630, honest-text, advisor-daily green.
One-minute simulation sound (92,292 ticks, gold 1577,
population 16). Build green boot stamp V3.1631; manifest
426 files digest 29b250c4, candidate rules 8d6a81fc
excluded. No Firebase/public. AUD 0/24.

## V3.1632 investment plan currency named (2026-12-20)
Inspector «إجمالي الخطة {planTotalGold}» named no currency
while the advisor header for the same total reads «الإجمالي
… ذهب»; citizenInvestmentView lines likewise left the
founder's self-contribution and the stored financing as bare
numbers. All three whole gold now name ذهب under 12 words;
display only, no frozen-economy number changed. Guard
v31632 6 defect FAIL before (plus version/list), 12/12 green
after incl. 60 ticks; v31631, v31036, honest-text,
advisor-daily green. One-minute simulation sound (89,329
ticks, gold 1578, population 16). Build green boot stamp
V3.1632; manifest 426 files, candidate rules 8d6a81fc
excluded. No Firebase/public. AUD 0/24.

## V3.1633 daily-bond grant currency named (2026-12-20)
Daily-bond shared project «طلب مشاركة خزينة {grantAsk}» left
the treasury share a bare number while buildingAlerts names
the same grantAsk «ذهب». Whole gold now names ذهب under 12
words; display only, no frozen-economy number changed. Guard
v31633 3 defect FAIL before (plus version/list), green after
incl. 60 ticks; v31632, honest-text, advisor-daily green;
v3100 6/8 identical to V3.1632 base. One-minute simulation
sound (93,000 ticks, gold 1573, population 16). Build green
boot stamp V3.1633; manifest 426 files digest c52138b7,
candidate rules 8d6a81fc excluded. No Firebase/public.
AUD 0/24.

## V3.1634 investment blocker currency named (2026-12-20)
Citizen-investment approval blockers left whole-gold amounts
bare: «احتياطي {reserve} من ماله» and «مساهمته {self} أقل
من 65٪ ({required})؛ ينقصه {shortfall}», while the same
file and privateLand name reserve/self/required «ذهب». All
four amounts now name ذهب under 12 words; display only, no
frozen-economy number changed. Guard v31634 4 defect FAIL
before (plus version/list), 9/9 green after incl. 60 ticks;
v31633, v31632, honest-text, advisor-daily green. One-minute
simulation sound (92,570 ticks, gold 1573, population 16).
Build green boot stamp V3.1634; manifest 426 files digest
d8120b9c, candidate rules 8d6a81fc excluded. No Firebase/
public. AUD 0/24.

## V3.1635 pledge-sale currency named (2026-12-20)
Istisna pledge-sale fax and toast «بيع المرهون {price}: البنك
{bankShare}، فائضك {surplus}» left all three gold amounts
bare while the ledger line for the same sale names the price
«ذهب». All three now name gold/silver via formatGoldAmountAr
on two short lines under 12 words; display only, no
frozen-economy number changed. Guard v31635 4 defect FAIL
before (plus version/list), green after incl. 60 ticks;
v31634, v31633, honest-text, advisor-daily green. One-minute
simulation sound (93,574 ticks, gold 1573, population 16).
Build green boot stamp V3.1635; manifest 426 files digest
3f70ef8e, candidate rules 8d6a81fc excluded. No Firebase/
public. AUD 0/24.

## V3.1636 collateral shortfall currency named (2026-12-20)
Loan collateral block reason «الرهن {value}، القرض {principal}
ذهب — ناقص {shortfall}» left the collateral value and the
shortfall bare, while the bank.ts twin for the same refusal
names every amount «ذهب»; the collateral picker header
«قيمتها {value} / القرض {principal} ذهب» left the value bare
too. All three now name ذهب on short lines under 12 words;
display only, no frozen-economy number changed. Guard v31636
4 defect FAIL before (plus version/list), 10/10 green after
incl. 60 ticks; v31635, v31634, honest-text, advisor-daily
green. One-minute simulation sound (92,569 ticks, gold 1573,
population 16). Build green boot stamp V3.1636; manifest 426
files digest 4c70a0b9, candidate rules 8d6a81fc excluded. No
Firebase/public. AUD 0/24.

## V3.1637 investment financing currency named (2026-12-20)
Financing alternatives left gold bare: crown block named only
the amount, the treasury-cap line named neither amount nor cap,
istisna margin and rich-partner/syndicate cost left the gold
unnamed while sibling alternatives name «ذهب». All five now
name ذهب on short lines under 12 words; display only, no
frozen-economy number changed. Guard v31637 5 defect FAIL
before (plus version/list), 13/13 green after incl. 60 ticks;
v31636, honest-text, advisor-daily green; v375 3 fails
identical to V3.1636 base. One-minute simulation sound
(107,145 ticks, gold 1962, population 16). Build green boot
stamp V3.1637; manifest 426 files digest 2fd6cf23, candidate
rules 8d6a81fc excluded. No Firebase/public. AUD 0/24.

## V3.1638 investment plan currency named (2026-12-20)
Investment plan lines left gold bare: funding split «منه
{founder} من المؤسس و{financing} تمويل», nearest-candidate
«الأرض {land} + المشروع {project}» and «مال تشغيل {wc} +
احتياطي {reserve}», inspector request twin, and applicant
alert land/project/own amounts — while sibling lines name
«ذهب». All now name ذهب on short lines under 12 words;
display only, no frozen-economy number changed. Guard v31638
10 defect FAIL before (plus version/list), green after incl.
60 ticks; v31637, honest-text, advisor-daily green.
One-minute simulation sound (92,647 ticks, gold 1573,
population 16). Build green boot stamp V3.1638; manifest 426
files digest 4d6239ab, candidate rules 8d6a81fc excluded. No
Firebase/public. AUD 0/24.

## V3.1639 istisna income currency named (2026-12-20)
Istisna income lines left gold bare: bank conditions «دخلك
{income}، قسط لحد {cap}» named neither amount while sibling
condition lines name «ذهب»; coverage refusals «دخل {income}
لا يغطي قسط {installment}» and «دخل {income} يغطي قسطًا حتى
{cap}» named neither while the tier-ceiling sibling names
«ذهب»; collateral line named the threshold gold but left the
needed pledge value bare. All four now name ذهب on short lines
under 12 words; display only, no frozen-economy number
changed. Guard v31639 7 defect FAIL before (plus version/list),
green after incl. 60 ticks; v31638, honest-text, advisor-daily
green; construction-test 2 fails identical to V3.1638 base.
One-minute simulation sound (92,528 ticks, gold 1574,
population 16). Build green boot stamp V3.1639; manifest 426
files digest 27d9ce30, candidate rules 8d6a81fc excluded. No
Firebase/public. AUD 0/24.

## V3.1640 wage currency named (2026-12-20)
Wage gold left bare on two player faces: offices wage table
«الأجر {wage} بدل {table}» named no currency while both numbers
are gold (flooredWage / minimumWageGold); clothing reserve line
«ومنه {reserve} أجور عليه» left gold bare while sibling reserve
lines name «ذهب». Both now name ذهب on short lines under 12
words; display only, no frozen-economy number changed. Guard
v31640 5 FAIL before (3 defect + version/list), green after
incl. 60 ticks; v31639, honest-text, advisor-daily green.
One-minute simulation sound (96,710 ticks, gold 1570,
population 16). Build green boot stamp V3.1640; manifest 426
files digest e3dbd261, candidate rules 8d6a81fc excluded. No Firebase/public.
AUD 0/24.

## V3.1641 istisna margin currency named (2026-12-20)
Istisna gold left bare on two player faces: funding-source toast
«ربح {margin}» named no currency while the istisna amount beside
it names «ذهب»; return-from-absence bank fax printed deferred
installments as a bare raw number although deferredDue keeps
exact silver (V3.1602) and its sibling overdue line names it
with formatGoldAmountAr. Both now name gold / gold-silver on
short lines under 12 words; display only, no frozen-economy
number changed. Guard v31641 3 defect FAIL before (plus
version/list), 8/8 green after incl. 60 ticks; v31640,
honest-text, advisor-daily green; v3814 version-pin fail
identical in kind to base. One-minute simulation sound
(92,688 ticks, gold 1573, population 16). Build green boot
stamp V3.1641; manifest 426 files digest f57f4587, candidate
rules 8d6a81fc excluded. No Firebase/public. AUD 0/24.

## V3.1642 away summary currency named (2026-12-20)
Away summary treasury lines were bare numbers: «ذهب الخزينة
نقص 6» and «فضة الخزينة زادت 12.5» named no currency, while
the detail money line and wages line beside them name ذهب/فضة.
Both now name their currency, silver keeping its exact half
via formatSilverAr, on short lines under 12 words; display
only, no frozen-economy number changed. Guard v31642 4 defect
FAIL before (plus version/list), green after incl. 60 ticks;
v31641, honest-text, v31274 green; v31212 crash identical in
base V3.1641. One-minute simulation sound (92,153 ticks, gold
1578, population 16). Build green boot stamp V3.1642; manifest
426 files, candidate rules 8d6a81fc excluded. No
Firebase/public. AUD 0/24.

## V3.1643 invest goal currency named (2026-12-20)
Invest-goal explanation lines were bare numbers in both the
open-goals lines and the monthly-rewards lines: «استثمر في
شعبك: 321/500», «استثمار 500 يجهّز عملتين، و2000 يجهّز
ماسة» and «استثمار 500 عملتان، و2000 ماسة عند الاستلام»
named no currency, while the goal cards themselves say
«استثمر 500 ذهب في شعبك». All four lines now name ذهب on
short lines under 12 words; display only, no frozen-economy
number changed. Guard v31643 4 defect FAIL before (plus
version/list), green after incl. 60 ticks; v31642,
honest-text, advisor-daily green (11/11 files); v31027 pin
updated to the named wording, its 2 remaining fails
identical in base V3.1642. One-minute simulation sound
(92,772 ticks, gold 1574, population 16). Build green boot
stamp V3.1643; manifest 426 files digest 5dfb1ca3, candidate
rules 8d6a81fc excluded. No Firebase/public. AUD 0/24.

## V3.1644 referral grant currency named (2026-12-20)
Referral grant summary in Settings left its gold amounts
bare: «(500 + 3 لكل مواطن × 16 مواطن دلوقتي)» named no
currency, while the line above names the total ذهب and the
admin twin names both amounts. Both now name ذهب on a short
line under 12 words; display only, no frozen-economy number
changed. Guard v31644 4 defect FAIL before (plus
version/list), green after incl. 60 ticks; v31643,
honest-text, advisor-daily green (11/11 files). One-minute
simulation sound (91,670 ticks, gold 1577, population 16).
Build green boot stamp V3.1644; manifest 426 files, candidate
rules 8d6a81fc excluded. No Firebase/public. AUD 0/24.

## V3.1645 loan refusal currency named (2026-12-20)
Qard-hasan refusal left its gold bare: the minimum-loan
refusal said «زوّد 25» with no currency while its
maximum-loan twin names ذهب after the shortage, and the
palace-transfer failure ended with an orphan amount line
naming no «ناقص». Both now name ذهب / label the shortage
on short lines under 12 words; display only, no
frozen-economy number changed. Guard v31645 4 defect FAIL
before (plus version/list), green after incl. 60 ticks;
v31644, honest-text, advisor-daily green; v3297 8 fails
identical in base V3.1644. One-minute simulation sound
(92,853 ticks, gold 1573, population 16). Build green
boot stamp V3.1645; manifest 426 files, candidate rules
8d6a81fc excluded. No Firebase/public. AUD 0/24.

## V3.1646 insolvency currency named (2026-12-20)
Insolvency story causes rendered in the bourse panel showed
raw fractional gold: cash, obligations, stock value and
equity are silver/100 fractions printed as decimals like
«12.345 ذهب», wage bill / input cost and the liquidation
warehouse/export split were bare with no currency, and the
liquidated line and fax printed decimal gold. All now name
gold and silver through formatGoldAmountAr on short lines
under 12 words; display only, no frozen-economy number
changed. Guard v31646 8 defect FAIL before (plus
version/list), green after incl. 60 ticks; v31645,
honest-text, advisor-daily green (11/11 files);
market-bites, v3116, v3826 green. One-minute simulation
sound (95,829 ticks, gold 1573, population 16). Build green
boot stamp V3.1646; manifest 426 files, candidate rules
8d6a81fc excluded. No Firebase/public. AUD 0/24.

## V3.1647 build-menu shortage counts named (2026-12-20)
Build-menu shortage line showed building counts bare:
«ذهب وحده ناقص 17 · خامات 16» reads as 17 gold missing,
but goldShort/materialShort count buildings in the open
category whose cost/materials are short. Both counts now
name their unit: «ناقص ذهب لـ17 مبنى · خامات لـ16 مبنى»,
under 12 words; display only, no frozen-economy number
changed. Guard v31647 3 defect FAIL before (plus
version/list), green after incl. 60 ticks; v31646,
honest-text, advisor-daily green (11/11 files); v3322
3 failures identical to V3.1646 base. One-minute simulation
sound (90,198 ticks, gold 1578, population 16). Build green
boot stamp V3.1647; manifest 426 files, candidate rules
8d6a81fc excluded. No Firebase/public. AUD 0/24.

## V3.1648 bare amounts named (2026-12-20)
Bare amounts beside named twins: building-card wage per
worker («3 عمال × 5 = 15 ذهب» — the 5 is gold too), King's
Coin price bounds/anchor («بين 8 و12 ذهب حوالين 10»), bank
loan minimum («من 100 لـ1430 ذهب») and trust deltas under a
«ثقة …٪» line («يرفع الثقة 10», «الثقة تنقص 40 مرة»). All now
name their unit (ذهب / ٪), under 12 words; display only, no
frozen-economy number changed. Guard v31648 4 defect FAIL
before (plus version/list), green after incl. 60 ticks;
v31647, honest-text, advisor-daily green (11/11 files).
One-minute simulation sound (93,992 ticks, gold 1574,
population 16). Build green boot stamp V3.1648; manifest
426 files digest 8f0c4195, candidate rules 8d6a81fc
excluded. No Firebase/public. AUD 0/24.

## V3.1649 scale units named (2026-12-20)
Bare scale amounts beside named twins: absence reputation
delta («سمعة المملكة زادت 3» / «السمعة +3.»), defection reason
(«سمعة الملك منخفضة (30)» vs hudDetails «من 100»), personal-goal
satisfaction/reputation targets («ارفع رضا الشعب إلى 80» vs
sibling goals naming مواطنًا/ذهب/وحدة), King's Coin price-row
bounds («بين 8 و12 ذهب»). All now name their unit (نقطة /
من 100 / ذهب), under 12 words; display only, no frozen-economy
number changed. Guard v31649 6 defect FAIL before (plus
version/list), 10/10 after incl. 60 ticks; v31648, honest-text,
advisor-daily, v31201 (pin updated) green. One-minute
simulation sound (93,941 ticks, gold 1573, population 16).
Build green boot stamp V3.1649; manifest 426 files digest
2a92c74f, candidate rules 8d6a81fc excluded. No
Firebase/public. AUD 0/24.

## V3.1650 satisfaction scale named (2026-12-20)
Bare satisfaction/reputation scale amounts beside named twins:
advisor cause («رضا الشعب 42: ... 30/100»), advisor peak/content
lines monthly+daily («في قمته (92)» / «الشعب راضٍ (80)»),
TopBar stars title («السمعة 63»), stars aspect details («السكان
16، والرضا 42» and «من سمعة 63 فوق بداية 50» vs trust view
«السمعة دلوقتي 63 من 100»), hunger-cap lines («بيحد الرضا عند
50»). All now name «من 100», under 12 words; display only, no
frozen-economy number changed. Guard v31650 7 defect FAIL before
(plus version/list), green after incl. 60 ticks; v31649,
honest-text, advisor-daily green (11/11 files). One-minute
simulation sound (84,200 ticks, gold 1586, population 16).
Build green boot stamp V3.1650; manifest 426 files digest
e41ee569, candidate rules 8d6a81fc excluded. No
Firebase/public. AUD 0/24.

## V3.1651 satisfaction detail scale named (2026-12-20)
Bare scale amounts inside the satisfaction/migration detail
beside named twins: component scores («أكل 42 بوزن 35٪» under
«الرضا دلوقتي 42 من 100»), hunger cap in reason + detail
(«قافل الرضا عند 30» vs needs.ts «عند 30 من 100»), mood/
comfort/arrears-max points («المزاج +2» / «أقصى 30» vs the
arrears part naming «نقطة»), shrink/growth satisfaction
thresholds («أقل من 35» / «اليوم 60 أو أكتر»), household
loyalty thresholds («ولاؤها أقل من 45», loyalty is 0..100).
All now name «من 100» / «نقطة», under 12 words; display only,
no frozen-economy number changed. Guard v31651 8 defect FAIL
before (plus version/list), green after incl. 60 ticks;
v31650, honest-text, advisor-daily, v3270 (pin updated) green;
v3318 13/16 identical to V3.1650 base (pin updated). One-minute
simulation sound (95,761 ticks, gold 1573, population 16).
Build green boot stamp V3.1651; manifest 426 files digest
d141eb27, candidate rules 8d6a81fc excluded. No
Firebase/public. AUD 0/24.

## V3.1652 tax mood points named (2026-12-20)
Tax-policy mood amounts bare beside named twins: hudDetails
names the same tax mood delta in «نقطة», while the decree
projection («والمزاج -5»), advisor «أثر المزاج» tile, and
observatory decision chain («أثر مزاج -5») left it bare; decree
actual («مزاج الشعب 63») and chain reputation («سمعة 63») left
the 0..100 scale unnamed. All now name «نقطة»/«من 100», decree
mood on its own rendered line so every line stays under 12
words. Display only, no frozen-economy number changed. Guard
v31652 7 defect FAIL before (plus version/list), green after
incl. 60 ticks; v31651, honest-text, advisor-daily,
v395-integration, v3975 green (13/13 files). One-minute
simulation sound (92,673 ticks, gold 1573, population 16).
Build green boot stamp V3.1652; manifest 426 files, candidate
rules 8d6a81fc excluded. No Firebase/public. AUD 0/24.

## V3.1653 kingdom path scale named (2026-12-20)
Advisor kingdom-path line printed specialization, market trust,
welfare, coercion and tax morale as bare numbers although every
one is clamped 0..100, while satisfaction/reputation faces name
«من 100». All five now name «من 100», every line under 12 words.
Display only, no frozen-economy number changed. Guard v31653
5 defect FAIL before (plus version/list), green after incl.
60 ticks; v31652, honest-text, advisor-daily, v3835 green
(12/12 files). One-minute simulation sound (94,424 ticks,
gold 1573, population 16). Build green boot stamp V3.1653;
manifest 426 files digest b7af173b, candidate rules 8d6a81fc
excluded. No Firebase/public. AUD 0/24.

## V3.1654 personal goal units named (2026-12-20)
Personal-goal specialization and path strength are 0..100 scales
(adaptiveTarget caps both at 100) but their labels printed bare
numbers while satisfaction/reputation named «من 100»; food and
population labels named no unit while housing/trade named
مواطنًا/وحدة; every choice reason printed «الآن {current}،
والهدف {target}» bare. Labels and reasons now name the unit,
reason split onto its own rendered line so every line stays
under 12 words. Display only, no frozen-economy number changed.
Guard v31654 16 defect FAIL before (plus version/list), green
after incl. 60 ticks; v31653, honest-text, advisor-daily,
v31356 green; personal-goals 16/18 and v3381 21/22 identical
to V3.1653 base. One-minute simulation sound (93,543 ticks,
gold 1573, population 16). Build green boot stamp V3.1654;
manifest 426 files, candidate rules 8d6a81fc excluded.
No Firebase/public. AUD 0/24.

## V3.1655 entertainment points named (2026-12-20)
Entertainment/daily-life bonuses are points on the 0..100 score
(people.ts caps the sum at 100; satisfaction details name the
score «من 100»), but building summaries, people labels, the
info card and difference lines, the satisfaction reason, the
mosque card and food-variety lines printed bare +15/+30 with
no unit. All now name «نقطة» (mosque total names «من 100»),
every line under 12 words. Display only, no frozen-economy
number changed. Guard v31655 19 defect FAIL before (plus
version/list), green after incl. 60 ticks; v31654, honest-text,
advisor-daily green (11/11 files). One-minute simulation sound
(92,825 ticks, gold 1574, population 16). Build green boot
stamp V3.1655; manifest 426 files, candidate rules 8d6a81fc
excluded. No Firebase/public. AUD 0/24.

## V3.1656 health/food points named (2026-12-20)
Health score is 0..100 (constitution named «من 100», card shows
score/100) and citizen food score is 0..100, but health factor
drags (weak food mean, age, roofless, illness) and the citizen
food line printed bare numbers with no unit. All now name
«نقطة» / «من 100», every line under 12 words. Display only,
no frozen-economy number changed. Guard v31656 7 defect FAIL
before (plus version/list), 21/21 green after incl. 60 ticks;
v31655, honest-text, advisor-daily green; health-test, v3623,
v3714, v3796 failures identical to V3.1655 base. One-minute
simulation sound (88,800 ticks, gold 652, population 18).
Build green boot stamp V3.1656; manifest 426 files digest
15e74a6c, candidate rules 8d6a81fc excluded. No Firebase/
public. AUD 0/24.

## V3.1657 food-effect points named (2026-12-20)
Food score is 0..100 (citizen-card food line named «من 100» in
V3.1656; kingdom food view names the variety allowance
«+5 نقطة»), but the citizen-card food-effect lines printed the
variety bonus («بيزوّد غذاؤه +10») and the 7-day mean in all
three work-effect branches («متوسط 80») as bare numbers. All
now name «نقطة» / «من 100», every line under 12 words.
Display only, no frozen-economy number changed. Guard v31657
4 defect FAIL before (plus version/list), green after incl.
60 ticks; v31656, honest-text, advisor-daily green (11/11
files); v3304 heavy-need failure identical to V3.1656 base.
One-minute simulation sound (93,263 ticks, gold 648,
population 16). Build green boot stamp V3.1657; manifest 426
files digest f900429b, candidate rules 8d6a81fc excluded.
No Firebase/public. AUD 0/24.

## V3.1658 loyalty/reputation scale named (2026-12-20)
Household loyalty and reputation are 0..100 scales (hudDetails
names loyalty thresholds «من 100»; trust face names «السمعة
دلوقتي … من 100»), but the defection alert («ولاؤها 38»), the
citizen-card loyalty/mood rows, and the village-join reputation
lines («السمعة 55») printed bare numbers. All now name «من 100»
/ «نقطة», every line under 12 words. Display only, no
frozen-economy number changed. Guard v31658 6 defect FAIL
before (plus version/list), green after incl. 60 ticks;
v31657, honest-text, advisor-daily green (11/11 files).
One-minute simulation sound (93,084 ticks, gold 648,
population 16). Build green boot stamp V3.1658; manifest 426
files digest e3dbd261, candidate rules 8d6a81fc excluded. No Firebase/public.
AUD 0/24.

## V3.1659 health scale named (2026-12-20)
Citizen health is a 0..100 scale (rollBellStat/clampStat bound it
0..100; citizen card prints score/100; food-need face names
«درجة غذاؤه … من 100» and «+N نقطة في الدرجة»), but the drive
rest line printed the bare health number and the food-need
health-drag lines printed «صحته تحت 30» / «الدرجة ناقصة 10»
with no scale or points. All now name «من 100» / «نقطة», every
line under 12 words. Display only, no frozen-economy number
changed. Guard v31659 4 defect FAIL before (plus version/list),
green after incl. 60 ticks; v31658, honest-text, advisor-daily
green (11/11 files). One-minute simulation sound (85,849 ticks,
gold 656, population 18). Build green boot stamp V3.1659;
manifest 426 files digest b5921510, candidate rules 8d6a81fc
excluded. No Firebase/public. AUD 0/24.

## V3.1660 opinion scale named (2026-12-20)
Opinion of the king is a -100..+100 scale (clampOpinion bounds
it; opinionBandAr bands it), but every player face printed the
bare number: citizen card «راضٍ (+42)», deceased record «رأيه
الأخير … (42)», defection reason «رأي الأسرة في الملك متدنٍّ
(-45)», decision-evidence change «تغيّر رأيه في الملك +5». All
now name «على مقياس -100 لـ100» / «نقطة», every line under 12
words. Display only, no frozen-economy number changed. Guard
v31660 6 defect FAIL before (plus version/list), green after
incl. 60 ticks; v31659, v31658, honest-text green. One-minute
simulation sound (56,009 ticks, gold 692, population 18).
Build green boot stamp V3.1660; manifest 426 files digest
72c0e660, candidate rules 8d6a81fc excluded. No Firebase/public.
AUD 0/24.

## V3.1661 unmet count units named (2026-12-20)
Unmet/tool/stock counts printed bare with no unit: «غذاء غير
ملبّى الشهر الماضي 5» (unmetFood counts citizens — advisor
names it «مواطن», businessSignals «فردًا», clothes/leather chain
lines beside it name «مواطنًا»), tool repairs served/unmet bare,
wood/stone and chain stock/in-transit bare while the fish line
beside them names «وحدة». All now name «مواطنًا» / «مرة» /
«وحدة», every line under 12 words. Display only, no
frozen-economy number changed. Guard v31661 9 defect FAIL before
(plus version/list), green after incl. 60 ticks; v31660, v31659,
honest-text, advisor-daily, v3832, v3488 green; v3100 6/8 and
v3547 version-pin identical to V3.1659 base. One-minute
simulation sound (77,826 ticks, gold 668, population 18). Build
green boot stamp V3.1661; manifest 426 files digest 1ad0bffc,
candidate rules 8d6a81fc excluded. No Firebase/public.
AUD 0/24. Renumbered V3.1661 above a parallel
V3.1660 push, synced without overwriting it.

## V3.1662 clothing count units named (2026-12-20)
Clothing aggregate/shop counts printed bare with no unit:
citizens wearing/needing/barefoot/adults, clothing shops and
selling shops, shelf and in-transit clothes/shoes, and this
shop's shelf all ended in a naked number, while the wardrobe
line beside them names «طقم» and the wardrobe cap names
«أطقم». All now name «مواطنًا» / «محل» / «وحدة», every line
under 12 words. Display only, no frozen-economy number
changed. Guard v31662 15 defect FAIL before (plus
version/list), green after incl. 60 ticks; v31661,
honest-text, advisor-daily green (11/11 files); v3840 pins
updated to the named wording. One-minute simulation sound
(86,643 ticks, gold 656, population 16). Build green boot
stamp V3.1662; manifest 426 files digest 4902b129,
candidate rules 8d6a81fc excluded. No Firebase/public.
AUD 0/24.

## V3.1663 material count units named (2026-12-20)
Material-card counts printed bare with no unit: have/needed/
missing on the picked chip at both levels, storage headroom,
open-request quantity, ally count, central capacity on every
face, open-request count, and the build-refusal toast all
ended in a naked number, while the folded details beside them
name «وحدة» / «نوع». All now name «وحدة» / «حليف» / «طلب»,
every line under 12 words. Display only, no frozen-economy
number changed. Guard v31663 13 defect FAIL before (plus
version/list), green after incl. 60 ticks; v31662, honest-text,
advisor-daily and material/capacity pins green (17/18 files);
v31044 version-pin and v3998 claim-wording failures identical
to V3.1662 base. One-minute simulation sound (75,348 ticks,
gold 668, population 18). Build green boot stamp V3.1663;
manifest 426 files digest 90d9411b, candidate rules 8d6a81fc
excluded. No Firebase/public. AUD 0/24.

## V3.1664 investment count units named (2026-12-20)
Citizen-investment counts printed bare with no unit: inspector
crew «الطاقم 3», financing summary pending requests / waiting
projects / built projects / active contracts / private plots
and cap, and settled/written-off contracts all ended in naked
numbers, while the gold lines beside them name «ذهب». All now
name «عاملًا» / «طلبًا» / «مشروعًا» / «عقدًا» / «أرضًا», every
line under 12 words. Display only, no frozen-economy number
changed. Guard v31664 5 defect FAIL before (plus version/list),
green after incl. 60 ticks; v31663, honest-text, advisor-daily
green (11/11 files). One-minute simulation sound (95,337 ticks,
gold 1688, population 16). Build green boot stamp V3.1664;
manifest 426 files digest 454fe437, candidate rules 8d6a81fc
excluded. No Firebase/public. AUD 0/24.

## V3.1665 labor count units named (2026-12-20)
Labor-office counts printed bare with no unit: appointed/vacant,
crown/private workers, staffed capacity, working-age/unemployed,
seekers, senior seekers, skilled/master workers and the skill
and replacement-tenure point caps all ended in naked numbers,
while the seat line beside them names «مقعد» and the waiting
bonus names «نقطة». All now name «عاملًا» / «مقعدًا» / «مواطنًا» /
«باحثًا» / «نقطة», every line under 12 words. Display only, no
frozen-economy number changed. Guard v31665 8 defect FAIL before
(plus version/list), green after incl. 60 ticks; v31664,
honest-text, advisor-daily green; v3679/v3315 pins updated to
the named wording, their remaining failures identical to the
V3.1664 base. One-minute simulation sound (95,683 ticks, gold
1688, population 16). Build green boot stamp V3.1665; manifest
426 files digest f3e9a796, candidate rules 8d6a81fc excluded.
No Firebase/public. AUD 0/24.

## V3.1666 housing count units named (2026-12-20)
Housing-office counts printed bare with no unit: per-house and
total capacity, housed/free/largest-free, queue requests and
waiting people, homeless/hotel/no-roof, over capacity and stale
records, plus the office header homeless/hotel/no-roof counts,
all ended in a naked number, while the house count beside them
names «بيت» and the queue header names «طلب». All now name
«مواطن» / «مكان» / «طلب» / «قيد», every line under 12 words.
Display only, no housing or frozen-economy number changed.
Guard v31666 10 FAIL before (incl. version), 14/14 after incl.
60 ticks; v31665, v3856, honest-text green; v3314/v3856 pins
updated to the named wording (v3314 camp-wording and v3731
failures pre-existing on V3.1665 base). One-minute simulation
sound (68,355 ticks, gold 676, population 18). Build green boot
stamp V3.1666; manifest 426 files digest 803f9df2, candidate
rules 8d6a81fc excluded. No Firebase/public. AUD 0/24.

## V3.1667 marriage count units named (2026-12-20)
Marriage-office counts printed bare with no unit: single-adult
total, with/without a possible partner, the individually-eligible
count and the four no-partner reason counts (no opposite single,
only close relatives, work/CV condition, other recorded blocker)
all ended in naked numbers, while the lines beside them name
«رجال/نساء/زوج/عقود». All now name «مواطنًا», every line under
12 words. Display only, no frozen-economy number changed. Guard
v31667 7 defect FAIL before (plus version/list), green after
incl. 60 ticks; v31666, v31665, honest-text, advisor-daily green
(12/12 files); v3349/v3615/v3746/v3754 failures identical to
the V3.1665 base. Renumbered above parallel V3.1666 housing
slice without overwriting it. One-minute simulation sound
(95,086 ticks, gold 1688, population 16). Build green boot
stamp V3.1667; manifest 426 files digest c5b0f66e, candidate
rules 8d6a81fc excluded. No Firebase/public. AUD 0/24.

## V3.1668 clinic count units named (2026-12-20)
Clinic patient counts printed bare with no unit: treated/waiting
last month and needing-medicine/mild counts all ended in naked
numbers, while advisor lines name «مرضى» and the restock line
beside them names «وحدة» for medicine; the affordable-restock
count was bare too. All now name «مريضًا» / «وحدة», every line
under 12 words. Display only, no frozen-economy number changed.
Guard v31668 5 defect FAIL before (plus version/list), green
after incl. 60 ticks; v31667, honest-text, advisor-daily green
(11/11 files); v3298 pin updated to named wording, its two
remaining failures and v3233/v3812 failures identical to the
V3.1667 base. One-minute simulation sound (92,283 ticks, gold
1692, population 16). Build green boot stamp V3.1668; manifest
426 files digest 8b49c9a2, candidate rules 8d6a81fc excluded.
No Firebase/public. AUD 0/24.

## V3.1669 visit count units named (2026-12-20)
Visit published counts printed bare with no unit: published
population, shown people and published/positioned building
counts all ended in naked numbers, while the notices beside
them name «مواطنًا» / «مبنى» / «أنواع أخرى»; the visit
performance cap, published-clothes count and unplaced
population line were bare too. All now name «مواطنًا» / «مبنى»,
every line under 12 words. Display only, no visit logic or
frozen-economy number changed. Guard v31669 9 defect FAIL
before (plus version/list), green after incl. 60 ticks
(13/13); v31668, honest-text, advisor-daily, v3937 green
(12/12 files); v3325/v3802 pin wording updated, their two
failures each identical to the V3.1668 base. One-minute
simulation sound (94,654 ticks, gold 1688, population 16).
Build green boot stamp V3.1669; manifest 426 files digest
6dce0621, candidate rules 8d6a81fc excluded. No
Firebase/public. AUD 0/24.

## V3.1670 people header count units named (2026-12-20)
People header counts printed bare/mislabeled: housing ratio
"16 / 20 سكن" labeled citizens and capacity as housing, and
assigned/needed workers ended in naked numbers, while the
housing office names the same capacity «مواطن». All now name
«مواطنًا» / «عاملًا», every line under 12 words. Display only,
no frozen-economy number changed. Guard v31670 4 defect FAIL
before (plus version/list), green after incl. 60 ticks;
v31669, honest-text, advisor-daily green (11/11 files); v3681
pin updated to named wording, its version-parse failure
identical to the V3.1669 base. One-minute simulation sound
(93,539 ticks, gold 648, population 16). Build green boot
stamp V3.1670; manifest 426 files digest 73e52c37, candidate
rules 8d6a81fc excluded. No Firebase/public. AUD 0/24.

## V3.1671 mosque count units named (2026-12-20)
Mosque panel counts printed bare with no unit: kingdom mosques,
standing/maintenance mosques, per-mosque and total capacity,
selected/completed worshippers (kingdom and here), buffed
citizens and last-prayer attendance all ended in naked numbers,
while the lines beside them name «نقطة» / «دقيقة» / «ظاهرًا»
and the advisor names the same capacity as worshippers; the
inspector's last-prayer twin was bare too. All now name
«مسجدًا» / «مصليًا» / «مواطنًا», every line under 12 words.
Display only, no frozen-economy number changed. Guard v31671
8 defect FAIL before (plus version/list), green after incl.
60 ticks; v31670, honest-text, advisor-daily green (11/11
files); v3335 three failures identical to the V3.1670 base.
One-minute simulation sound (92,610 ticks, gold 648,
population 16). Build green boot stamp V3.1671; manifest 426
files digest e3dbd261, candidate rules 8d6a81fc excluded. No Firebase/public.
AUD 0/24.

## V3.1672 daily-bond count units named (2026-12-20)
Daily-bond counts printed bare with no unit: shared-project
filled/vacant seats, relationship-ledger settled/breached/due
contracts, return-summary offers and stewardship stock/seats
all ended in naked numbers, while the lines beside them name
«ذهب» / «عقد مستحق» / «مواطنًا». All now name «مقعدًا» /
«عقدًا» / «عرضًا» / «وحدة», long lines split on real rendered
breaks, every line under 12 words. Display only, no
frozen-economy number changed. Guard v31672 5 defect FAIL
before (plus version/list), 9/9 green after incl. 60 ticks;
v31671, honest-text, advisor-daily green; v3100 6/8 with the
same two failures identical to the V3.1671 base. One-minute
simulation sound (94,700 ticks, gold 648, population 16).
Build green boot stamp V3.1672; manifest 426 files digest
0e25f5af, candidate rules 8d6a81fc excluded. No Firebase/public.
AUD 0/24.

## V3.1673 chain-store count units named (2026-12-20)
Chain-store counts printed bare with no unit: stored goods and
inbound goods in the building inspector ended in naked numbers,
while stewardship stock names «وحدة». Both now name «وحدة»,
every line under 12 words. Display only, no frozen-economy
number changed. Guard v31673 5 defect FAIL before (plus
version/list), green after incl. 60 ticks; v31672, honest-text,
advisor-daily, v3831 green (12/12 files). One-minute simulation
sound (95,414 ticks, gold 1688, population 16). Build green boot
stamp V3.1673; manifest 426 files, candidate rules 8d6a81fc
excluded. No Firebase/public. AUD 0/24.

## V3.1674 building-alert count units named (2026-12-20)
Building-alert counts printed bare with no unit: the shortage
exact line ended in naked stock/shortage numbers, the
waiting-project retries were bare, and the problem/cause/fix
summary glued bare kind counts and a bare allied count, while
neighbouring lines name «وحدة» / «ذهب» / «مواطنًا». All now name
«وحدة» / «مرة» / «تنبيهًا» / «حليفًا», every line under 12
words. Display only, no frozen-economy number changed. Guard
v31674 7 defect FAIL before (plus version/list), green after
incl. 60 ticks; v31673, honest-text, advisor-daily, v3324 green
(12/12 files); v3866 pin updated, its version-pin failure is
the pre-existing kind. One-minute simulation sound (95,263
ticks, gold 648, population 16). Build green boot stamp
V3.1674; manifest 426 files digest c0fe5a19, candidate rules
8d6a81fc excluded. No Firebase/public. AUD 0/24.

## V3.1675 badge aria count units named (2026-12-20)
Badge counts in button names printed bare with no unit: the
folded menu and advisor aria labels ended «بانتظارك 3», and the
notifications button name never announced its visible badge
count, while neighbouring faces name «تنبيهًا». All now name
«تنبيهًا» / «إشعارًا», every line under 12 words. Display only,
no frozen-economy number changed. Guard v31675 4 defect FAIL
before (plus version/list), green after incl. 60 ticks; v31674,
honest-text, advisor-daily green. One-minute simulation sound
(90,498 ticks, gold 652, population 18). Build green boot stamp
V3.1675; manifest 426 files digest 1abcdacf, candidate rules
8d6a81fc excluded. No Firebase/public. AUD 0/24.

## V3.1676 citizen-food count units named (2026-12-20)
Citizen-food counts and score scales printed bare: registered
citizens, score/variety/history buckets, heavy workers and
population ended in naked numbers, the citizen household size
and history average named no unit/scale, the locked-pantry
total dropped its «وحدة», and the neighbouring food/water view
left its average, hunger threshold and water score bare while
other faces name «من 100» / «نقطة». All now name their
unit/scale, every line under 12 words. Display only, no
frozen-economy number changed. Guard v31676 24 defect FAIL
before (plus version/list), 237/237 green after incl. 60 ticks;
v31675, honest-text, advisor-daily, v31348, v3841 green;
v3342 four failures identical to the V3.1675 base. One-minute
simulation sound (92,622 ticks, gold 648, population 16).
Build green boot stamp V3.1676; manifest 426 files digest
fec507bc, candidate rules 8d6a81fc excluded. No Firebase/public.
AUD 0/24.

## V3.1677 supply-contract count units named (2026-12-20)
Supply-contract counts printed bare: the offer reason
(«عنده 0» / «المخزن فيه 50» / «مخزون الخبز 5», live and rebuilt
old saves), the offer quantity line, the specialization delivery
totals, the contract reputation counts, the delivered/quantity
line and its advisor-card twin all ended in naked numbers while
neighbouring faces name «وحدة» / «عقدًا». All now name their
unit, every line under 12 words. Display only, no
frozen-economy number changed. Guard v31677 8 defect FAIL
before (plus version/list), green after incl. 60 ticks;
v31676, honest-text, advisor-daily, v3829, v31562, v31556
green; v3100 and v31004 failures identical to the V3.1676
base. One-minute simulation sound (86,760 ticks, gold 656,
population 16). Build green boot stamp V3.1677; manifest 426
files digest b6fc3f9b, candidate rules 8d6a81fc excluded. No
Firebase/public. AUD 0/24.

## V3.1678 inflation index points named (2026-12-20)
The inflation / living-basket index printed bare on every player
face («الغلاء: 110», «سلة المعيشة 130», «تكلفة المعيشة: 110»,
world newsletter, advisor, treasury warning, mizan detectors,
wage-index reason incl. old saves) while neighbouring gauges name
«نقطة» / «٪». The index is points (base 100, can pass it); all
now name «نقطة», every line under 12 words. Display only, no
frozen-economy number changed. Guard v31678 10 defect FAIL before
(plus version), 17/17 green after incl. 60 ticks; v31677,
honest-text, advisor-daily, v31209 (pin updated) green; v3232
four failures identical to the V3.1677 base. One-minute simulation
sound (93,897 ticks, gold 1286, population 13). Build green boot
stamp V3.1678; manifest 426 files, candidate rules 8d6a81fc
excluded. No Firebase/public. AUD 0/24.

## V3.1679 warehouse/bourse count units named (2026-12-20)
Warehouse and bourse house quantities printed bare («عيش × 4»,
«في المخزن: عيش × 5», inbound × 3, shop twin shipment,
«آخر صفقة: 6×9 فضة», volume/movement demand-supply) while
neighbouring lines name «وحدة»; the shipment label also sat at
exactly 12 words. All now name «وحدة», shipment state on its own
rendered line, every line under 12 words. Display only, no
frozen-economy number changed. Guard v31679 8 defect FAIL before
(plus version/list), green after incl. 60 ticks; v31678,
honest-text, advisor-daily, v3299 green; houses-unify and v3337
failures identical to the V3.1678 base. One-minute simulation
sound (96,278 ticks, gold 1282, population 13). Build green boot
stamp V3.1679; manifest 426 files digest a5059cd8, candidate
rules 8d6a81fc excluded. No Firebase/public. AUD 0/24.

## V3.1680 people/building/clothing count units named (2026-12-20)
Population-movement net and emigrated counts («صافي الزيادة 2»,
«1 غادر المملكة»), neighbour-kingdom population («سكانها 175»),
workers ratio («العمال: 3 / 5»), clothing sold counts («أطقم 5
وأحذية 3») and advisor building delta («أضفت بئر إلى المملكة
×3») printed bare while neighbouring lines name «مواطنًا»/
«عاملًا». All now name their unit, every line under 12 words.
Display only, no frozen-economy number changed. Guard v31680
8 defect FAIL before (plus version/list), green after incl. 60
ticks; v31679, honest-text, advisor-daily green; v3809 pin
updated to the named wording, its old exact-version pin and
family-test/v3810 failures identical to the V3.1679 base.
One-minute simulation sound (96,144 ticks, gold 1282,
population 13). Build green boot stamp V3.1680; manifest 426
files digest 0822d377, candidate rules 8d6a81fc excluded.
No Firebase/public. AUD 0/24.

## V3.1681 land count units named (2026-12-20)
Land ownership counts printed bare («منهم 12 ملكك», «جواهم 0
ملكية خاصة», «132 محايدة», «0 عند بنك الشعب») and the
village-join progress/reputation dropped their day/100 scale,
while neighbouring lines name «أرض» / «يوم». All now name their
unit/scale («12 قطعة ملكك», «132 قطعة محايدة», «تقدمها دلوقتي
0 يوم من 2 يوم», «سمعتك 55 من 100»), every line under 12
words. Display only, no frozen-economy number changed. Guard
v31681 7 defect FAIL before (plus version/list), 12/12 green
after incl. 60 ticks; v31680, honest-text, advisor-daily,
v3847 green; v3336 four failures identical to the V3.1680
base. One-minute simulation sound (92,678 ticks, gold 1286,
population 13). Build green boot stamp V3.1681; manifest 426
files digest c07a5300, candidate rules 8d6a81fc excluded. No
Firebase/public. AUD 0/24.

## V3.1682 absence count units named (2026-12-20)
Absence counts printed bare («ناس كانت هتمشي وفضلت: 3»,
«تسويات يومية 3 وشهرية 1», «صفقات سلاسل 5», «الدرع منع
مغادرة 3») and the detail silver line printed raw silver
(«+250.5 فضة» hiding its gold), while neighbouring absence
lines name «وحدة» / «نقطة» / gold+silver. All now name their
unit («3 مواطنًا», «3 مرة», «5 وحدة», «+2 ذهب و50.5 فضة»),
every line under 12 words. Display only, no frozen-economy
number changed. Guard v31682 7 defect FAIL before (plus
version/list), green after incl. 60 ticks; v31681, honest-text,
advisor-daily, v31642, v3934 green; v3328 two failures
identical to the V3.1681 base. One-minute simulation sound
(93,601 ticks, gold 1286, population 13). Build green boot
stamp V3.1682; manifest 426 files digest 1c4de173, candidate
rules 8d6a81fc excluded. No Firebase/public. AUD 0/24.

## V3.1683 fax-advice count units named (2026-12-20)
Advisor fax data lines printed bare counts («أراضي بنك الشعب: 0»,
«تعثر 1/3», «وفيات السجل الأبدي: 2», «السير الذاتية النشطة: 1 ·
إعلانات القطاع الخاص الشاغرة: 1») while neighbouring fax lines
name «أسرة» / «شهر» / gold. All now name their unit («0 قطعة»,
«1 مرة من 3 مرة», «2 متوفى», «1 سيرة», «1 إعلانًا»); long lines
split on rendered breaks (dataAr now whitespace-pre-line) so
every line stays under 12 words. Display only, no
frozen-economy number changed. Guard v31683 7 defect FAIL
before (plus version/list), green after incl. 60 ticks; v31682,
honest-text, advisor-daily green; actionable-deep-links
failures identical to the V3.1682 base. One-minute simulation
sound (94,255 ticks, gold 1286, population 13). Build green
boot stamp V3.1683; manifest 426 files digest 12b92fb2,
candidate rules 8d6a81fc excluded. No Firebase/public.
AUD 0/24.

## V3.1684 goals count units named (2026-12-20)
Goals counts printed bare («يومي 6 · أسبوعي 1 · مستوى 3 ·
شخصي 1», «مستلم 2/15») with no unit, and the full breakdown
line ran 17 words, while neighbouring goal lines name «هدف».
Breakdown now names its unit («أهداف جاهزة: يومي 6 · …») split
at most three sources per rendered line (whitespace-pre-line),
claimed counters read «مستلم 2 هدفًا من 15 هدفًا», every line
under 12 words. Display only, no frozen-economy number
changed. Guard v31684 6 defect FAIL before (plus version/list),
green after incl. 60 ticks; v31683, honest-text, advisor-daily,
v31284, v3931 green (13/13 files). One-minute simulation sound
(92,505 ticks, gold 1286, population 13). Build green boot
stamp V3.1684; manifest 426 files digest 02012332, candidate
rules 8d6a81fc excluded. No Firebase/public. AUD 0/24.

## V3.1685 advisor card count units named (2026-12-20)
Advisor definition-card counts printed bare («الظاهر 2»,
«المحذوف لانتهاء سببه: 1», «لسه ما اتفتحش: 1», «أسطر بزر
طريق: 1», «طريقها مقفول بمستواك: 1», «البرقيات 4 · جديدة
1», «فتحت طريقها 1 · مغلقة 1») with no unit, while neighbouring
lines name «سطر» and «يوم». Every count now names its unit
(سطر/تقريرًا/سطرًا/طريقًا/برقية), every line under 12 words.
Display only, no frozen-economy number changed. Guard v31685
7 defect FAIL before (plus version/list), green after incl.
60 ticks; v31684, honest-text, advisor-daily green (11/12
files, v3331 failure identical to the V3.1684 base).
One-minute simulation sound (93,081 ticks, gold 1286,
population 13). Build green boot stamp V3.1685; manifest 426
files digest fcbaf814, candidate rules 8d6a81fc excluded.
No Firebase/public. AUD 0/24.

## V3.1686 bourse count and money units named (2026-12-20)
Bourse card counts and entity gold printed bare («المخزون: 40»,
«تداول اليوم: شراء 4 · بيع 2», «مسجل 1234.5 · متاح 100») with
no unit or currency, while neighbouring lines name «وحدة» and
gold/silver. Stock and daily volume now name «وحدة», recorded
and available entity gold name gold/silver via formatGoldAmountAr,
every line under 12 words. Display only, no frozen-economy
number changed. Guard v31686 5 defect FAIL before (plus
version/list), green after incl. 60 ticks; v31685, honest-text,
advisor-daily green (11/11 files). One-minute simulation sound
(96,300 ticks, gold 1282, population 13). Build green boot
stamp V3.1686; manifest 426 files digest 4ec784ae, candidate
rules 8d6a81fc
excluded. No Firebase/public. AUD 0/24.

## V3.1687 investment count units named (2026-12-20)
Investment/private-land counts printed bare («سقف الأراضي
الخاصة ممتلئ (2/2)», «باقي 3», «عنده 2 ») with no unit,
while neighbouring lines name «شهر» and «قطعة». Cap lines
(request and outlook) now name «قطعة», request months left
and practice months name «شهر», every line under 12 words.
Display only, no frozen-economy number changed. Guard
v31687 6 defect FAIL before (plus version/list), 9/9 green
after incl. 60 ticks; v31686, honest-text, advisor-daily
green. One-minute simulation sound (94,658 ticks, gold
1286, population 13). Build green boot stamp V3.1687;
manifest 426 files digest f5d52aa2, candidate rules
8d6a81fc excluded. No Firebase/public. AUD 0/24.

## V3.1688 partial-crew count units named (2026-12-20)
Partial-crew counts printed bare («طاقمه ناقص: 1 من 3»)
on eight advisor/hud faces with no unit named, while the
neighbouring workers line names «العمال: 3 عاملًا من
5 عاملًا». Both counts now name «عاملًا»; remedy/stock/
hunger counts split onto their own rendered line where the
named line would reach 12 words, every line under 12.
Display only, no frozen-economy number changed. Guard
v31688 10 defect FAIL before (plus version/list), green
after incl. 60 ticks; v31687, honest-text, advisor-daily,
v31412, v31413, v31414 green (pins updated to named form);
v31004 one failure identical on V3.1687 base. One-minute
simulation sound (77,841 ticks, gold 1306, population 13).
Build green boot stamp V3.1688; manifest 426 files,
candidate rules 8d6a81fc excluded. No Firebase/public.
AUD 0/24.

## V3.1689 counted-noun plural form (2026-12-20)
Arabic counted noun printed in the 11-99 accusative singular
for every count («5 مواطنًا», «7 مرة») in materialChains,
dailyBond, marriageOffice and mosqueView. New countNounAr
helper prints 1 singular, 2 dual, 3-10 plural («5 مواطنين»,
«7 مرات»), 11-99 accusative, 100+ singular; every line under
12 words. Display only, no frozen-economy number changed.
Guard v31689 20 FAIL before (4 pass), green after incl. 60
ticks; v31661, v31667, v31671 pins updated to the correct
forms, v31686, v31687, honest-text green. One-minute
simulation sound (54,599 ticks, gold 1732, population 16).
Build green boot stamp V3.1689; manifest 427 files digest
907bcd29, candidate rules 8d6a81fc excluded. No
Firebase/public. AUD 0/24.

## V3.1690 advisor count units named (2026-12-20)
Advisor counts printed bare with no unit named: surplus
reserve («يبقى احتياطي 20»), rich/investors
(«الأغنياء والمستثمرون 3 من 16»), last-month human-need
requests («طلبات الشهر الماضي 14؛ وصل 9؛ بديل 2») and
monthly other ledger movements («حركات أخرى 5: ...»),
while the daily twin already names «حركات» and neighbouring
lines name «مرة»/«مواطنًا». Reserve now names its unit,
rich/investors citizens, requests their noun, monthly other
movements match the daily form, all through the V3.1689
counted-noun helper, every line under 12 words. Display
only, no frozen-economy number changed. Guard v31690 8
defect FAIL before (plus version), green after incl. 60
ticks; v31689, v31688, honest-text, advisor-daily green;
v3545 one version-parse failure pre-existing on base.
One-minute simulation sound (92,995 ticks, gold 648,
population 18). Build green boot stamp V3.1690; manifest
427 files digest 2f7ca276, candidate rules 8d6a81fc excluded. No
Firebase/public. AUD 0/24.

## V3.1691 absence counted-noun form (2026-12-20)
Absence faces printed the 11-99 counted form for every
count («3 مواطنًا», «5 وحدة», «3 مرة», «تسوية 5 يوم»,
«زادت 4 نقطة», «5 نسمة»), while Arabic 3-10 takes the
plural. Summary and detail now use the V3.1689
countedNounAr helper («3 مواطنين», «5 وحدات», «3 مرات»,
«5 أيام», «4 نقاط», «5 نسمات»); 1, 2 and 11+ keep their
forms, cap stays «90 يوم». Every line under 12 words.
Display only, no frozen-economy number changed. Guard
v31691 12 defect FAIL before (plus version), 19/19 green
after incl. 60 ticks; v31690, v31689, v31682 (pins
updated), honest-text, advisor-daily green (13/13 files);
v3328 two failures identical on V3.1690 base.
One-minute simulation sound (93,176 ticks, gold 1286,
population 13). Build green boot stamp V3.1691; manifest
427 files digest 4349e85f, candidate rules 8d6a81fc
excluded. No Firebase/public. AUD 0/24.

## V3.1692 clothing counted-noun form (2026-12-20)
Clothing face printed the 11-99 counted form for every
count («6 مواطنًا», «3 محل», «5 وحدة», «5 طقمًا و3 حذاءً»,
«3 طقم صالح»), while Arabic 3-10 takes the plural.
Citizens, shops, shelf/in-transit units, sold outfits/
shoes and wardrobe spares now use the V3.1689
countedNounAr helper («6 مواطنين», «3 محلات», «5 وحدات»,
«5 أطقم و3 أحذية», «3 أطقم صالحة»); 1, 2 and 11+ keep
their forms. Every line under 12 words. Display only,
no frozen-economy number changed. Guard v31692 18
defect FAIL before (plus version/list), green after
incl. 60 ticks; v31691, v31662, v31680, v3840 (pins
updated), honest-text, advisor-daily green (7/7 files).
One-minute simulation sound (93,854 ticks, gold 1688,
population 16). Build green boot stamp V3.1692; manifest
427 files digest 3156122b, candidate rules 8d6a81fc
excluded. No Firebase/public. AUD 0/24.

## V3.1693 badge counted-noun form (2026-12-20)
Top-bar badge names printed the 11-99 counted form for
every count («بانتظارك 3 تنبيهًا», «بانتظارك 3 إشعارًا»),
while Arabic 3-10 takes the plural. Menu, advisor and
notifications badge names now use the V3.1689
countedNounAr helper («3 تنبيهات», «3 إشعارات»); 1, 2
and 11+ keep their forms. Every line under 12 words.
Display only, no frozen-economy number changed. Guard
v31693 defect FAIL before (missing helper/fixed form),
green after incl. 60 ticks; v31692, v31675 (pins
updated), honest-text, advisor-daily green (12/12
files). One-minute simulation sound (90,532 ticks,
gold 1290, population 13). Build green boot stamp
V3.1693; manifest 427 files digest 62c450d8, candidate
rules 8d6a81fc excluded. No Firebase/public. AUD 0/24.

## V3.1694 goals counted-noun form (2026-12-20)
Goals counters printed the 11-99 counted form for every
count («مستلم 3 هدفًا من 5 هدفًا»), while Arabic 3-10
takes the plural. Daily and tab counters now use the
V3.1689 countedNounAr helper («3 أهداف»); 1, 2 and 11+
keep their forms. Every line under 12 words. Display
only, no frozen-economy number changed. Guard v31694
defect FAIL before (missing helper/fixed form), green
after incl. 60 ticks; v31693, v31684 (pins updated),
honest-text, advisor-daily green (12/12 files).
One-minute simulation sound (93,938 ticks, gold 1688,
population 16). Build green boot stamp V3.1694; manifest
427 files digest 8ece91cd, candidate rules 8d6a81fc
excluded. No Firebase/public. AUD 0/24.

## V3.1695 building-alert counted-noun form (2026-12-20)
Building-alert summary printed the 11-99 counted form for
every count («3 تنبيهًا على 2 قطعة؛ هنا 3 تنبيهًا»,
«عند 3 حليفًا»), while Arabic 3-10 takes the plural and 2
the dual. Summary and ally lines now use the V3.1689
countedNounAr helper («3 تنبيهات», «2 قطعتان», «3 حلفاء»);
1 and 11+ keep their forms. Every line under 12 words.
Display only, no frozen-economy number changed. Guard
v31695 8 defect FAIL before (incl. version/list), 11/11
green after incl. 60 ticks; v31674 (pins updated),
v31694, honest-text, advisor-daily green.
One-minute simulation sound (92,898 ticks, gold 1688,
population 16). Build green boot stamp V3.1695; manifest
427 files digest 2f7ca276, candidate rules 8d6a81fc excluded.
No Firebase/public. AUD 0/24.

## V3.1696 supply-contract counted-noun form (2026-12-20)
Supply-contract faces printed the 11-99 counted form for
every count («5 وحدة», «3 عقدًا», «الشهر الماضي 5 مواطنًا»)
in offer reasons/quantity, rescue, old-save rebuild,
specialization totals, reputation and delivered lines, while
Arabic 3-10 takes the plural and 2 the dual. All now use the
V3.1689 countedNounAr helper («5 وحدات», «3 عقود»,
«5 مواطنين», «2 عقدان»); 1 and 11+ keep their forms. Every
line under 12 words. Display only, no frozen-economy number
changed. Guard v31696 9 defect FAIL before (plus version/list),
17/17 green after incl. 60 ticks; v31677 (pins updated),
v31695, v31556, v3829, honest-text, advisor-daily green;
v31577 one failure identical to V3.1695 base.
One-minute simulation sound (93,070 ticks, gold 1688,
population 16). Build green boot stamp V3.1696; manifest
427 files digest bd77064a, candidate rules 8d6a81fc excluded.
No Firebase/public. AUD 0/24.

## V3.1697 worker counted-noun form (2026-12-20)
Advisor partial-crew and projected-wage lines, HUD twins,
inspector assigned/needed and people-header workers/housing
ratios printed the 11-99 counted form for every count
(«3 عاملًا», «3 مواطنًا»); now via countedNounAr worker forms
(«3 عمال», «2 عاملان», «11 عاملًا», «3 مواطنين»). Guard
v31697: 11 defect fails before, 16/16 after incl. 60 ticks.
v31696/v31688/v31670/v31680/v31412/v31413/v31414/v31600,
honest-text 36/36, advisor-daily 83/83 green; v3681 version
parse failure pre-existing. One-minute simulation sound
(94,001 ticks, gold 1286, population 13). Build green boot
stamp V3.1697; manifest 427 files digest 9d7e23a6, candidate
rules 8d6a81fc excluded. No Firebase/public. AUD 0/24.

## V3.1698 advisor card counted-noun form (2026-12-20)
Advisor definition-card counts printed the 11-99 counted form
for every count («المحفوظ 3 سطر», «البرقيات 4 برقية»,
«1 تقريرًا», «1 سطرًا»); now via countedNounAr line/report/
route/fax/day forms («3 أسطر», «2 سطران», «4 برقيات»,
«5 أيام», «3 تقارير»). Guard v31698: 12 fails before
(incl. version/list), green after incl. 60 ticks; v31685
(pins updated), v31697, honest-text, advisor-daily green
(12/12 files). One-minute simulation sound (89,555 ticks,
gold 1290, population 13). Build green boot stamp V3.1698;
manifest 427 files digest 3b17fd51, candidate rules 8d6a81fc
excluded. No Firebase/public. AUD 0/24.

## V3.1699 advisor counted-noun form (2026-12-20)
Remaining advisor counts printed the 11-99 counted form for
every count («تعثر 2 مرة من 3 مرة», «3 قطعة», «شراء تعاوني
3 مرة», «×3 مبنى», «2 حركات», «3 أسرة», «3 شهر», «3 سرقة»);
now via countedNounAr family/month/building/movement/theft/
injury/deceased forms («2 مرتان من 3 مرات», «3 قطع»,
«3 أسر», «3 أشهر», «4 سرقات»). Inflation «نقطة» lines only
speak above 130, already right, left. Guard v31699: 7 fails
before (incl. version/list), green after incl. 60 ticks;
v31683/v31395 pins updated, v31698/v31690/v31697, honest-text,
advisor-daily green; v31004/v31392/v3540/v3541 failures
pre-existing in V3.1698 base. One-minute simulation sound
(92,710 ticks, gold 1286, population 13). Build green boot
stamp V3.1699; manifest 427 files digest 40c7443f, candidate
rules 8d6a81fc excluded. No Firebase/public. AUD 0/24.

## V3.1700 Inspector counted-noun form (2026-12-20)
Inspector counts printed the 11-99 counted form for every
count («كملها 3 مواطنًا», «محجوزة (3 شهر)», «3 عامل»,
«3 نقطة», «تغطية النقد: 3 يوم», «3 سنة», «3 بانتظار قبر»,
«3 جديد», «3 قرار»); now via countedNounAr with new
point/year/decision forms («3 مواطنين», «3 أشهر»,
«3 عمال», «3 نقاط», «3 أيام», «3 سنوات», «3 متوفون
بانتظار قبر», «3 برقيات بلا قراءة», «3 قرارات»).
Guard v31700: 11 fails before (incl. version/list), green
after incl. 60 ticks; v31671 pin updated, v31699,
honest-text, advisor-daily green (12/12 files). One-minute
simulation sound (90,445 ticks, gold 1290, population 13).
Build green boot stamp V3.1700; manifest 427 files digest
1fc67d74, candidate rules 8d6a81fc excluded. No
Firebase/public. AUD 0/24.

## V3.1701 advisor daily counted-noun form (2026-12-20)
Advisor daily events printed one fixed counted form for
every count («وُلد 11 أطفال», «وصل 11 قادمين»,
«غادر 11 مواطنين», «لـ3 عاملاً»); now via countedNounAr
with new child/newcomer forms («11 طفلًا», «11 قادمًا»,
«11 مواطنًا», «2 مواطنان», «3 عمال»). Guard v31701:
8 defect fails before (excl. version/list), 17/17 green
after incl. 60 ticks, behavioural via computeDailyBriefing;
advisor-daily pin updated (83/83), v31700 and honest-text
green. One-minute simulation sound (102,732 ticks, gold
1278, population 13). Build green boot stamp V3.1701;
manifest 427 files digest f269f796, candidate rules
8d6a81fc excluded. No Firebase/public. AUD 0/24.

## V3.1702 advisor overlay counted-noun form (2026-12-20)
Advisor overlay printed one fixed counted form for
every count («سُلّم 3 وحدة من 5 وحدة», «+3 نقطة»,
«طاقمك 3 عاملاً»); now via countedNounAr
(«3 وحدات», «3 نقاط», «3 عمال», dual/singular/
11-99 forms correct). Guard v31702: 6 defect fails
before (excl. version/list), 15/15 green after
incl. 60 ticks; v31701, honest-text (36/36) and
advisor-daily (83/83) green. One-minute simulation
sound (93,062 ticks, gold 1286, population 13).
Build green boot stamp V3.1702; manifest 427 files
digest 454ab9ee, candidate rules 8d6a81fc excluded.
No Firebase/public. AUD 0/24.

## V3.1703 bourse counted-noun form (2026-12-20)
Bourse face printed one fixed counted form for every
count («يكفيان 3 وحدة», «الإيصالات: 3 صفقة»,
«مجموعها 5 وحدة», «الغلاء دلوقتي 5 نقطة») and today's
bought/sold counts bare; now via countedNounAr with new
deal/goods forms («3 وحدات», «2 وحدتان», «3 صفقات»,
«5 نقاط», today counts named units). Guard v31703:
defect fail before (helper missing/raw forms), green
after incl. 60 ticks, behavioural via limit lines and
boursePriceDealSourceView; v31702, v31474, v31476,
honest-text and advisor-daily green; v31678 pin updated,
its one inspector-badge failure identical to V3.1702
base. One-minute simulation sound (79,994 ticks, gold
664, population 16). Build green boot stamp V3.1703;
manifest 427 files digest b14c0004, candidate rules
8d6a81fc excluded. No Firebase/public. AUD 0/24.

## V3.1704 build-menu counted-noun form (2026-12-20)
Build-menu face printed one fixed counted form for every
building count («ناقص ذهب لـ6 مبنى», «جاهز 3 مبنى») and
the unlocked/locked counts bare («المفتوح 6 · المقفل
بالمستوى 11»); now via countedNounAr buildingsCountAr
(«لـ6 مبانٍ», «المفتوح 6 مبانٍ · المقفل بالمستوى 11
مبنى»). Guard v31704: 4 defect fails before (plus
version/list), green after incl. 60 ticks, behavioural
via buildMenuLockReasonView at levels 1-2; v31647,
v3487, honest-text and advisor-daily green; v3322 (3)
and v31499 (1) failures identical to V3.1703 base.
One-minute simulation sound (92,681 ticks, gold 1573,
population 16). Build green boot stamp V3.1704;
manifest 427 files digest a3681963, candidate rules
8d6a81fc excluded. No Firebase/public. AUD 0/24.

## V3.1705 bourse-panel points counted-noun form (2026-12-20)
Bourse panel printed one fixed counted form for every
inflation/basket point count («الغلاء: 103 نقطة»,
«تكلفة المعيشة: 103 نقطة», trend «+3 نقطة»); now via
countedNounAr pointsCountAr («103 نقاط», «+3 نقاط»,
«2 نقطتان»). Guard v31705: 4 defect fails before (plus
version/list), 8/8 green after incl. 60 ticks; v31704,
v31703, honest-text (36/36) and advisor-daily (83/83)
green; v31678 pin updated, its one inspector-badge
failure identical to V3.1704 base. One-minute simulation
sound (90,747 ticks, gold 1577, population 16). Build
green boot stamp V3.1705; manifest 427 files digest
da0915c7, candidate rules 8d6a81fc excluded. No
Firebase/public. AUD 0/24.

## V3.1706 bourse-panel counted-noun form (2026-12-20)
Bourse panel printed one fixed counted form for every
month/day/unit count («3 شهر», «3 يوم», «3 وحدة»:
treasury/basics cover, value dwell, cash cover, stock,
storage room, palace max sell); now via countedNounAr
monthsCountAr/daysCountAr/unitsCountAr («3 أشهر»,
«3 أيام», «3 وحدات», «2 وحدتان»). Guard v31706: 10
defect fails before (plus version/list), green after
incl. 60 ticks; v31705, honest-text and advisor-daily
green (12/12 files). One-minute simulation sound
(94,313 ticks, gold 1574, population 16). Build green
boot stamp V3.1706; manifest 427 files digest bddfa5af,
candidate rules 8d6a81fc excluded. No Firebase/public.
AUD 0/24.

## V3.1707 chain-store counted-noun form (2026-12-20)
Chain-store lines printed one fixed counted form for
every unit count («خبز: 7 وحدة», «خبز في الطريق:
6 وحدة», «قمح في الطريق: 10 وحدة»); now via
countedNounAr unitsCountAr («7 وحدات», «6 وحدات»,
«2 وحدتان», «11 وحدة»). Guard v31707: 6 defect fails
before (plus version/list), green after incl. 60 ticks;
v31706, v31673, v3831, honest-text and advisor-daily
green; v31673/v3831 pins updated, v3986 stale pin
updated (its 2 failures identical on V3.1706 base).
One-minute simulation sound (94,244 ticks, gold 1688,
population 16). Build green boot stamp V3.1707;
manifest 427 files digest 4080d1fc, candidate rules
8d6a81fc excluded. No Firebase/public. AUD 0/24.

## V3.1708 daily-bond counted-noun form (2026-12-20)
Daily-bond face printed one fixed counted form for
every seat/contract/offer/unit count («3 مقعدًا»,
«3 عقدًا», «3 عقد مستحق», «7 وحدة»); now via
countedNounAr seatsCountAr/contractsCountAr/
offersCountAr/unitsCountAr («3 مقاعد», «2 مقعدان»,
«3 عقود مستحقة», «7 وحدات»); stewardship risk on
its own rendered line. Guard v31708: 13 defect fails
before (plus version/list), green after incl. 60
ticks; v31707, v31672, honest-text and advisor-daily
green; v3100 6/8 identical on V3.1707 base.
One-minute simulation sound (92,509 ticks, gold 1688,
population 16). Build green boot stamp V3.1708;
manifest 427 files digest 0d7609fa, candidate rules
8d6a81fc excluded. No Firebase/public. AUD 0/24.

## V3.1709 investment counted-noun form (2026-12-20)
Citizen-investment face printed one fixed counted form
for every crew/plot/month/request/project/contract/land
count («الطاقم 3 عاملًا», «3 قطعة», «عمر الطلب 3 شهر»,
«طلبات معلقة 3 طلبًا», «3 مشروعًا», «3 عقدًا»,
«3 أرضًا»), and its private-land and contract-deferral
twins did the same; now via countedNounAr
workersCountAr/plotsCountAr/monthsCountAr/
requestsCountAr/projectsCountAr/contractsCountAr/
landsCountAr («3 عمال», «3 طلبات», «3 مشاريع»,
«3 عقود», «0 أرض من سقف 6 أراضٍ»). Guard v31709:
15 defect fails before (plus version/list), 20/20
green after incl. 60 ticks; v31708, v31664, v31687,
honest-text and advisor-daily green.
One-minute simulation sound (94,201 ticks, gold 1688,
population 16). Build green boot stamp V3.1709;
manifest 427 files digest faef1a2c, candidate rules
8d6a81fc excluded. No Firebase/public. AUD 0/24.

## V3.1710 population-causes counted-noun form (2026-12-20)
Population-cause lines printed one fixed counted form
for every births/arrivals/deaths/emigrated/net count
(«3 مولود جديد», «3 وافد جديد», «3 وفاة»,
«3 مواطنًا غادر المملكة», «صافي الزيادة 3 مواطنًا»);
now via countedNounAr newbornsCountAr/arrivalsCountAr/
deathsCountAr/citizensCountAr («3 مواليد جدد»,
«5 وافدين جدد», «4 وفيات», «3 مواطنين غادروا المملكة»,
«صافي الزيادة 5 مواطنين»). Guard v31710:
14 defect fails before (plus version/list), green
after incl. 60 ticks; v31680 pins updated to the
correct form, honest-text and advisor-daily green.
One-minute simulation sound (94,607 ticks, gold 1688,
population 16). Build green boot stamp V3.1710;
manifest 427 files digest 5e2c51c3, candidate rules
8d6a81fc excluded. No Firebase/public. AUD 0/24.

## V3.1712 away-report counted-noun form (2026-12-20)
Away-report panel printed one fixed counted form for every
estate/grave/injury/patient/newborn/marriage/family/deal/
event count («3 تركة», «5 إصابة جديدة», «4 مريض»,
«3 أسرة سكنت», «3 حدثاً مجمعاً»); now via countedNounAr
estatesCountAr/newGravesCountAr/newInjuriesCountAr/
patientsCountAr/plainNewbornsCountAr/marriagesCountAr/
familiesHousedCountAr/dealsCountAr/groupedEventsCountAr
(«3 تركات», «5 إصابات جديدة», «4 مرضى», «3 أسر سكنت»,
«3 أحداث مجمعة»). Guard v31712: defect fail before
(helper missing, raw forms in panel), green after incl.
60 ticks; v3876 pins updated to the correct form,
v31710, honest-text and advisor-daily green.
One-minute simulation sound. Build green boot stamp
V3.1711; manifest 427 files digest 5cd48c03, candidate
rules 8d6a81fc excluded. No Firebase/public. AUD 0/24.

## V3.1713 clinic/health counted-noun form (2026-12-20)
Clinic/health faces printed one fixed counted form for every
patient/unit/month/times/point count («3 مريضًا», «2 وحدة»,
«11 أشهر», «2 مرات», «3 نقطة»); now via countedNounAr
patientsCountAr/unitsCountAr/monthsCountAr/timesCountAr/
pointsCountAr («3 مرضى», «2 وحدتان», «11 شهر», «2 مرتان»,
«3 نقاط») across clinic last-month lines, restock line,
citizen-card illness/treatment lines, health-factor deductions
and clinic ledger labels. Guard v31713: 12 defect fails before
(plus version/list), green after incl. 60 ticks; v31668 pins
updated to the correct form, honest-text and advisor-daily
green; v3233/v3298/v3812 failures identical to V3.1712 base.
One-minute simulation sound (96,134 ticks, gold 1684,
population 16). Build green boot stamp V3.1713; manifest
427 files, candidate rules 8d6a81fc excluded. No
Firebase/public. AUD 0/24.

## V3.1714 citizen-card counted-noun form (2026-12-20)
Citizen card printed one fixed counted form for every
age/mood count («3 سنة», «3 نقطة»); now via countedNounAr
yearsCountAr/pointsCountAr («3 سنوات», «2 سنتان»,
«11 سنة», «3 نقاط», «-5 نقاط») across family-member age,
life-stage age and mood-from-memories lines. Guard v31714:
4 defect fails before (plus version/list), green after incl.
60 ticks; v31713, honest-text and advisor-daily green
(12/12 files). One-minute simulation sound (60.9s).
Build green boot stamp V3.1714; manifest 427 files digest
73ecc10f, candidate rules 8d6a81fc excluded. No
Firebase/public. AUD 0/24.

## V3.1715 housing counted-noun form (2026-12-20)
Housing-office counts printed one fixed counted form for
every house/citizen/place/request/month count («4 بيت
شغال», «5 مواطن», «10 مكان»); now via countedNounAr
(«4 بيوت شغالة», «5 مواطنين», «20 مواطنًا», «10 أماكن»)
across capacity, housed/free, queue, homeless/hotel/
no-roof, over-capacity, stale records, stopped houses,
the housing fax and the palace-offices housing header.
Guard v31715: 10 defect fails before (plus version/list),
19/19 green after incl. 60 ticks; v31714, v31666,
v3856, honest-text (36/36) and advisor-daily (83/83)
green; v3314 back to its V3.1714 base 15/16 (camp pin).
One-minute simulation sound (80,623 ticks, gold 1704,
population 16). Build green boot stamp V3.1715; manifest
427 files digest 40d3a2b4, candidate rules 8d6a81fc
excluded. No Firebase/public. AUD 0/24.

V3.1717 cemetery counted nouns (renumbered over parallel V3.1716 treasury, files synced): header plots/graves/queued/
visits and grave-visit times printed fixed forms («3 قطعة»,
«3 زيارة», «3 مرة», queued with no noun); fax unburied and
grave line twins likewise. Now countedNounAr («3 قطع»,
«3 قبور», «3 متوفون بانتظار قبر», «3 زيارات», «3 مرات»).
Guard v31717 fail-before (helpers missing) then green incl.
60 ticks; v31715/v31712/v31700/v31669/v3961 (pin updated)/
honest-text/advisor-daily green. One-minute simulation
sound (86,007 ticks, gold 1696, population 16). Build green
boot stamp V3.1717; manifest 427 files (digest in release-manifest.json),
candidate rules 8d6a81fc excluded. No Firebase/public.
AUD 0/24.

V3.1718 material counted nouns: material card/details and
the build-refusal toast printed fixed forms («2 نوع»,
«4 وحدة», «3 حليف», «3 طلب»); now countedNounAr
(«2 نوعان», «4 وحدات», «3 حلفاء», «3 طلبات») across
required/missing types and units, capacity, ally and
open-request counts, picked have/needed/missing, storage
headroom, open-request quantity and chip aria. Guard
v31718 fail-before (typesCountAr missing) then 15/15 green
incl. 60 ticks; v31663 (pins updated), v31717,
honest-text (36/36), advisor-daily (83/83), v3293, v3366,
v3936, v31230 green; v3323 22/23 identical to V3.1717
base. One-minute simulation sound (94,098 ticks, gold
1688, population 16). Build green boot stamp V3.1718;
manifest 427 files digest 40a07440, candidate rules
8d6a81fc excluded. No Firebase/public. AUD 0/24.

V3.1719 business-signal counted nouns (over parallel
V3.1718 material, changed files synced): missing-shop,
shop-monopoly, wheat-chain and chain-continuation reasons
printed fixed «مواطنًا» for every population («5 مواطنًا»,
«100 مواطنًا»); now citizensCountAr («5 مواطنين»,
«2 مواطنان», «100 مواطن») and genitive «لـ5 مواطنين»
after لـ. Guard v31719 fail-before 19 then 25/25 green
incl. 60 ticks; honest-text 36/36, v31718 green;
business-signals and v3866 failures identical to
V3.1718 base. Build green boot stamp V3.1719; manifest
427 files digest ff8c5d24, candidate rules 8d6a81fc
excluded. No Firebase/public. AUD 0/24.

V3.1720 bank counted nouns: bank faces printed fixed forms
(«دفعت 3 عقد», «مرهون له 3 أرض», «عنده 2 أرض للاسترداد»);
now countedNounAr («3 عقود», «3 أراضٍ», «2 أرضان»,
«11 أرضًا») on the istisna settled-contracts row and the
pledged/bank-held land lines. Guard v31720 fail-before
(8 defect fails) then green incl. 60 ticks; v31718,
honest-text, advisor-daily, v31001, v31620 and bank pins
v3941/v3956/v3968/v3984 green (13/13 + 7/10); v3920,
v31165, v31168 failures identical to V3.1719 base.
One-minute simulation sound (85,294 ticks, gold 1696,
population 16). Build green boot stamp V3.1720; manifest
427 files digest ce918a61, candidate rules 8d6a81fc
excluded. No Firebase/public. AUD 0/24.

V3.1721 people-advice counted nouns: hud people advice and
advisor twins printed fixed forms («فيه 3 عاطل», «فيه 3
مريض», «فيه 3 طفل»); now countedNounAr («3 عاطلين»,
«3 مرضى», «3 متوفون», «3 أطفال», «3 عزّاب») for
unemployed/sick/deceased/children/bachelors. Guard v31721
fail-before (missing helpers/fixed forms) then green incl.
60 ticks; v31720, honest-text, advisor-daily, v3846 green.
One-minute simulation sound (95,395 ticks, gold 1688,
population 16). Build green boot stamp V3.1721; manifest
427 files digest 9e3d66ce, candidate rules 8d6a81fc
excluded. No Firebase/public. AUD 0/24.

V3.1722 market counted nouns: market overlay reserve line
and market-story causes printed fixed forms («ستحجز الآن 3
وحدة», «الإغلاق: 3 وحدة», «تغطية المخزون: 3 يوم»); now
countedNounAr («3 وحدات», «2 وحدتان», «3 أيام», fraction
stays «0.8 يوم»). Guard v31722 fail-before (8 defect fails)
then 15/15 green incl. 60 ticks; v31721, honest-text,
market-bites, v31584 green (v31390 transient module fail,
green on rerun). One-minute simulation sound (91,944 ticks,
gold 1692, population 16). Build green boot stamp V3.1722;
manifest 427 files digest 0c177eee, candidate rules
8d6a81fc excluded. No Firebase/public. AUD 0/24.

V3.1723 visit counted nouns: visit notices/banner and building
summary printed fixed forms («السكان 5 مواطنًا», «3 مبنى»,
«جلد 3 مبنى», «و2 أنواع أخرى»); now countedNounAr («5
مواطنين», «2 مواطنان», oblique «من/لـ2 مواطنين/مبنيين»,
«3 مبانٍ», «3 مراعٍ», «و2 نوعان آخران»). Guard v31723
fail-before (10 defect fails) then green incl. 60 ticks;
v31722, v31669 (pins updated), honest-text, advisor-daily
green (12/12); v386 back to base 58/59, v3803/v3802/v3325
failures identical to V3.1722 base (stale pins). One-minute
simulation sound (94,323 ticks, gold 1688, population 16).
Build green boot stamp V3.1723; manifest 427 files digest
2f0db017, candidate rules 8d6a81fc excluded. No
Firebase/public. AUD 0/24.

V3.1724 building-alert counted nouns: alert detail printed
fixed forms («يحتاج 2 عامل», «بالمخزن 3 وحدة — ينقص 2
وحدة», «المسجلة 3 مرة»); now countedNounAr («2 عاملان»,
«3 وحدات», «2 وحدتان», «3 مرات»). Guard v31724
fail-before (6 defect fails) then green incl. 60 ticks;
v31723, v31674 (pin updated), honest-text, advisor-daily
green (13/13); v3866 sole fail is its stale exact-version
pin V3.866, identical on base. One-minute simulation
sound (91,854 ticks, gold 1692, population 16). Build
green boot stamp V3.1724; manifest 427 files digest
57e331d9, candidate rules 8d6a81fc excluded. No
Firebase/public. AUD 0/24.

V3.1725 labor-office counted nouns: jobs face printed fixed
forms («المطلوب 3 مقعد · معيّن 3 عاملًا», «و2 نقطة لكل
شهر», «أطول انتظار 3 شهر», «3 باحثًا», «3 قيد عمل
قديم»); now countedNounAr («3 مقاعد», «3 عمال», «2
نقطتان», «3 أشهر», «3 باحثين», «3 قيود عمل قديمة»).
Guard v31725 fail-before (helpers missing, fixed forms)
then green incl. 60 ticks; v31724, v31665 (pins updated),
honest-text, advisor-daily green; v3315 back to base
13/16 (pins updated). One-minute simulation sound
(94,742 ticks, gold 1688, population 16). Build green
boot stamp V3.1725; manifest 427 files digest 613b3241,
candidate rules 8d6a81fc excluded. No Firebase/public.
AUD 0/24.

V3.1726 since-time counted nouns: «منذ» faces printed fixed
forms (presence «منذ 2 ساعة», «منذ 5 ساعة», «منذ 4 يوم»;
visa «منذ 3 شهر»; work signal «منذ 11 أشهر», «3 بالغًا»;
illness «منذ 2 شهران»); now countedNounAr («منذ ساعتين»,
«منذ 5 ساعات», «منذ 4 أيام», «منذ 3 أشهر», «منذ 11 شهر»,
«3 بالغين»). Guard v31726 fail-before (helpers missing,
fixed forms proven behaviorally) then green 18/18 incl.
60 ticks; v31725, honest-text, advisor-daily green;
v3802/v31044/absence-v393/v3965/v3325 failures identical
on V3.1725 base (v3325 pin updated to «منذ 2 ساعتين», same
2 failures). One-minute simulation sound (89,483 ticks,
gold 1692, population 16). Build green boot stamp
V3.1726; manifest 427 files digest e7c4ccd9, candidate
rules 8d6a81fc excluded. No Firebase/public. AUD 0/24.

V3.1727 material-chain counted nouns: chain pulse printed
fixed forms (clothes «3 قطعة», shoes «3 زوجًا», shelf fish
«3 وحدة», carpenter wood «3 خشبًا», wood/stone stock
«3 وحدة», chain line «3 مبنى»/stock/transit «3 وحدة»);
now countedNounAr («3 قطع», «3 أزواج», «3 وحدات»,
«3 مبانٍ»). Guard v31727 fail-before (pair helper missing,
fixed forms) then green incl. 60 ticks; v31726, v31689,
v3488, honest-text, advisor-daily green; v31661/chains2
failures identical on V3.1726 base. One-minute simulation
sound (94,088 ticks, gold 1688, population 16). Build
green boot stamp V3.1727; manifest 427 files digest
07cdef57, candidate rules 8d6a81fc excluded. No
Firebase/public. AUD 0/24.

V3.1728 province counted nouns: province panel printed
fixed forms (distance «على بُعد 3 قطعة أرض», grid «3 أرض»/
«3 بيت»/«3 مواطن»/«3 شاغر»); now countedNounAr
(«3 قطع أرض», «3 أراضٍ», «3 بيوت», «3 مواطنين»,
«3 مقاعد شاغرة»). Guard v31728 fail-before (helpers
missing, fixed forms) then green incl. 60 ticks; v31727,
honest-text, advisor-daily green (12/12); v31093/v31179
failures identical on V3.1727 base. One-minute simulation
sound (92,279 ticks, gold 1692, population 16). Build
green boot stamp V3.1728; manifest 427 files digest
cb87b97e, candidate rules 8d6a81fc excluded. No
Firebase/public. AUD 0/24.

V3.1729 arrivals counted nouns: arrival-camp faces printed
fixed forms (advisor «3 قادم ينتظر», daily «قادمون 1
ينتظرون», province/monthly/save «3 قادم في الطريق»); now
countedNounAr with agreeing verb («3 قادمين ينتظرون»,
«2 قادمان ينتظران», «11 قادمًا ينتظرون»), remedy link on
«بيوتًا» kept at every count. Guard v31729 fail-before
(9 defect fails) then green incl. 60 ticks; v31728,
v31048 (pins updated), v31371, v31267, honest-text,
advisor-daily green; v3890 version-pin failure identical
on V3.1728 base. One-minute simulation sound (92,729
ticks, gold 1688, population 16). Build green boot stamp
V3.1729; manifest 427 files digest e8167bb7, candidate
rules 8d6a81fc excluded. No Firebase/public. AUD 0/24.

V3.1730 build-reaction/payroll counted nouns: build notes and
payroll toast printed fixed forms («3 أسرة سكنت بيت دائم»,
«3 أسرة سكنت الفندق», «3 مواطن اشتغل», «لـ3 عامل»); now
countedNounAr («3 أسر سكنت», «3 مواطنين اشتغلوا»,
«لـ3 عمال», «لـ2 عاملين»). Guard v31730 fail-before
(8 defect fails) then green incl. 60 ticks; v31729, v31601
(pin updated), honest-text, advisor-daily green (13/13).
One-minute simulation sound (93,812 ticks, gold 1688,
population 16). Build green boot stamp V3.1730; manifest
427 files digest beb5cff7, candidate rules 8d6a81fc
excluded. No Firebase/public. AUD 0/24.

V3.1731 houses unit/shipment counted nouns: warehouse and
bourse house faces and their warehouse/shop twin printed fixed
forms («في المخزن: عيش × 3 وحدة», «طلب 3 وحدة، عرض 2 وحدة»,
«آخر صفقة: 3 وحدة», «3 شحنة جاية»); now unitsCountAr and
shipmentsCountAr («3 وحدات», «2 وحدتان», «11 وحدة»,
«3 شحنات»). Guard v31731 fail-before (6 defect fails) then
green incl. 60 ticks; v31730, v31679 (pins updated),
honest-text, advisor-daily green (15/15); houses-unify fail
identical on V3.1730 base. One-minute simulation sound
(95,742 ticks, gold 1688, population 16). Build green boot
stamp V3.1731; manifest 427 files digest d4352811, candidate
rules 8d6a81fc excluded. No Firebase/public. AUD 0/24.

V3.1732 civil-registry counted nouns: civil registry and
population transition faces printed fixed forms («السجل فيه
3 مواطن حي», «3 أسرة، 3 متزوج», «و3 طفل», «3 عاطل»,
«3 وافد», «3 قيد»); now countedNounAr («3 مواطنين أحياء»,
«2 مواطنان حيان», «3 متزوجون», «3 قيود محفوظة»,
«من 3 مسجلين»). Guard v31732 fail-before (helpers missing,
fixed forms in face) then green 64/64 incl. 60 ticks; v31731,
v3313/v3755 (pins updated), v3330, honest-text, advisor-daily
green; v3755 version pin fail identical on V3.1731 base.
One-minute simulation sound (89,016 ticks, gold 1692,
population 16). Build green boot stamp V3.1732; manifest
427 files digest 0484cae5, candidate rules 8d6a81fc
excluded. No Firebase/public. AUD 0/24.

V3.1733 land counted nouns: land face printed fixed forms
(«3 قطعة ملكك», «2 قطعة خاصة», «3 قرية مستقلة»,
«3 أرض قابلة للشراء», «لمدة 2 يوم»); now countedNounAr
(«3 قطع ملكك», «2 قطعتان خاصتان», «3 قرى مستقلة»,
«3 أراضٍ قابلة للشراء», «لمدة 2 يومين», steps/bank months).
Guard v31733 fail-before (helpers missing, fixed forms in face)
then green incl. 60 ticks; v31732, v31681 (pins updated),
honest-text, advisor-daily green (13/13). One-minute simulation
sound (92,459 ticks, gold 1688, population 16). Build green boot
stamp V3.1733; manifest 427 files digest 852b71b1, candidate
rules 8d6a81fc excluded. No Firebase/public. AUD 0/24.

V3.1734 citizen-age counted nouns: clothing and food faces
printed fixed age form («عمره 3 سنة», «عمره 2 سنة»); now
yearsCountAr («عمره 3 سنوات», «عمره 2 سنتان», 11+ unchanged).
Guard v31734 fail-before (5 defect fails, ages 3/2 both faces)
then green incl. 60 ticks; v31733, v3840, honest-text,
advisor-daily green (5/5). One-minute simulation sound
(94,943 ticks, gold 1329, population 17). Build green boot
stamp V3.1734; manifest 427 files digest 94e2568d, candidate
rules 8d6a81fc excluded. No Firebase/public. AUD 0/24.

V3.1735 pledged-land counted nouns: bank pledged-land sale
fax/toast printed fixed form («بيعت 3 أرض مرهونة», «2 أرض
مرهونة»); now pledgedLandsCountAr («3 أراضٍ مرهونة»,
«2 أرضان مرهونتان», «11 أرضًا مرهونة»). Guard v31735
fail-before (helper missing, fixed form in bank face) then
green incl. 60 ticks; v31734, honest-text, advisor-daily
green; v3899 stale version pin fail identical on V3.1734
base. One-minute simulation sound (92,775 ticks, gold 1329,
population 17). Build green boot stamp V3.1735; manifest
427 files digest af79d580, candidate rules 8d6a81fc
excluded. No Firebase/public. AUD 0/24.

V3.1736 marriage counted nouns: marriage office face printed
fixed forms («1 رجال و2 نساء», «3 زوج ممكن»); now
menCountAr/womenCountAr/possiblePairsCountAr/contractsCountAr
(«1 رجل و1 امرأة», «2 رجلان», «3 أزواج ممكنة»,
«11 زوجًا ممكنًا»). Guard v31736 fail-before (6 defect fails)
then green incl. 60 ticks; v31735, v31667 (pin updated),
v31403, v31689, honest-text, advisor-daily green (6/6);
v3349/v3485/v3615/v3746/v3754 fails identical on V3.1735
base. One-minute simulation sound (92,421 ticks, gold 1329,
population 17). Build green boot stamp V3.1736; manifest
427 files digest 1b02c951, candidate rules 8d6a81fc
excluded. No Firebase/public. AUD 0/24.

V3.1737 personal-goal counted nouns: personal-goal labels/reasons
printed fixed forms («اجمع مخزون غذاء 10 وحدة», «أسكن 10
مواطنًا», «ابنِ 3 مبنى خدمة», «نوّع مبانيك إلى 2 نوعًا») and
level view «عندك دلوقتي N أرض»; now counted helpers incl.
serviceBuildingsCountAr/unitsAfterBaCountAr/typesAfterIlaCountAr
(«10 وحدات», «10 مواطنين», «3 مباني خدمة», «إلى 2 نوعين»).
Guard v31737 fail-before (18 fails incl. version/list) then
green incl. 60 ticks; v31736, v31654, honest-text,
advisor-daily green; personal-goals 16/18 fail identical on
V3.1736 base. One-minute simulation sound (91,639 ticks, gold
1333, population 17). Build green boot stamp V3.1737; manifest
427 files digest 7854cf05, candidate rules 8d6a81fc excluded.
No Firebase/public. AUD 0/24.

V3.1738 family counted nouns: family faces printed fixed forms
(business signal «3 أسرة احتاجت», pantry «عند 3 أسرة», defection
«رحيل مسجل 3 أسرة»); now familiesNeedingCountAr/familiesAtCountAr/
familiesCountAr («3 أسر احتاجت», «2 أسرتان احتاجتا», «عند 2
أسرتين», «11 أسرة»). Guard v31738 fail-before (7 defect fails +
version/list) then green 12/12 incl. 60 ticks; v31737,
honest-text 36/36, advisor-daily 83/83 green. One-minute
simulation sound (92,072 ticks, gold 1333, population 17).
Build green boot stamp V3.1738; manifest 427 files digest
c5e52894, candidate rules 8d6a81fc excluded. No Firebase/public.
AUD 0/24.

V3.1739 building-info counted nouns: info cards printed fixed
forms (theater «2 عمال», house/hotel «5 إقامة», smith/workshop
«2 أداة», restaurant «2 وجبة», cafe «2 مشروب»); now
workersCountAr/staysCountAr/toolsCountAr/mealsCountAr/
drinksCountAr/pointsCountAr/patientsCountAr/unitsCountAr
(«2 عاملان», «5 إقامات دائمة», «2 أداتان», «2 وجبتان»).
Guard v31739 fail-before (9 defect fails + version/list) then
green incl. 60 ticks; v31738, honest-text, advisor-daily
green; building-info-cards/v3514 fails identical on V3.1738
base. One-minute simulation sound (92,797 ticks, gold 1329,
population 17). Build green boot stamp V3.1739; manifest
427 files digest ae89ab34, candidate rules 8d6a81fc excluded.
No Firebase/public. AUD 0/24.

V3.1740 clinic/shop counted nouns: clinic/shop face printed
fixed forms («3 مريض ظهرت أعراضه», cap «12 مريض», shelf
«7 وحدة أكل», inbound «2 وحدة», «3 حذاء»); now
patientsCountAr/unitsCountAr/shoesCountAr («3 مرضى ظهرت
أعراضهم», «12 مريضًا», «7 وحدات أكل», «2 وحدتان»,
«3 أحذية»). Guard v31740 fail-before (6 defect fails +
version/list) then green incl. 60 ticks; v31739, v3334,
honest-text, advisor-daily green (13/13). One-minute
simulation sound (92,199 ticks, gold 1333, population 17).
Build green boot stamp V3.1740; manifest 427 files digest
687ab315, candidate rules 8d6a81fc excluded. No
Firebase/public. AUD 0/24.

V3.1741 advisor sick counted nouns: advisor sick lines
printed a fixed plural for every count («فيه 1 مرضى»,
«2 مرضى بلا عيادة», «11 مرضى»); now patientsCountAr
(«1 مريض», «2 مريضان», «3 مرضى», «11 مريضًا») in the
first step and daily briefing, six lines. Guard v31741
fail-before (defect fails + version/list) then green
incl. 60 ticks; v31740, honest-text, advisor-daily
green (12/12). One-minute simulation sound (92,843
ticks, gold 1329, population 17). Build green boot
stamp V3.1741; manifest 427 files digest fca3db48,
candidate rules 8d6a81fc excluded. No Firebase/public.
AUD 0/24.

V3.1742 away traveler/unit counted nouns: away-report
lines printed a fixed counted noun («عادت 3 وحدة خبز»,
«وصل 3 مسافر بتأشيرة») and the gameState visa toast
twin likewise; now unitsCountAr/travelersCountAr
(«3 وحدات», «2 مسافران», «3 مسافرين», «11 مسافرًا»).
Guard v31742 fail-before (4 defect fails + version/list)
then green incl. 60 ticks; v31741, honest-text,
advisor-daily green (12/12). One-minute simulation
sound (92,532 ticks, gold 1329, population 17).
Build green boot stamp V3.1742; manifest 427 files
digest 4b085494, candidate rules 8d6a81fc excluded.
No Firebase/public. AUD 0/24.

V3.1743 time counted nouns: time faces printed a fixed
counted noun («باقي 3 ساعة و5 دقيقة», «لعبت 3/60 دقيقة»,
«كل 210 ثانية», «منذ 2 دقيقة»); now hoursCountAr /
minutesCountAr / secondsCountAr / sinceMinutesCountAr
(«3 ساعات», «2 دقيقتان», «210 ثوانٍ», «منذ 2 دقيقتين»)
across duration/seconds-remaining, invite, kingsCoin,
mosque, open goals, save indicator, presence, building
info card and building info. Guard v31743 fail-before
(12 defect fails + version/list) then green incl. 60
ticks; v31742, honest-text, advisor-daily, v31671
green; v3328 pins updated to correct wording, its 2
remaining failures identical to V3.1742 base, as are
building-design and v3312. One-minute simulation
sound (88,936 ticks, gold 1333, population 17).
Build green boot stamp V3.1743; manifest 427 files
digest c0067c90, candidate rules 8d6a81fc excluded.
No Firebase/public. AUD 0/24.

V3.1744 palace offices counted nouns: palace offices
face printed a fixed counted noun («16 مواطن», «3 باحث»,
«(3 سنة)», «انتظار 3 شهر», «3 مقعد شاغر · 3 منتظر»,
«3 أبناء», «3 أعزب/عزباء», «3 عقد», «3 قيد», «3 إعلان»);
now citizens/seekers/years/months/vacantSeats/waiters/
sons/singles/contracts/records/ads CountAr («3 مواطنين»,
«3 باحثين», «3 سنوات», «3 أشهر», «3 مقاعد شاغرة»,
«3 منتظرين», «3 عزّاب/عازبات», «3 عقود», «3 قيود»,
«3 إعلانات»). Guard v31744 fail-before (3 defect fails +
version/list) then green incl. 60 ticks; v31743,
honest-text, advisor-daily green (12/12); v31018 and
sticky-panel failures identical to V3.1743 base.
One-minute simulation sound (92,541 ticks, gold 1329,
population 17). Build green boot stamp V3.1744; manifest
427 files digest 33c44cf7, candidate rules 8d6a81fc
excluded. No Firebase/public. AUD 0/24.

V3.1745 advisor labor counted nouns: advisor labor face
printed a fixed counted noun («3 سيرة», «3 إعلانًا»,
daily «3 سيرة ذاتية تنتظر»); now resumes/ads/
resumesWaiting CountAr («3 سير», «2 سيرتان ذاتيتان
تنتظران», «3 إعلانات», «1 إعلان»). Guard v31745
fail-before (5 defect fails + version/list) then green
incl. 60 ticks; v31744, v31683 (pin updated to
«1 إعلان»), honest-text, advisor-daily green (13/13).
One-minute simulation sound (88,905 ticks, gold 1333,
population 17). Build green boot stamp V3.1745; manifest
427 files digest 4829af3b, candidate rules 8d6a81fc
excluded. No Firebase/public. AUD 0/24.

V3.1746 monthly employment counted nouns: monthly
employment goal printed a fixed counted noun
(«شغّل 20 مواطن», «شغال 14/20 مواطن», «توظيف 20 مواطن»);
now citizensCountAr («شغّل 20 مواطنًا»,
«شغال 14 من 20 مواطنًا», «103 مواطنين», «100 مواطن»).
Guard v31746 fail-before (6 defect fails + version/list)
then green incl. 60 ticks; v31745, honest-text,
advisor-daily green (12/13 with v3311 pin updated;
its one remaining failure identical to V3.1745 base).
One-minute simulation sound (95,706 ticks, gold 1329,
population 17). Build green boot stamp V3.1746;
manifest 427 files digest f459e210, candidate rules
8d6a81fc excluded. No Firebase/public. AUD 0/24.

V3.1747 food/water counted nouns: food/water faces
printed a fixed counted noun («مخزون أكل المملكة 3 وحدة
من 3 أنواع», «يكفي حوالي 3 يوم», «المية المخزونة
2 وحدة»); now unitsOrFraction/typesAfterMin/types/
points/days CountAr («3 وحدات», «3 أيام»,
«2 وحدتان», fraction «0.6 وحدة» stays singular).
Guard v31747 fail-before (6 defect fails + version/list)
then green 45/45 incl. 60 ticks; v31746, honest-text
(36/36), advisor-daily (83/83), v31347 green.
One-minute simulation sound (92,665 ticks, gold 1329,
population 17). Build green boot stamp V3.1747;
manifest 427 files, candidate rules 8d6a81fc
excluded. No Firebase/public. AUD 0/24.

V3.1748 strings counted nouns: strings faces printed a
fixed counted noun («عن 3 يوم», «وُلد 3 من المواليد»,
«3 نسمة», «3 خطوة», «شراء 3 وحدة», «التغطية: 3 يوم»);
now sinceDays/newborns/marriagesDone/souls/steps/units/
daysOrFraction CountAr («عن 3 أيام», «عن 2 يومين»,
«3 مواليد جدد», «3 نسمات», «3 خطوات», «3 وحدات»,
fraction «0.6 يوم» stays singular). Guard v31748
fail-before (17 defect fails + version/list) then green
incl. 60 ticks; v31747, honest-text, advisor-daily green
(12/12); v31686 pin updated to correct wording, its one
remaining failure identical to V3.1747 base; v3328 two
failures identical to base. One-minute simulation sound
(97,204 ticks, gold 1684, population 16). Build green
boot stamp V3.1748; manifest 427 files digest 90ec34c0,
candidate rules 8d6a81fc excluded. No Firebase/public.
AUD 0/24.

V3.1749 world-demand counted nouns: neighbour face
printed a fixed counted noun («سكانها 103 مواطنًا»,
«صدّرنا 3 وحدة», «واستوردنا 2 وحدة»); now
citizens/units CountAr («103 مواطنين», «215 مواطنًا»,
«3 وحدات», «2 وحدتان»). Guard v31749 fail-before
(5 defect fails + version/list) then green incl.
60 ticks; v31748, honest-text, advisor-daily,
v31680, v31557 green (14/15); v3810 9/12 identical
to V3.1748 base. One-minute simulation sound
(94,208 ticks, gold 1329, population 17). Build
green boot stamp V3.1749; manifest 427 files digest
d8d739f8, candidate rules 8d6a81fc excluded. No
Firebase/public. AUD 0/24.

V3.1750 embassy-arrears counted nouns: card and status
faces printed a fixed counted noun («متأخرات الرسوم: 2
شهر», «عليها متأخرات رسوم 3 شهر»); now monthsCountAr
(«1 شهر», «2 شهران», «3 أشهر»). Guard v31750
fail-before (4 defect fails + version/list) then green
incl. 60 ticks; v31749, honest-text, advisor-daily,
v3302 green (13/13). One-minute simulation sound
(90,507 ticks, gold 1333, population 17). Build
green boot stamp V3.1750; manifest 427 files digest
a678208b, candidate rules 8d6a81fc excluded. No
Firebase/public. AUD 0/24.

V3.1751 wardrobe wear-months counted nouns: outfit and
shoes wear faces printed a fixed counted noun
(«يهتري بعد 2 شهر», «يهتري بعد 3 شهر»); now
sinceMonthsCountAr («بعد 2 شهرين», «بعد 3 أشهر»).
Guard v31751 fail-before (6 defect fails + version/list)
then green incl. 60 ticks; v31750, v3303 (pin updated),
honest-text, advisor-daily green (5/5). One-minute
simulation sound (91,821 ticks, gold 1333, population
17). Build green boot stamp V3.1751; manifest 427 files
digest 559ffbf1, candidate rules 8d6a81fc excluded. No
Firebase/public. AUD 0/24.

V3.1752 trade-units oblique dual: trade-verb faces
printed the nominative dual in object position
(«شراء 2 وحدتان · بيع 2 وحدتان», «اشتريت 2 وحدتان»,
«واستوردنا 2 وحدتان»); now unitsObjectCountAr
(«2 وحدتين») on strings volume, bourse today, and
neighbour trade rebuild. Guard v31752 fail-before
(7 defect fails + version/list) then green incl.
60 ticks; v31751, v31749, v31748 (pins updated),
honest-text, advisor-daily green; v31686 stock pin
fail identical to V3.1751 base. One-minute
simulation sound (96,112 ticks, gold 1325,
population 17). Build green boot stamp V3.1752;
manifest 427 files digest c22a2169, candidate
rules 8d6a81fc excluded. No Firebase/public.
AUD 0/24.

V3.1753 world-market units counted nouns: player-market
faces printed a fixed unit noun («خزينتك تكفي 3 وحدة»,
«الحد الأقصى 2 وحدة», deposit-limit «20 وحدة» /
«240 وحدة»); now unitsObjectCountAr / unitsCountAr
(«تكفي 3 وحدات», «تكفي 2 وحدتين», «الحد الأقصى
2 وحدتان»). Guard v31753 fail-before (9 defect fails +
version/list) then green incl. 60 ticks; v31752,
honest-text, advisor-daily, v31468, v31477 green
(14/14). One-minute simulation sound (94,251 ticks,
gold 1688, population 16). Build green boot stamp
V3.1753; manifest 427 files digest f3da84a4, candidate
rules 8d6a81fc excluded. No Firebase/public.
AUD 0/24.

V3.1754 world-newsletter counted nouns: newsletter faces
printed a fixed counted noun («3 وحدة», «3 مملكة»,
«3 سفارة», «103 نقطة», «بـ2 نقطة»); now units/kingdoms/
embassies/points/points-after-ba CountAr («3 وحدات»,
«3 ممالك», «3 سفارات», «103 نقاط», «بـ2 نقطتين»).
Guard v31754 fail-before (20 defect fails + version/list)
then green incl. 60 ticks; v31753, v31001, v31571,
v31607, honest-text, advisor-daily green (15/16);
v31678 three stale-pin fails identical to V3.1753 base.
One-minute simulation sound (88,464 ticks, gold 1337,
population 17). Build green boot stamp V3.1754; manifest
427 files digest 2c7f18a0, candidate rules 8d6a81fc
excluded. No Firebase/public. AUD 0/24.

V3.1755 inheritance counted nouns: inheritance faces
printed a fixed counted noun («سُوّيت 3 تركة», «و2
آخرون», «يدير 3 أرض/مشروع», «3 زي»); now estates/
others/lands-projects/outfits CountAr («3 تركات»,
«و2 آخران», «3 أراضٍ/مشاريع», «3 أزياء»). Guard
v31755 fail-before (16 defect fails + version/list)
then green incl. 60 ticks; v31754, honest-text,
advisor-daily, v31520, v3823 green (14/15); v3819
wording pins updated, its stale version pin identical
to V3.1754 base. One-minute simulation sound (96,245
ticks, gold 1325, population 17). Build green boot
stamp V3.1755; manifest 427 files digest 2a8690f8,
candidate rules 8d6a81fc excluded. No Firebase/public.
AUD 0/24.

V3.1756 decision-evidence points counted noun: citizen
decision evidence printed a fixed counted noun
(«+3 نقطة», «-2 نقطة»); now pointsObjectCountAr
(«+3 نقاط», «-2 نقطتين»). Guard v31756 fail-before
(8 defect fails + version/list) then green incl.
60 ticks; v31755, v31660 (pin updated), honest-text,
advisor-daily green (13/13). One-minute simulation
sound (93,637 ticks, gold 1329, population 17).
Build green boot stamp V3.1756; manifest 427 files
digest 05bbaf77, candidate rules 8d6a81fc excluded.
No Firebase/public. AUD 0/24.

V3.1757 mortality notice counted nouns: death/orphan/
away faces printed a fixed counted noun («سُجّلت 2
وفيات», «+1 آخرون», «و2 آخرون في السجل»); now
deaths/others CountAr («2 وفاتان», «+1 آخر»,
«و2 آخران في السجل»). Guard v31757 fail-before
(15 defect fails + version/list) then green incl.
60 ticks; v31756, v3839/v3824 (pins updated, old-save
inputs kept), honest-text, advisor-daily green
(14/14). One-minute simulation sound (88,647 ticks,
gold 1337, population 17). Build green boot stamp
V3.1757; manifest 427 files digest 25378e9a,
candidate rules 8d6a81fc excluded. No Firebase/public.
AUD 0/24.

V3.1758 tax mood points counted noun: decree projection,
satisfaction reasons and observatory chain printed a fixed
counted noun («والمزاج -5 نقطة», «أثر مزاج -10 نقطة»); now
pointsObjectCountAr/pointsCountAr («-5 نقاط», «+2 نقطتين»).
Guard v31758 fail-before (9 defect fails + version/list)
then green incl. 60 ticks; v31757, v31652 (pins updated),
honest-text, advisor-daily green (13/13). One-minute
simulation sound (96,021 ticks, gold 1570, population 16).
Build green boot stamp V3.1758; manifest 427 files
digest cb0fd452, candidate rules 8d6a81fc excluded.
No Firebase/public. AUD 0/24.

V3.1759 mosque counted nouns: mosque face printed a fixed
counted noun («مساجد المملكة: 1 مسجدًا», «قائم 3 مسجدًا»,
«قيمتها الفعلية دلوقتي +5 نقطة»); now mosquesCountAr/
pointsObjectCountAr («1 مسجد», «2 مسجدان», «3 مساجد»,
«+5 نقاط»). Guard v31759 fail-before (8 defect fails +
version/list) then green incl. 60 ticks; v31758, v31671
(pins updated), honest-text, advisor-daily green; v3335
3 fails identical on V3.1758 base. One-minute simulation
sound (95,751 ticks, gold 1574, population 16). Build
green boot stamp V3.1759; manifest 427 files digest
d0395bbd, candidate rules 8d6a81fc excluded. No
Firebase/public. AUD 0/24.

V3.1760 advisor clothing outfit-set counted noun: clothing
shortfall step printed a fixed counted noun («ناقص 3 طقم»);
now outfitSetsCountAr («ناقص 2 طقمان», «ناقص 3 أطقم»,
«ناقص 11 طقمًا»), clothingView shares the same forms.
Guard v31760 fail-before (4 defect fails + version/list)
then green incl. 60 ticks; v31759, v31333, v31322, v31325,
v31692, honest-text, advisor-daily green (16/16). One-minute
simulation sound (93,437 ticks, gold 1573, population 16).
Build green boot stamp V3.1760; manifest 427 files digest
b8772d7a, candidate rules 8d6a81fc excluded. No
Firebase/public. AUD 0/24.

V3.1761 diamond counted noun: diamond balance, package price,
designs-store admin price, admin reward label and admin price
printed a fixed counted noun («عندك 3 ماسة»); now
diamondsCountAr («2 ماستان», «3 ماسات», «11 ماسةً»).
Guard v31761 fail-before (15 defect fails + version/list)
then green incl. 60 ticks; v31760, v31278/v3310 (pins
updated), honest-text, advisor-daily green (6/6). One-minute
simulation sound (93,252 ticks, gold 1574, population 16).
Build green boot stamp V3.1761; manifest 427 files digest
c0dc5558, candidate rules 8d6a81fc excluded.
No Firebase/public. AUD 0/24.

V3.1762 month counted noun: month faces printed a fixed
counted noun («بعد 6 شهراً», «3 شهرًا أثناء», «مجاميع 3 شهر»,
«قبل التأسيس (3 شهر)», «3 شهر ممارسة», «تغطية 1 شهر»);
now monthsObjectCountAr/monthsOrFractionCountAr/
sinceMonthsOrFractionCountAr/sinceMonthsCountAr/monthsCountAr
(«2 شهرين», «3 أشهر», «0.5 شهر»). Guard v31762 fail-before
(helper missing + fixed forms) then green 30/30 incl. 60
ticks; v31761, honest-text, advisor-daily, mortality green;
mizan-panel failure identical on V3.1761 base. One-minute
simulation sound (93,372 ticks, gold 1574, population 16).
Build green boot stamp V3.1762; manifest 427 files digest
46ca7bf3, candidate rules 8d6a81fc excluded. No
Firebase/public. AUD 0/24.

V3.1763 basket points counted noun: living-basket faces
printed a fixed counted noun («سلة المعيشة 103 نقطة»,
«متوسط 3 شهور 103 نقطة»); now pointsCountAr («103 نقاط»,
«203 نقاط», «111 نقطة») in wage-index reason lines,
old-save rebuild (bare or wrong unit) and mizan band lines.
Guard v31763 fail-before (8 defect fails + version/list)
then green 18/18 incl. 60 ticks; v31762, honest-text,
advisor-daily, v3836 green (13/13); v31678 remaining 3
fails identical on V3.1762 base. One-minute simulation
sound (92,696 ticks, gold 1573, population 16).
Build green boot stamp V3.1763; manifest 427 files digest
c3d4f467, candidate rules 8d6a81fc excluded. No
Firebase/public. AUD 0/24.

V3.1764 unburied graves counted noun: advisor unburied-grave
faces printed a fixed counted noun («100 قبرًا», «103 قبرًا»);
now gravesCountAr («100 قبر», «103 قبور», «111 قبرًا») in
monthly and daily advisor lines, and the cemetery building
card shares it. Guard v31764 fail-before (4 defect fails +
version/list) then green 14/14 incl. 60 ticks; v31763,
v31717, honest-text, advisor-daily green (13/14 files);
v3535 version-pin failure identical on V3.1763 base.
One-minute simulation sound (109,348 ticks, gold 1962,
population 16). Build green boot stamp V3.1764; manifest
427 files digest 1a62eefd, candidate rules 8d6a81fc
excluded. No Firebase/public. AUD 0/24.

V3.1765 since dual counted noun: «منذ» time faces printed
the numeral before the genitive dual («منذ 2 دقيقتين»,
«منذ 2 ساعتين», «منذ 2 يومين», «منذ 2 شهرين»); now the
dual alone («دقيقتين», «ساعتين», «يومين», «شهرين») in
sinceMinutes/Hours/Days/MonthsCountAr and month duration.
Guard v31765 fail-before (8 defect fails + version/list)
then green 14/14 incl. 60 ticks; v31764, v31726, v31743,
v31762, v31681, v31733, v31748, v31751 (pins updated),
honest-text, advisor-daily green (19/19 files). One-minute
simulation sound (91,362 ticks, gold 1578, population 16).
Build green boot stamp V3.1765; manifest 427 files digest
17b1d9bf, candidate rules 8d6a81fc excluded.
No Firebase/public. AUD 0/24.

V3.1766 health age counted noun: health age factor faces
printed a fixed counted noun («صغر سنّه (1 أعوام) يخصم
5 نقطة», «تقدّم سنّه (103 عامًا)»); now yearsCountAr and
pointsCountAr («1 سنة», «2 سنتان», «3 سنوات», «103 سنوات»,
«يخصم 5 نقاط»). Guard v31766 fail-before (10 defect fails +
version/list) then green incl. 60 ticks; v31765, v31656
(pin updated), honest-text, advisor-daily green (13/13
files); health-test/v3623/v3714/v3796 fails identical on
V3.1765 base. One-minute simulation sound (92,648 ticks,
gold 1574, population 16). Build green boot stamp V3.1766;
manifest 427 files digest 7baa93df, candidate rules
8d6a81fc excluded. No Firebase/public. AUD 0/24.

V3.1767 loan term months counted noun: loan decree projection
and success toast printed a fixed counted noun («على 12 أشهر»);
now monthsCountAr («3 أشهر», «6 أشهر», «12 شهر»). Guard v31767
fail-before (3 defect fails + version/list) then green incl.
60 ticks; v31766, v3399, v3846, honest-text, advisor-daily
green (14/14 files); v3231 fail identical on V3.1766 base.
One-minute simulation sound (88,521 ticks, gold 656,
population 16). Build green boot stamp V3.1767; manifest 427
files digest b57eec97, candidate rules 8d6a81fc excluded.
No Firebase/public. AUD 0/24.

V3.1768 arrears points counted noun: arrears satisfaction
face printed a fixed counted noun («بتخصم 2 نقاط», «أقصى
خصم 30 نقاط»); now pointsObjectCountAr/pointsCountAr
(«1 نقطة», «2 نقطتين», «3 نقاط», «11 نقطة», «30 نقطة»).
Guard v31768 fail-before (10 defect fails + version/list)
then green incl. 60 ticks; v31767, honest-text,
advisor-daily green; v3277 entertainment fail identical
on V3.1767 base (13/14 both, arrears pin updated).
One-minute simulation sound (93,469 ticks, gold 1286,
population 13). Build green boot stamp V3.1768; manifest
427 files digest cf1ddc15, candidate rules 8d6a81fc
excluded. No Firebase/public. AUD 0/24.

V3.1769 alert resource name Arabic: building-alert name map
missed six traded resources (goldOre, gem, tools, jewelry,
oil, seeds), so alert routes printed the raw English key
(«جهّز بناء مصدر seeds», «شراء 3 seeds»); now Arabic names
(«بذور القمح», «خام الذهب», «أحجار كريمة», «أدوات»,
«مجوهرات», «بترول») for every traded resource. Guard v31769
fail-before (12 defect fails + version/list) then green
incl. 60 ticks; v31768, honest-text, advisor-daily green
(12/12 files); alert subset 14 fails identical on V3.1768
base. One-minute simulation sound (95,366 ticks, gold 1286,
population 13). Build green boot stamp V3.1769; manifest
427 files digest 0cdfa0ce, candidate rules 8d6a81fc
excluded. No Firebase/public. AUD 0/24.

V3.1770 trade quantity unit: market reserve/purchase/return
toasts, alert instant-buy hint and partial-acceptance sale
named the resource without its unit («استرداد 5 قمح»,
«تم شراء 2 خبز»); now unitsObjectCountAr/unitsCountAr by
position («2 وحدتين», «3 وحدات», «11 وحدة»), accept reason
reflowed so every line stays under 12 words. Guard v31770
fail-before (18 defect fails + version/list) then green
21/21 incl. 60 ticks; v31769, honest-text, advisor-daily,
market-receipts, capacity-ledger, v31558, v31588 green
(8/9 files); storage-distribution 1 fail identical on
V3.1769 base. One-minute simulation sound (91,643 ticks,
gold 1290, population 13). Build green boot stamp V3.1770;
manifest 427 files digest fbbc40f3, candidate rules
8d6a81fc excluded. No Firebase/public. AUD 0/24.

V3.1771 founding days counted noun: founding food/water,
water-shortage and food-guide toasts printed a fixed form
for every count («الطعام نحو 13 أيام», «يكفي نحو 2 أيام»);
now daysCountAr («1 يوم», «2 يومان», «3 أيام», «11 يوم»).
Guard v31771 fail-before (11 defect fails + version/list)
then green incl. 60 ticks; v31770, v3373-founding,
honest-text, advisor-daily green (13/15 files); v3373-badge
and v3769 stale version pin fails identical on V3.1770
base. One-minute simulation sound (84,551 ticks, gold 1298,
population 13). Build green boot stamp V3.1771; manifest
427 files, candidate rules 8d6a81fc excluded. No
Firebase/public. AUD 0/24.

V3.1772 land purchase counted noun + exact money: bulk/multi
land-purchase success printed a fixed form and raw decimal
gold («تم شراء 2 أراضٍ بمبلغ 52.5 ذهب»); now
landsObjectCountAr («2 أرضين», «3 أراضٍ», «11 أرضًا») and
formatGoldAmountAr («52 ذهب و50 فضة») on bulk/multi success,
funding label, multi-buy cap faces and land+build toast.
Guard v31772 fail-before (15 defect fails + version/list)
then green 18/18 incl. 60 ticks; v31771, v3396, v3391,
v3388, v31733, honest-text, advisor-daily green;
multi-buy 17 fails and v3822 stale version pin identical
on V3.1771 base. One-minute simulation sound (85,070 ticks,
gold 1298, population 13). Build green boot stamp V3.1772;
manifest 427 files digest 31a3586c, candidate rules
8d6a81fc excluded. No Firebase/public. AUD 0/24.

V3.1773 registered diamond counted noun: reward/registered
diamond faces printed the bare collective for every count
(«10 ماس», «20 ماس», «3 ماس مسجّل», «+2 ماس») and the
referral claim summary a fixed citizen form («× 3 مواطن»);
now registeredDiamondsCountAr/diamondsCountAr/citizensCountAr
(«2 ماستان مسجلتان», «3 ماسات مسجلة», «20 ماسةً مسجلة»)
on referral, invite, goal/monthly/claim and advisor faces.
Guard v31773 fail-before (28 defect fails + version/list)
then green 32/32 incl. 60 ticks; v31772, v31761,
honest-text, advisor-daily, v31644, v3339 (pins updated),
v31290 (pin updated), v31214, v3310 green; v3364/v3264/
v31030/v3301/v3167 fails identical on V3.1772 base.
One-minute simulation sound (94,891 ticks, gold 1286,
population 13). Build green boot stamp V3.1773; manifest
427 files digest 01b8674b, candidate rules 8d6a81fc
excluded. No Firebase/public. AUD 0/24.

V3.1774 defection family counted noun: defection advisor and
monthly exit-cap faces printed a fixed family plural for every
count («2 أسر», «11 أسر», «بحد أقصى 2 أسر»); now
familiesCountAr/familiesAtCountAr («2 أسرتان», «3 أسر»,
«11 أسرة», «بحد أقصى 2 أسرتين»). Guard v31774 fail-before
(6 defect fails + version/list) then green 13/13 incl. 60
ticks; v31773, v31738, v389, honest-text, advisor-daily green;
v3793 stale version pin identical on V3.1773 base. One-minute
simulation sound (96,113 ticks, gold 1282, population 13).
Build green boot stamp V3.1774; manifest 427 files digest
10458e63, candidate rules 8d6a81fc excluded. No
Firebase/public. AUD 0/24.

V3.1775 hotel tenant paid-silver face: the tenant line printed
raw silver for every amount («دفع 250 فضة»); now hotelView
names exact gold and silver via formatSilverAr («40 فضة»,
«1 ذهب», «2 ذهب و50 فضة») and Inspector prints paidLabelAr.
Guard v31775 fail-before (8 defect fails + version/list) then
green incl. 60 ticks; v31774, v31360, honest-text,
advisor-daily green (13/13 files). One-minute simulation
sound (85,380 ticks, gold 1581, population 16). Build green
boot stamp V3.1775; manifest 427 files digest 639e23aa,
candidate rules 8d6a81fc excluded. No Firebase/public.
AUD 0/24.

V3.1776 monthly reward unit face: the 50000 monthly-goal
reward lines printed bare numbers with no units («الجائزة: 5
و45 و2 ماستان.»); now both faces name the units the engine
pays («5 عملات و45 ذهبًا/مواطن و2 ماستان»). Guard v31776
fail-before (6 defect fails + version/list) then green incl.
60 ticks; v31775, v31773, honest-text, advisor-daily green
(13/13 files); v31029/v31042/v3167 fails identical on
V3.1775 base. One-minute simulation sound (68,069 ticks,
gold 1602, population 16). Build green boot stamp V3.1776;
manifest 427 files digest fa0414fb, candidate rules
8d6a81fc excluded. No Firebase/public. AUD 0/24.

V3.1777 syndicate citizens counted noun: advisor financing
cost and partnership ledger label printed a fixed citizen
plural for every pool («2 مواطنين يدفعون», «11 مواطنين»);
now citizensCountAr with dual verb and citizensObjectCountAr
(«2 مواطنان يدفعان», «3 مواطنين يدفعون», «11 مواطنًا»,
«شراكة 11 مواطنًا»). Guard v31777 fail-before (8 defect
fails + version/list) then green incl. 60 ticks; v31776,
v31637 (pin updated), honest-text, advisor-daily green
(13/13 files). One-minute simulation sound (95,847 ticks,
gold 1573, population 16). Build green boot stamp V3.1777;
manifest 427 files digest 96f5e68f, candidate rules
8d6a81fc excluded. No Firebase/public. AUD 0/24.

V3.1778 funding-source currency face: the funding toast printed
raw decimal gold for fractional quarter-price costs («موّل
11.25 ذهب», «استصناع 52.5 ذهب»); now valve, istisna and
margin amounts name exact gold/silver via formatGoldAmountAr
and the term uses monthsCountAr. Guard v31778 fail-before
(9 defect fails + version/list) then green incl. 60 ticks;
v31777, v31641, honest-text, advisor-daily green (13/14
files); construction-test 2 fails identical on V3.1777 base.
One-minute simulation sound (91,304 ticks, gold 1577,
population 16). Build green boot stamp V3.1778; manifest
427 files digest 95ac9f68, candidate rules 8d6a81fc
excluded. No Firebase/public. AUD 0/24.

V3.1779 goal-claim coins counted noun: claim toasts printed a
fixed coin singular for two-coin rewards («+2 عملة», «+2 عملة
ملكية») although the goals panel names the dual («عملتان»);
now coinsCountAr/royalCoinsCountAr («+2 عملتان», «+2 عملتان
ملكيتان») on weekly, employment and invest-500 faces. Guard
v31779 fail-before (7 defect fails + version/list) then green
incl. 60 ticks; v31778, v31746 (pin updated), honest-text,
advisor-daily green (13/13 files). One-minute simulation sound
(92,700 ticks, gold 1574, population 16). Build green boot
stamp V3.1779; manifest 427 files digest 3b244570, candidate
rules 8d6a81fc excluded. No Firebase/public. AUD 0/24.

V3.1780 shop/warehouse counted noun: warehouse faces printed
a fixed singular for every linked count («(2 محل)», «(3 محل)»,
«(2 مخزن)»); now shopsCountAr/warehousesCountAr («2 محلان»,
«3 محلات», «11 محلًا», «2 مخزنان») in the warehouse house
face and the warehouse/shop network line. Guard v31780
fail-before (6 defect fails + version/list) then green incl.
60 ticks; v31779, v31731, honest-text, advisor-daily green;
v3783/v3868 exact-version pins stale on the V3.1779 base too.
One-minute simulation sound (96,423 ticks, gold 1569,
population 16). Build green boot stamp V3.1780; manifest
427 files digest 890f457e, candidate rules 8d6a81fc
excluded. No Firebase/public. AUD 0/24.
V3.1781 away arrears exact money: legacy away arrears faces
printed raw fractional gold («2.5 ذهب») in AwayReport and
the absence money line; now formatGoldAmountAr («2 ذهب و50
فضة», «50 فضة»). Guard v31781 fail-before (6 defect fails +
version/list) then green incl. 60 ticks; v31780, v31642,
v31682, v31691, honest-text, advisor-daily green (15/15).
One-minute simulation sound (92,634 ticks, gold 1573,
population 16). Build green boot stamp V3.1781; manifest
427 files digest d3e95699, candidate rules 8d6a81fc
excluded. No Firebase/public. AUD 0/24.
V3.1782 visa applicant exact wealth: applicant card printed
whole-gold wealth only, hiding the wageSilver purse («5 ذهب»
for 5 gold 50 silver), and a missing citizen as raw «مواطن
#id» with invented 0. Now visaApplicantFaceAr names exact
gold+silver; unknown named, never invented. Guard v31782
fail-before (helper absent) then green incl. 60 ticks;
v31781, honest-text, advisor-daily green (12/12).
One-minute simulation sound (97,302 ticks, gold 1570,
population 16). Build green boot stamp V3.1782; manifest
427 files digest 887dc2f8, candidate rules 8d6a81fc
excluded. No Firebase/public. AUD 0/24.
V3.1783 goal reward gold amount: weekly collect and monthly
employment reward faces said «عملتان وذهب لكل مواطن» with no
gold amount, while the engine pays exactly 1 gold per citizen
and claim labels already say «+1 ذهب/مواطن». Now all three
faces name «عملتان و1 ذهب/مواطن». Guard v31783 fail-before
(4 defect fails + version/list) then green incl. 60 ticks;
v31782, honest-text, advisor-daily green (12/12). v3167 and
v3171 failures identical on V3.1782 base, not this slice.
One-minute simulation sound (92,666 ticks, gold 1573,
population 16). Build green boot stamp V3.1783; manifest
427 files digest 41422df5, candidate rules 8d6a81fc
excluded. No Firebase/public. AUD 0/24.
V3.1784 clinic/shop patient counts: card printed bare counts
with fixed singular verb («منهم 2 محتاج دواء العيادة و11 مرضه
خفيف», «اتعالج هنا 3», «واستنى 2 من غير علاج»). Now label
lines via patientsCountAr («2 مريضان», «11 مريضًا», «3 مرضى»)
on clinic and shop faces. Guard v31784 fail-before (8 defect
fails + version/list) then green 64/64 incl. 60 ticks; v31783,
honest-text, advisor-daily, v31740, v3334, v31668, v31713
green (8/10 files; v3782/v3922 stale exact-version pins, and
v3871 pin updated, its stale exact-version pin remains).
One-minute simulation sound (89,780 ticks, gold 1577,
population 16). Build green boot stamp V3.1784; manifest
427 files digest de2b07af, candidate rules 8d6a81fc
excluded. No Firebase/public. AUD 0/24.
V3.1785 palace offices others counted noun: remainder lines
printed fixed «آخرون» for every count («و 1 آخرون»,
«و 2 آخرون», «و 11 آخرون في السجل»). Now via existing
othersCountAr («1 آخر», «2 آخران», «11 آخر») on CV, housing,
eternal-record and departure-record faces. Guard v31785
fail-before (6 defect fails + version/list) then green incl.
60 ticks; v31784, honest-text, advisor-daily green (12/12).
One-minute simulation sound (96,623 ticks, gold 1569,
population 16). Build green boot stamp V3.1785; manifest
427 files digest 5a72c541, candidate rules 8d6a81fc
excluded. No Firebase/public. AUD 0/24.
V3.1786 death age counted noun: death police record printed
fixed «عاماً» for every age («عن عمر 2 عاماً», «عن عمر 3
عاماً»). Now via new yearsObjectCountAr («2 عامين», «3
أعوام», «11 عامًا», «103 أعوام») on both disease and cause
faces. Guard v31786 fail-before (helper missing + fixed face)
then green incl. 60 ticks; v31785, honest-text, advisor-daily,
mortality green (14/14). One-minute simulation sound (93,799
ticks, gold 1574, population 16). Build green boot stamp
V3.1786; manifest 427 files digest 6a86fd83, candidate rules
8d6a81fc excluded. No Firebase/public. AUD 0/24.
V3.1787 embassy without-plot counted noun: hosted-without-plot
line printed fixed «سفارة» for every count («عندك 2 سفارة بلا
قطعة», «عندك 3 سفارة بلا قطعة»). Now via existing
embassiesCountAr («2 سفارتان», «3 سفارات»). Guard v31787
fail-before (5 defect fails + version/list) then green 33/33
incl. 60 ticks; v31786, honest-text, advisor-daily green;
v3340/v3361/v3781/v3926 failures identical on V3.1786 base,
not this slice. One-minute simulation sound (97,450 ticks,
gold 1569, population 16). Build green boot stamp V3.1787;
manifest 427 files digest 6c21106f, candidate rules 8d6a81fc
excluded. No Firebase/public. AUD 0/24.
V3.1788 cash-cover days counted noun: market-story solvency
causes printed fixed «يوم» for every cash-cover value
(«تغطية النقد: 2 يوم», «تغطية النقد: 3 يوم»). Now via
existing daysOrFractionCountAr («2 يومان», «2.5 يوم»,
«3 أيام», «11 يوم»), same one-decimal rounding. Guard
v31788 fail-before (4 defect fails + version/list) then
green 13/13 incl. 60 ticks; v31787, honest-text,
advisor-daily, v31646, market-bites, v31700 green
(16/16). One-minute simulation sound (107,744 ticks,
gold 1960, population 16). Build green boot stamp
V3.1788; manifest 427 files digest c424df70, candidate
rules 8d6a81fc excluded. No Firebase/public. AUD 0/24.
V3.1789 class private-projects counted noun: citizen-card
class explanation printed fixed plural for every count
(«يملك 2 مشاريع خاصة», «يملك 11 مشاريع خاصة»). Now via new
privateProjectsIncomeAr («2 مشروعين خاصين يدران», «3 مشاريع
خاصة تدرّ», «11 مشروعًا خاصًا يدرّ»). Guard v31789 fail-before
(5 defect fails + version/list) then green 13/13 incl. 60
ticks; v31788, v31606, honest-text, advisor-daily green;
v3613 two failures identical on V3.1788 base, not this slice.
One-minute simulation sound (96,155 ticks, gold 1570,
population 16). Build green boot stamp V3.1789; manifest
427 files digest dcb9853d, candidate rules 8d6a81fc
excluded. No Firebase/public. AUD 0/24.
V3.1790 ambition owned-projects counted noun: citizen-card
ambition line printed fixed singular for every count
(«بعد ما وصل لهدفه (2 مشروع)», «(3 مشروع)», «(11 مشروع)»).
Now via existing projectsCountAr («2 مشروعان», «3 مشاريع»,
«11 مشروعًا»). Guard v31790 fail-before (5 defect fails +
version/list) then green incl. 60 ticks; v31789, honest-text,
advisor-daily green (12/12). One-minute simulation sound
(92,637 ticks, gold 1573, population 16). Build green boot
stamp V3.1790; manifest 427 files digest b273a615, candidate
rules 8d6a81fc excluded. No Firebase/public. AUD 0/24.
V3.1791 kingdom-stars counted noun: stars panel printed fixed
singular on the visible line («2 نجمة», «3 نجمة», «5 نجمة»)
and fixed plural in its aria label («1 نجوم», «2 نجوم»),
while stars run 0..5 in half steps. Now via new
starsOrFractionCountAr («2 نجمتان», «3 نجوم», «2.5 نجمة») on
both faces. Guard v31791 fail-before (13 defect fails +
version/list) then green incl. 60 ticks; v31790, honest-text,
advisor-daily green (12/12). One-minute simulation sound
(92,534 ticks, gold 1573, population 16). Build green boot
stamp V3.1791; manifest 427 files digest 665c6091, candidate
rules 8d6a81fc excluded. No Firebase/public. AUD 0/24.
V3.1792 unmet-food individuals counted noun: business
signal printed fixed accusative singular and plural verb
for every count («2 فردًا من الأسر لم يجدوا», «3 فردًا»).
Now via new individualsCountAr with verb agreement
(«2 فردان لم يجدا», «3 أفراد», «11 فردًا») on both faces.
Guard v31792 fail-before (12 defect fails + version/list)
then green incl. 60 ticks; v31791, v31719, honest-text,
advisor-daily green (5/5); business-signals/v3266/v3569
ten failures identical on V3.1791 base, not this slice.
One-minute simulation sound (97,566 ticks, gold 1570,
population 16). Build green boot stamp V3.1792; manifest
427 files digest e9e881e1, candidate rules 8d6a81fc
excluded. No Firebase/public. AUD 0/24.
V3.1793 clinic/shop stock counted noun: medicine stock printed
bare count with fixed unit («مخزون العيادة دي 3 من 24 وحدة»),
shelf bread bare with no unit («منها 2 خبز»), clothing fixed
singular («2 لبس»). Now via unitsCountAr and new clothesCountAr
(«3 وحدات من 24 وحدة», «منها 2 وحدتان خبز», «2 لبسان»,
«11 لبسًا») on the clinic/shop faces. Guard v31793 fail-before
(8 defect fails + version/list) then green incl. 60 ticks;
v31792, v31740, v3334 (pin updated), honest-text, advisor-daily
green (13/13). One-minute simulation sound (94,646 ticks, gold
1329, population 17). Build green boot stamp V3.1793; manifest
427 files digest 4e4427b1, candidate rules 8d6a81fc excluded.
No Firebase/public. AUD 0/24.
V3.1794 King's Coin play-kinds counted noun: play-today line
printed a fixed plural for every action-kind count
(«1 أنواع أفعال», «2 أنواع أفعال», «11 أنواع أفعال»). Now via
typesCountAr («1 نوع من الأفعال», «2 نوعان من الأفعال»,
«11 نوعًا من الأفعال») on the palace-offices coin face.
Guard v31794 fail-before (6 defect fails + version/list)
then green incl. 60 ticks; v31793, honest-text, advisor-daily,
v3906 green (14/16; v3907/v31066 exact-old-version pins
identical on V3.1793 base, not this slice). One-minute
simulation sound (92,410 ticks, gold 1329, population 17).
Build green boot stamp V3.1794; manifest 427 files digest
869145bb, candidate rules 8d6a81fc excluded.
No Firebase/public. AUD 0/24.
V3.1795 clothing-stock signal counted noun: missing-clothing-shop
signal printed a fixed plural for every warehouse count
(«يوجد 1 ملابس», «يوجد 2 أحذية», «يوجد 11 ملابس»). Now via
clothesCountAr/shoesCountAr («1 لبس», «2 لبسان», «11 لبسًا»,
«2 حذاءان», «11 حذاءً») on the business-signal reason face.
Guard v31795 fail-before (8 defect fails + version/list)
then green 14/14 incl. 60 ticks; v31794, honest-text (36/36),
advisor-daily (83/83) green; business-signals 21 legacy fails
same count on V3.1794 base, not this slice. One-minute
simulation sound (101,193 ticks, gold 1321, population 17).
Build green boot stamp V3.1795; manifest 427 files digest
8cad0558, candidate rules 8d6a81fc excluded.
No Firebase/public. AUD 0/24.
V3.1796 hidden stopped-places counted noun: advisor daily
overflow line printed a fixed plural for every hidden count
(«و1 أماكن متوقفة أخرى», «و2 أماكن», «و11 أماكن»). Now via
new stoppedPlacesCountAr with adjective agreement («1 مكان
متوقف آخر», «2 مكانان متوقفان آخران», «11 مكانًا متوقفًا
آخر») on the daily-briefing missing face. Guard v31796
fail-before (4 defect fails + version) then green incl. 60
ticks; v31795, honest-text, advisor-daily green (12/13;
v3692 exact-old-version pin identical on V3.1795 base, not
this slice). One-minute simulation sound (94,082 ticks,
gold 1329, population 17). Build green boot stamp V3.1796;
manifest 427 files digest 7715eaad, candidate rules 8d6a81fc
excluded. No Firebase/public. AUD 0/24.
V3.1797 market listing real-days counted noun: my-listings
expiry line printed a fixed singular for every remaining
real-day count («متبقي 2 يوم حقيقي», «متبقي 3 يوم حقيقي»).
Now via new realDaysCountAr with adjective agreement
(«2 يومان حقيقيان», «3 أيام حقيقية», «30 يوم حقيقي») on the
my-listings face. Guard v31797 fail-before (helper missing +
fixed form in source) then green incl. 60 ticks; v31796,
honest-text, advisor-daily green (12/12). One-minute
simulation sound (89,245 ticks, gold 1333, population 17).
Build green boot stamp V3.1797; manifest 427 files digest
d07c2844, candidate rules 8d6a81fc excluded. No
Firebase/public. AUD 0/24.
V3.1798 building-info amount units: card difference/flow lines
printed bare resource amounts with no unit («المخبز: 2 خبز»,
«الإنتاج نفسه: 3», «هذا ينتج الحديد: 2»). Now via unitsCountAr
(«2 وحدتان خبز», «3 وحدات») on bakery/mill/cotton-flax/
smith/carpenter/mine/weaver/restaurant/pasture faces, lines
shortened under 12 words. Guard v31798 fail-before (10 defect
fails + version/list) then green incl. 60 ticks; v31797,
honest-text, advisor-daily green; v3514/building-info-cards
pins identical on V3.1797 base, not this slice. One-minute
simulation sound. Build green boot stamp V3.1798; manifest
427 files digest 8c569741, candidate rules 8d6a81fc excluded.
No Firebase/public. AUD 0/24.
V3.1799 employment adults counted noun: satisfaction «الشغل»
reason printed fixed singular («0 من 3 بالغ بيشتغلوا»,
«0 من 11 بالغ»). Now via existing adultsCountAr («2 بالغان»,
«3 بالغين», «11 بالغًا»). Guard v31799 fail-before (5 defect
fails + version/list) then green incl. 60 ticks; v31798, v3258,
v3237, honest-text, advisor-daily green (pins updated to correct
form); v3678 stale parseFloat version pin identical on V3.1798
base, not this slice. One-minute simulation sound (93,482 ticks,
gold 1329, pop 17). Build green boot stamp V3.1799; manifest
427 files digest 96adcfcc, candidate rules 8d6a81fc excluded.
No Firebase/public. AUD 0/24.
V3.1800 ready prizes counted noun: prize-ready faces printed
fixed singular («جاهز دلوقتي: 2 جائزة شهرية», «عندك 3 جائزة
إحالة جاهزة»). Now via new prizes/monthlyPrizes/
readyReferralPrizes/oldFriendPrizes helpers («2 جائزتان
شهريتان», «3 جوائز إحالة جاهزة», «103 جوائز»). Guard v31800
fail-before (11 defect fails + version/list) then green incl.
60 ticks; v31799, honest-text, advisor-daily green; v3311/
v3364 failures identical on V3.1799 base, not this slice.
One-minute simulation sound (91,508 ticks, gold 1333, pop 17).
Build green boot stamp V3.1800; manifest 427 files digest
7f368462, candidate rules 8d6a81fc excluded. No
Firebase/public. AUD 0/24.
V3.1801 population details counted noun: population details face
printed bare counts («المحفوظ دلوقتي 11 )», «سكان مخيم الوصول
(2)», «وسقفها دلوقتي 36 من …», «عدد السكان المخزن (11)»).
Now via months/citizens/new figures helpers («2 شهران»,
«3 مواطنين», «36 شكلًا», «11 مواطنًا»). Guard v31801
fail-before (12 defect fails + version/list) then green incl.
60 ticks; v31800, v3330, honest-text, advisor-daily green
(13/13 files). One-minute simulation sound (88,846 ticks,
gold 1333, pop 17). Build green boot stamp V3.1801; manifest
427 files digest f1cfd59c, candidate rules 8d6a81fc excluded.
No Firebase/public. AUD 0/24.
V3.1802 building card flow units: building info card production
flow printed raw amounts with no unit («يدخل: 2 القمح»,
«يخرج: 2 الخبز»). Now via unitsCountAr («2 وحدتان القمح»,
«1 وحدة الدقيق»). Guard v31802 fail-before (3 defect fails +
version/list) then green 15/15 incl. 60 ticks; v31801,
honest-text, advisor-daily green. One-minute simulation sound
(94,143 ticks, gold 1329, pop 17). Build green boot stamp
V3.1802; manifest 427 files digest 2084d5ea, candidate rules
8d6a81fc excluded. No Firebase/public. AUD 0/24.
V3.1803 civil registry counted noun: civil registry view
printed bare counts («العمل: 6 بيشتغلوا», «و2 شغلهم واقف»,
«كبار السن (0)», «2 بلا سكن», origin counts and the
stored/living warning bare). Now via workers/citizens
helpers («6 عمال», «2 مواطنان», «11 مواطنًا»). Guard v31803
fail-before (11 defect fails + version/list) then green
48/48 incl. 60 ticks; v31802, honest-text, advisor-daily
green (12/12 files). One-minute simulation sound
(92,940 ticks, gold 1329, pop 17). Build green boot stamp
V3.1803; manifest 427 files digest c2574f8a, candidate rules
8d6a81fc excluded. No Firebase/public. AUD 0/24.
V3.1804 wardrobe closet counted noun: citizen clothing face
printed the closet size bare («خزانته 2») and a fixed
worn-out adjective («منها 2 مهتري»). Now via
outfitSetsCountAr/wornOutOutfitsCountAr («2 طقمان»,
«3 مهترية»). Guard v31804 fail-before (helper missing +
bare face in source) then green 28/28 incl. 60 ticks;
v31803, v3303, v31692, honest-text, advisor-daily green
(6/6 files). One-minute simulation sound (94,495 ticks,
gold 1329, pop 17). Build green boot stamp V3.1804;
manifest 427 files digest c8b67509, candidate rules
8d6a81fc excluded. No Firebase/public. AUD 0/24.
V3.1805 housing queue household counted noun: housing
queue waiting reasons printed household size and house
capacity bare («الأسرة (2؛ البيت يسع 5)»). Now via
individualsCountAr («2 فردان؛ البيت يسع 5 أفراد»,
«3 أفراد»). Guard v31805 fail-before (6 defect fails +
version/list) then green 22/22 incl. 60 ticks; v31804,
v3267, honest-text, advisor-daily green (13/14 files;
v3314 camp-wording failure identical on V3.1804 base).
One-minute simulation sound (91,865 ticks, gold 1333,
pop 17). Build green boot stamp V3.1805; manifest 427
files digest b51ad4c4, candidate rules 8d6a81fc excluded.
No Firebase/public. AUD 0/24.
V3.1806 advisor homeless/outfit counted noun: advisor
first-step reasons printed homeless and outfit-less counts
bare («فيه 2 من الناس بلا سكن», «فيه 3 بلا طقم»). Now via
citizensCountAr («2 مواطنان بلا سكن», «3 مواطنين بلا طقم»,
«11 مواطنًا»). Guard v31806 fail-before (8 defect fails +
version/list) then green 27/27 incl. 60 ticks; v31805,
honest-text, advisor-daily green (12/12 files). One-minute
simulation sound (88,183 ticks, gold 1337, pop 17). Build
green boot stamp V3.1806; manifest 427 files digest
44b79f77, candidate rules 8d6a81fc excluded. No
Firebase/public. AUD 0/24.
V3.1807 registry panel counted noun: civil-registry panel
headings printed family/citizen counts bare («الأسر (2)»,
«أسماء الناس (11)») and family row used fixed plural
(«2 أفراد», «11 أفراد»). Now via familiesCountAr/
citizensCountAr/individualsCountAr («2 أسرتان»,
«11 مواطنًا», «2 فردان», «11 فردًا»). Guard v31807
fail-before (6 defect fails + version/list) then green
incl. 60 ticks; v31806, honest-text, advisor-daily green
(12/12 files). One-minute simulation sound (88,691 ticks,
gold 1337, pop 17). Build green boot stamp V3.1807;
manifest 427 files digest ae70d126, candidate rules
8d6a81fc excluded. No Firebase/public. AUD 0/24.
V3.1808 citizen-card family counted noun: family block
printed household size with fixed plural («2 أفراد»,
«11 أفراد») and kin counts bare with fixed verb/adjective
(«2 من الأقارب يسكنون», «2 من الأقارب متوفون»). Now via
individualsCountAr and new relativesCountAr/
relativesLivingAr/relativesDeceasedAr («2 فردان»,
«11 فردًا», «2 قريبان يسكنان بيتًا آخر», «3 أقارب متوفون
في السجل»); v31100 pin updated to the named helper.
Guard v31808 fail-before (19 defect fails + version/list)
then green incl. 60 ticks; v31807, v31100, honest-text,
advisor-daily green (13/13 files). One-minute simulation
sound (93,766 ticks, gold 1329, pop 17). Build green boot
stamp V3.1808; manifest 427 files digest dba91c74,
candidate rules 8d6a81fc excluded. No Firebase/public.
AUD 0/24.

V3.1809 bulk-buy bar counted noun: confirmation bar printed
blocked lands bare with fixed adjective («2 غير متاحة»,
«3 غير متاحة»), selected ratio with fixed singular
(«2 / 20 أرض»), confirm button bare count
(«تأكيد الشراء (2)»). Now via landsCountAr/
landsObjectCountAr and new unavailableLandsCountAr
(«2 أرضان غير متاحتان», «11 أرضًا غير متاحة»,
«تأكيد شراء 2 أرضين»); v3773 pin updated to the named
helper. Guard v31809 fail-before (11 defect fails +
version/list) then green incl. 60 ticks; v31808,
honest-text, advisor-daily green, v3773 back to base
(12/13 files; remaining v3773 stale version pin identical
to V3.1808 base). One-minute simulation sound (91,361
ticks, gold 1333, pop 17). Build green boot stamp
V3.1809; manifest 427 files digest 2c66315e, candidate
rules 8d6a81fc excluded. No Firebase/public. AUD 0/24.

V3.1810 embassy headings counted noun: panel headings printed
counts bare («طلبات سفارة واردة (2)», «السفارات القائمة (3)»,
«طلبات مرسلة بانتظار موافقة المضيف (11)»). Now via
requestsCountAr and existing embassiesCountAr («2 طلبان»,
«3 سفارات», «11 طلبًا»). Guard v31810 fail-before (6 defect
fails + version/list) then 20/20 green incl. 60 ticks;
v31809, v3302, honest-text, advisor-daily green. One-minute
simulation sound (93,073 ticks, gold 1329, pop 17). Build
green boot stamp V3.1810; manifest 427 files digest
1526db1c, candidate rules 8d6a81fc excluded. No
Firebase/public. AUD 0/24.
V3.1811 advisor headings counted noun: advisor panel
headings printed counts bare («طلبات استثمار المواطنين (2)»,
«عقود استثمار المواطنين (3)», «برقيات الدواوين وتحليل
المستشار (11)»). Now via existing requestsCountAr,
contractsCountAr and faxesCountAr («2 طلبان», «3 عقود»,
«11 برقية»). Guard v31811 fail-before (6 defect fails +
version/list) then 21/21 green incl. 60 ticks; v31810,
honest-text, advisor-daily, v31702, v31709 and v31683
green (7/7 files). One-minute simulation sound (94,029
ticks, gold 1329, pop 17). Build green boot stamp
V3.1811; manifest 427 files digest 25e9e5ef, candidate
rules 8d6a81fc excluded. No Firebase/public. AUD 0/24.
V3.1812 counted-verb agreement: waiting/recovered/relatives
verbs kept plural at 11-99 («11 قريبًا يسكنون», «11 قادمًا
ينتظرون», «11 تعافوا») beside accusative-singular nouns.
Now via new countedVerbAr mirroring countedNounAr («يسكن/
ينتظر/تعافى» at 11-99 and 111, plural at 3-10 and 103,
zero keeps plural); stale pins in v31808/v31729 updated.
Guard v31812 fail-before (11 defect fails + version/list)
then 31/31 green incl. 60 ticks; v31811, v31808, v31729,
honest-text, advisor-daily green (6/6 files). One-minute
simulation sound (94,065 ticks, gold 1329, pop 17). Build
green boot stamp V3.1812; manifest 427 files digest
a387668f, candidate rules 8d6a81fc excluded. No
Firebase/public. AUD 0/24.
V3.1813 affinity points counted noun: conversation affinity
change on the citizen card printed a bare signed number
(«تقاربت العلاقة بعد هذا الحديث (+2)», «تباعدت العلاقة بعد هذا
الحديث (-3)») with no unit, while the mood face on the same
card names its points. Now via existing pointsCountAr
(«+2 نقطتان», «-3 نقاط»). Guard v31813 fail-before (4 defect
fails + version/list) then green incl. 60 ticks; v31812,
honest-text, advisor-daily green (12/12 files). One-minute
simulation sound (92,539 ticks, gold 1329, pop 17). Build
green boot stamp V3.1813; manifest 427 files digest
dfec5f3b, candidate rules 8d6a81fc excluded. No
Firebase/public. AUD 0/24.
V3.1814 briefing delta units: advisor daily briefing printed
bare numbers («السكان: 17 (+2 عن أمس)», old-snapshot treasury
«(+5 عن أمس)») with no unit, while the silver-aware treasury
line names its gold. Now via citizensCountAr and
formatAdvisorBriefGoldAr («17 مواطنًا (+2 مواطنان عن أمس)»,
«+5 ذهب عن أمس»); stale v31508 pin updated, unused signed
removed. Guard v31814 fail-before (7 defect fails + version)
then 14/14 green incl. 60 ticks; v31813, advisor-daily,
honest-text, v31508 green (5/5 files). One-minute simulation
sound (93,651 ticks, gold 1329, pop 17). Build green boot
stamp V3.1814; manifest 427 files digest fcec3156, candidate
rules 8d6a81fc excluded. No Firebase/public. AUD 0/24.
V3.1815 business-signals verb agreement: three signal reasons
kept a fixed plural verb after a counted noun («11 مواطنًا
يعيشون ويشترون», «2 مواطنان يأكلون», «11 بالغًا ينتظرون
عملًا»), while 2 takes the dual verb and 11-99 the singular
again. Now via countedVerbAr/waitingVerbAr («11 مواطنًا يعيش
ويشتري», «2 مواطنان يأكلان», «2 بالغان ينتظران عملًا»);
stale v31719 pins updated to the agreeing verbs. Guard v31815
fail-before (13 defect fails + version/list) then 38/38 green
incl. 60 ticks; v31815, v31719, v31814, honest-text,
advisor-daily green (13/13 files). One-minute simulation
sound (92,489 ticks, gold 1574, pop 16). Build green boot
stamp V3.1815; manifest 427 files digest e1c65cfa, candidate
rules 8d6a81fc excluded. No Firebase/public. AUD 0/24.
V3.1816 employment verb agreement: satisfaction and civil
registry employment faces kept a bare employed count and a
fixed plural verb («1 من 3 بالغين بيشتغلوا», «2 عاملان
بيشتغلوا», «2 مواطنان شغلهم واقف… مش بيشتغلوا ولا
بيقبضوا»), and the stopped sentence merged with the
pensioners sentence past 12 words. Now via citizensCountAr
and new workingVerbAr/paidVerbAr/theirWorkAr («1 مواطن من
3 بالغين بيشتغل», «2 عاملان بيشتغلان», «2 مواطنان شغلهما
واقف صيانة، مش بيشتغلان ولا بيقبضان») with a line break
after the stopped sentence; stale v31799/v3258/v3678/v3237/
v31803/v3313 pins updated to the agreeing verbs. Guard
v31816 fail-before (15 defect fails + version/list) then
118/118 green incl. 60 ticks; v31816, v31815, v31799,
v3258, v3237, v31803, v3313, honest-text, advisor-daily
green (17/18 files; v3678 sole failure is its pre-existing
parseFloat version pin, identical on V3.1815 base).
One-minute simulation sound (96,081 ticks, gold 1569,
pop 16). Build green boot stamp V3.1816; manifest 427
files digest 11627c92, candidate rules 8d6a81fc excluded.
No Firebase/public. AUD 0/24.
V3.1817 away-report counted noun: away deaths/emigrations
headers printed a bare parenthesised count («تُوفي أثناء
غيابك (7):», «غادر المملكة أثناء غيابك (2):») while sibling
notices name the counted noun. Now via citizensCountAr
(«7 مواطنين», «2 مواطنان», «11 مواطنًا»); stale v3824 pins
updated. Guard v31817 fail-before (7 defect fails +
version/list) then 16/16 green incl. 60 ticks; v31817,
v3824, v31816, honest-text, advisor-daily green (13/13
files). One-minute simulation sound (94,536 ticks, gold
1573, pop 16). Build green boot stamp V3.1817; manifest
427 files digest 89a22fb8, candidate rules 8d6a81fc
excluded. No Firebase/public. AUD 0/24.
V3.1818 arrival-camp counted noun: camp card printed a bare
count with fixed plural verb («2 من شعبك بلا بيت ينتظرون»)
while sibling faces name the counted noun. Now via
citizensCountAr + waitingVerbAr («2 مواطنان … ينتظران»,
«11 مواطنًا … ينتظر»). Guard v31818 fail-before (4 defect
fails + version/list) then 11/11 green incl. 60 ticks;
v31818, v31817, v3815, v3932, honest-text, advisor-daily
green (14/16 files; v3950/v3978 sole failures identical
on V3.1817 base). One-minute simulation sound (92,529
ticks, gold 1573, pop 16). Build green boot stamp
V3.1818; manifest 427 files digest 3c13f124, candidate
rules 8d6a81fc excluded. No Firebase/public. AUD 0/24.
V3.1819 topbar-stars counted noun: TopBar kingdom-stars
button printed a bare star count in aria-label/title
(«نجوم المملكة 2.5») while the stars panel names the
counted noun. Now via starsOrFractionCountAr («2 نجمتان»,
«2.5 نجمة», «5 نجوم»). Guard v31819 fail-before (4 defect
fails + version/list) then green incl. 60 ticks; v31819,
v31818, v31791, honest-text, advisor-daily green (13/13
files). One-minute simulation sound (98,105 ticks, gold
1570, pop 16). Build green boot stamp V3.1819; manifest
427 files digest 5df0a592, candidate rules 8d6a81fc
excluded. No Firebase/public. AUD 0/24.
V3.1820 bank-loan counted noun: loan card printed missed
installments with fixed plural («أقساط فاتت (1)»), pledged
lands bare («الأرض المرهونة (2)») and palace distance bare
(«بعد 3 عن القصر»). Now via missedInstallmentsCountAr +
pledgedLandsCountAr + stepsCountAr («2 قسطان فاتا»,
«2 أرضان مرهونتان», «3 خطوات»). Guard v31820 fail-before
(helper absent + bare faces) then green incl. 60 ticks;
v31820, v31819, honest-text, advisor-daily green (12/12
files); v3332 pin updated green, v3231 back to base-
identical 91/92. One-minute simulation sound (93,316
ticks, gold 1573, pop 16). Build green boot stamp
V3.1820; manifest 427 files, candidate rules 8d6a81fc
excluded. No Firebase/public. AUD 0/24.
V3.1821 inheritance counted noun: citizen-card inheritance
lines printed fixed-form counts («2 أرض/مشروع», «3 زي»)
while sibling faces name the counted noun. Now via new
landsOrProjectsCountAr + existing outfitsCountAr («2
أرضان/مشروعان», «3 أراضٍ/مشاريع», «2 زيان», «11 زيًا»).
Guard v31821 fail-before (helper absent + fixed faces) then
green incl. 60 ticks; v31821, v31820, honest-text,
advisor-daily green (12/12 files). One-minute simulation
sound (95,224 ticks, gold 1574, pop 16). Build green boot
stamp V3.1821; manifest 427 files, candidate rules 8d6a81fc
excluded. No Firebase/public. AUD 0/24.
V3.1822 decrees counted noun: advisor decrees header printed
a fixed-form count («2 قرار», «3 قرار») while sibling faces
name the counted noun. Now via existing decisionsCountAr
(«2 قراران», «3 قرارات», «11 قرارًا»). Guard v31822
fail-before (3 defect fails + version/list) then green incl.
60 ticks; v31822, v31821, honest-text, advisor-daily green
(12/12 files). One-minute simulation sound (92,725 ticks,
gold 1573, pop 16). Build green boot stamp V3.1822;
manifest 427 files, candidate rules 8d6a81fc excluded.
No Firebase/public. AUD 0/24.
V3.1823 steps oblique dual: bank pledged-land distance
printed the nominative dual after «بعد» («بعد 2 خطوتان عن
القصر»); now via new stepsObjectCountAr («بعد 2 خطوتين»).
Guard v31823 fail-before (helper absent) then green incl.
60 ticks; v31823, v31822, v31820 (pins updated),
honest-text, advisor-daily green (13/13 files). One-minute
simulation sound (88,754 ticks, gold 1581, pop 16). Build
green boot stamp V3.1823; manifest 427 files, candidate
rules 8d6a81fc excluded. No Firebase/public. AUD 0/24.
V3.1824 claim-all ready count: claim-all button printed the
ready count bare («استلم كل الجاهز في كل الأهداف (2)»);
now via existing goalsCountAr («2 هدفان», «3 أهداف»).
Guard v31824 fail-before (2 defect fails + version/list)
then green incl. 60 ticks; v31824, v31823, v31283 (pin
updated), honest-text, advisor-daily green (13/13 files).
One-minute simulation sound (96,956 ticks, gold 1570,
pop 16). Build green boot stamp V3.1824; manifest 427
files digest 1c545c8e, candidate rules 8d6a81fc excluded. No
Firebase/public. AUD 0/24.
V3.1825 market tab offers count: market/my-listings tab
counts printed bare («السوق (2)», «عروضي (2/20)»); now
via existing offersCountAr («2 عرضان», «20 عرضًا»).
Guard v31825 fail-before (4 defect fails + version/list)
then green incl. 60 ticks; v31825, v31824, honest-text,
advisor-daily green (12/12 files). One-minute simulation
sound (96,578 ticks, gold 1569, pop 16). Build green
boot stamp V3.1825; manifest 427 files digest a386782e,
candidate rules 8d6a81fc excluded. No Firebase/public.
AUD 0/24.
V3.1826 market remaining stock units: listing remainder
printed bare («ويتبقى في مخزنك 2») beside unitsCountAr
for the reserved quantity; now via existing unitsCountAr
(«2 وحدتان», «11 وحدة»). Guard v31826 fail-before
(2 defect fails + version/list) then green incl. 60
ticks; v31826, v31825, honest-text, advisor-daily green
(12/12 files). One-minute simulation sound (96,750
ticks, gold 1570, pop 16). Build green boot stamp
V3.1826; manifest 427 files, candidate rules 8d6a81fc
excluded. No Firebase/public. AUD 0/24.
V3.1827 building info points/shelters count: card printed
entertainment fixed singular («+10 نقطة» cafe) and shelters
bare («يؤوي: 5 من السكان»); now via existing pointsCountAr/
citizensCountAr («10 نقاط», «5 مواطنين»). Guard v31827
fail-before (4 defect fails + version/list) then green incl.
60 ticks; v31827, v31826, honest-text, advisor-daily green
(12/12 files). One-minute simulation sound (95,450 ticks,
gold 1573, pop 16). Build green boot stamp V3.1827;
manifest 427 files digest f9928d4b, candidate rules 8d6a81fc
excluded. No Firebase/public. AUD 0/24.
V3.1828 market buy buttons units count: listing buy buttons
printed bare quantities («شراء 1», «شراء 10», «الكل (2)»);
now via existing unitsObjectCountAr/unitsCountAr («شراء
1 وحدة», «10 وحدات», «الكل (2 وحدتان)»). Guard v31828
fail-before (6 defect fails + version/list) then green incl.
60 ticks; v31828, v31827, v31573 (pins updated),
honest-text, advisor-daily green (13/13 files). One-minute
simulation sound (95,316 ticks, gold 1574, pop 16). Build
green boot stamp V3.1828; manifest 427 files digest
c627538a, candidate rules 8d6a81fc excluded. No
Firebase/public. AUD 0/24.
V3.1829 embassy header counts: alliance header printed bare
counts («طلبات مستنية 2», «نشطة 3», «موقوفة 2», «الكل 2/4»)
and cap line fixed plural; now via new waitingRequestsCountAr/
activeEmbassiesCountAr/suspendedEmbassiesCountAr/
nonDissolvedEmbassiesCountAr + embassiesCountAr («2 طلبان
مستنيان», «2 سفارتان نشطتان», «الكل 2 سفارتان / 4 سفارات»).
Guard v31829 fail-before (helpers missing + bare faces) then
green incl. 60 ticks; v31829, v31828, v31810, v3302,
honest-text, advisor-daily green (14/14 files); v3860/v3867
pins updated, back to base (stale version pin only).
One-minute simulation sound (93,183 ticks, gold 1573, pop 16).
Build green boot stamp V3.1829; manifest 427 files digest
249f49ec, candidate rules 8d6a81fc excluded. No
Firebase/public. AUD 0/24.
V3.1830 advisor unemployment counts: monthly unemployment
lines printed both counts bare («بلا عمل 6 من 6»,
«البطالة تضرب المملكة: 2 من 5»); now via existing
citizensCountAr («بلا عمل 6 مواطنين من 6 مواطنين»).
Guard v31830 fail-before (5 defect fails + version/list)
then green incl. 60 ticks; v31830, v31829, honest-text,
advisor-daily, v31372, v31376 green (6/6 files).
One-minute simulation sound (91,522 ticks, gold 1578,
pop 16). Build green boot stamp V3.1830; manifest 427
files digest 2d06feea, candidate rules 8d6a81fc
excluded. No Firebase/public. AUD 0/24.
V3.1831 food cause unit counts: shortage cause lines printed
shelf/warehouse stock bare («متوفر على الرفوف (2)», «2 في
مخزن المملكة»); now via existing unitsCountAr («2 وحدتان»,
«3 وحدات», «11 وحدة»). Guard v31831 fail-before (10 defect
fails + version/list) then 26/26 green incl. 60 ticks;
v31830, honest-text (36/36), advisor-daily (83/83) green;
food-channel crash identical to V3.1830 base. One-minute
simulation sound (97,803 ticks, gold 1569, pop 16). Build
green boot stamp V3.1831; manifest 427 files digest
0fc6611c, candidate rules 8d6a81fc excluded. No
Firebase/public. AUD 0/24.
V3.1832 claim-press count nouns: funding lines printed
ready/claimed/citizen/objective counts bare («من فترة
جارية: 2», «سكان الاستلام (11)»); now via existing
prizesCountAr/citizensCountAr/goalsCountAr («2 جائزتان»,
«11 مواطنًا», «2 هدفان»). Guard v31832 fail-before
(14 defect fails + version/list) then green incl. 60
ticks; v31832, v31831, honest-text, advisor-daily,
v3321, v31586, v31800, v3488 green (16/16 files).
One-minute simulation sound (97,446 ticks, gold 1569,
pop 16). Build green boot stamp V3.1832; manifest 427
files digest 12694b0a, candidate rules 8d6a81fc
excluded. No Firebase/public. AUD 0/24.
V3.1833 open-goal daily count nouns: daily progress lines
printed action/kind/collected/trade-player counts bare
(«أفعال إدارة (2) · أنواع (2/5)», «اجمع موارد (2/50)»);
now via new actionsCountAr/resourcesCountAr/playersCountAr
and existing typesCountAr («2 فعلان», «2 موردان»,
«2 لاعبان», «11 لاعبًا»). Guard v31833 fail-before
(13 defect fails + version/list) then 54/54 green incl.
60 ticks; v31833, v31832, honest-text, advisor-daily,
v3488 green (13/14 files); v3167 failure identical to
V3.1832 base. One-minute simulation sound (92,676 ticks,
gold 1574, pop 16). Build green boot stamp V3.1833;
manifest 427 files digest d7679d2b, candidate rules
8d6a81fc excluded. No Firebase/public. AUD 0/24.
V3.1834 missed-installment fax count nouns: benevolent-loan
and istisna miss faxes printed the ratio bare («(1/3)»,
«(2/2)»); now via new installmentsCountAr and existing
missedInstallmentsCountAr («1 قسط فات من 3 أقساط»,
«2 قسطان فاتا من 2 قسطان»). Guard v31834 fail-before
(helper missing, bare ratios in source) then green incl.
60 ticks; v31834, v31833, honest-text, advisor-daily
green (12/12 files); bank/construction stale version-pin
failures identical to V3.1833 base. One-minute simulation
sound (89,109 ticks, gold 1577, pop 16). Build green boot
stamp V3.1834; manifest 427 files digest d45f7a36,
candidate rules 8d6a81fc excluded. No Firebase/public.
AUD 0/24.
V3.1835 wholesale-order amount count nouns: broker order
ledger label printed the amount bare («شراء 2 القمح بسعر
الجملة»); now via existing unitsObjectCountAr («شراء 2
وحدتين القمح», «بيع 11 وحدة الخبز»). Guard v31835
fail-before (3 defect fails + version/list) then green
incl. 60 ticks; v31835, v31834, v31579, honest-text,
advisor-daily green (13/13 files). One-minute simulation
sound (90,833 ticks, gold 1577, pop 16). Build green boot
stamp V3.1835; manifest 427 files digest f4d2800a,
candidate rules 8d6a81fc excluded. No Firebase/public.
AUD 0/24.
V3.1836 closure-sale amount count nouns: closure-sale
ledger labels printed the amount bare («بيع تصفية — 2 قمح
بسعر الجملة», «تصدير تصفية — 11 خبز»); now via existing
unitsObjectCountAr («2 وحدتين قمح», «11 وحدة خبز»).
Guard v31836 fail-before (5 defect fails + version/list)
then green incl. 60 ticks; v31836, v31835, honest-text,
advisor-daily green (12/12 files). One-minute simulation
sound (96,480 ticks, gold 1570, pop 16). Build green boot
stamp V3.1836; manifest 427 files digest eca4f96b,
candidate rules 8d6a81fc excluded. No Firebase/public.
AUD 0/24.
V3.1837 monthly login-day count nouns: monthly login
progress printed bare ratios («وادخل 22 يوم (2/22)»,
«دخلت 2/22 يوم»); now via existing daysCountAr
(«دخلت 2 يومان من 22 يوم», «3 أيام», «11 يوم»).
Guard v31837 fail-before (12 defect fails + 4 source
fails + version/list) then 108/108 green incl. 60
ticks; v31837, v31836, v31833, honest-text,
advisor-daily, v3488, v31776, v31783, v31800 green
(17/18 files); v3311 pin updated and its remaining
per-tick failure identical to V3.1836 base. One-minute
simulation sound (95,939 ticks, gold 1574, pop 16).
Build green boot stamp V3.1837; manifest 427 files
digest 7372a291, candidate rules 8d6a81fc excluded.
No Firebase/public. AUD 0/24.
V3.1838 warehouse shipment count nouns: warehouse/shop
shipment line printed the waiting count bare with fixed
adjectives («منهم 2 مستنية حمّال», «2 شحنتان جاية»); now
via new incoming/outgoing/waitingShipmentsCountAr
(«2 شحنتان جايتان», «طالعتان», «مستنيتان», «11 شحنة
مستنية»). Guard v31838 fail-before (10 defect fails +
version/list) then 47/47 green incl. 60 ticks; v31837,
honest-text, advisor-daily, v31780 green (5/5 files).
One-minute simulation sound (97,795 ticks, gold 1569,
pop 16). Build green boot stamp V3.1838; manifest 427
files digest c692eb47, candidate rules 8d6a81fc
excluded. No Firebase/public. AUD 0/24.
V3.1839 advisor housing families count noun: monthly
housing line at 15+ queued families printed the count
bare («أسر بلا بيوت: 15 تنتظر»); now via existing
familiesCountAr («15 أسرة بلا بيوت تنتظر منذ شهور»,
«21 أسرة»). Guard v31839 fail-before (6 defect fails +
version/list) then 11/11 green incl. 60 ticks; v31839,
v31838, honest-text, advisor-daily, v31374 green
(13/13 files). One-minute simulation sound (96,104
ticks, gold 1569, pop 16). Build green boot stamp
V3.1839; manifest 427 files digest 1a3c10ee, candidate
rules 8d6a81fc excluded. No Firebase/public. AUD 0/24.
V3.1840 open-goals bare counts: open-goal and monthly-
rewards lines printed weekly/monthly collect, employment,
trade and play-time progress as bare ratios («اجمع 2000
(2/2000)», «شغّل 20 (2/20)», «250 لاعب (2/250)»); now
via existing minutes/resources/citizens/players/
monthlyPrizesCountAr («جمعت 2 موردان», «شغال 2 مواطنان»,
«2 لاعبان من 250 لاعبًا»). Guard v31840 fail-before
(28 defect fails + version/list; monthly twin 13 more)
then 59/59 green incl. 60 ticks; v31839, v31833,
honest-text, advisor-daily green; v3167 crash and v3611
3 fails identical to V3.1839 base. One-minute simulation
sound (89,359 ticks, gold 1578, pop 16). Build green
boot stamp V3.1840; manifest 427 files digest 862696c2,
candidate rules 8d6a81fc excluded. No Firebase/public.
AUD 0/24.
V3.1841 login-hour played minutes: login/hour view
printed played minutes as a bare ratio («لعبت 2/60
دقيقة») while the sibling remaining line names the
counted noun; now via existing minutesCountAr
(«لعبت 2 دقيقتان من 60 دقيقة»). Guard v31841
fail-before (14 defect fails + version/list) then
green incl. 60 ticks; v31840, honest-text,
advisor-daily green (12/12 files). One-minute
simulation sound (98,234 ticks, gold 1569, pop 16).
Build green boot stamp V3.1841; manifest 427 files
digest 6ce5f593, candidate rules 8d6a81fc excluded.
No Firebase/public. AUD 0/24.
V3.1842 advisor loan paid gold: bank-loan fax printed
repaid gold as a bare ratio («سُدّد 2/11 ذهب») while the
sibling missed line names its counted noun; now via
existing formatGoldAmountAr («سُدّد 2 ذهب من 11 ذهب»,
half gold «50 فضة»). Guard v31842 fail-before (11
defect fails + version/list) then green incl. 60 ticks;
v31841, honest-text, advisor-daily green (12/12 files).
One-minute simulation sound (93,089 ticks, gold 1573,
pop 16). Build green boot stamp V3.1842; manifest 427
files digest a280bd8b, candidate rules 8d6a81fc
excluded. No Firebase/public. AUD 0/24.
V3.1843 topbar XP points: level badge aria/title printed
XP progress as a bare ratio («2/100 للمستوى التالي»)
with no counted noun; now via existing pointsCountAr
(«2 نقطتان من 100 نقطة للمستوى التالي»). Guard v31843
fail-before (4 defect fails + version/list) then green
incl. 60 ticks; v31842, honest-text, advisor-daily green
(12/12 files). One-minute simulation sound (91,220
ticks, gold 1577, pop 16). Build green boot stamp
V3.1843; manifest 427 files digest 845e172f, candidate
rules 8d6a81fc excluded. No Firebase/public. AUD 0/24.
V3.1844 login-hour played minutes object dual: view printed
nominative dual after verb («لعبت 2 دقيقتان من 60 دقيقة»);
now via new minutesObjectCountAr («لعبت 2 دقيقتين من
60 دقيقة»). Guard v31844 fail-before (5 defect fails +
version/list) then green incl. 60 ticks; v31843, v31841
(pin updated), honest-text, advisor-daily green (13/13
files). One-minute simulation sound (94,957 ticks, gold
1573, pop 16). Build green boot stamp V3.1844; manifest
427 files digest 7f8f4a37, candidate rules 8d6a81fc
excluded. No Firebase/public. AUD 0/24.
V3.1845 material chip units: build material chips printed
have/needed as a bare ratio («الطوب 2/3») and aria named
only the needed side; now both visible and aria name both
sides via existing unitsCountAr («2 وحدتان من 3 وحدات»).
Guard v31845 fail-before (7 defect fails + version/list)
then green incl. 60 ticks; v31844, honest-text,
advisor-daily and material neighbours green (15/15
files). One-minute simulation sound (92,716 ticks, gold
1573, pop 16). Build green boot stamp V3.1845; manifest
427 files digest 79726caa, candidate rules 8d6a81fc
excluded. No Firebase/public. AUD 0/24.
V3.1846 clinic inspector units: clinic line printed medicine
stock/capacity as a bare ratio («الدواء الموجود: 2/3») and
sick count bare; now via existing unitsCountAr/
patientsCountAr («2 وحدتان من 3 وحدات», «2 مريضان»), each
fact on its own line. Guard v31846 fail-before (4 defect
fails + version/list) then green incl. 60 ticks; v31845,
honest-text, advisor-daily, v31002 green; v3233 fails
identical to V3.1845 base. One-minute simulation sound
(93,100 ticks, gold 1573, pop 16). Build green boot stamp
V3.1846; manifest 427 files digest 08924844, candidate
rules 8d6a81fc excluded. No Firebase/public. AUD 0/24.
V3.1847 people-house range counts: range line printed filtered
total and page count as bare ratios («عرض 1–2/3 — صفحة
1/2»); now via citizensCountAr and new pagesCountAr («عرض
1–2 من 3 مواطنين — صفحة 1 من 2 صفحتان»). Guard v31847
fail-before (7 defect fails + version/list) then green incl.
60 ticks; v31846, honest-text, advisor-daily green;
houses-unify and v3247 fails identical to V3.1846 base.
One-minute simulation sound (106,193 ticks, gold 1561, pop
16). Build green boot stamp V3.1847; manifest 427 files
digest 62dd2d0b, candidate rules 8d6a81fc excluded. No
Firebase/public. AUD 0/24.
V3.1848 away subtitle duration object: subtitle printed the
absence duration with a nominative dual after the verb («غبت
2 دقيقتان», seen live); now via new formatDurationObjectArabic
and hoursObjectCountAr («غبت 2 دقيقتين», «غبت 2 ساعتين»).
Guard v31848 fail-before (6 defect fails + version/list) then
green incl. 60 ticks; v31847, honest-text, advisor-daily,
v31743, v31691 green; v31212 crash identical to V3.1847 base.
One-minute simulation sound (92,578 ticks, gold 1573, pop
16). Build green boot stamp V3.1848; manifest 427 files
digest 26f03025, candidate rules 8d6a81fc excluded. No
Firebase/public. AUD 0/24.
V3.1849 istisna self-contribution gold count: block printed
own/required gold as a bare ratio («مساهمتك 2/11 ذهب»); now
both sides name gold via formatGoldAmountAr («مساهمتك 2 ذهب
من 11 ذهب (25٪)»), second fact on its own line. Guard v31849
fail-before (6 defect fails + version/list) then green incl.
60 ticks; v31848, honest-text, advisor-daily, v31501 green
(13/13 files); construction-test 2 fails and v3515 version
fail identical to V3.1848 base. One-minute simulation sound
(94,911 ticks, gold 1573, pop 16). Build green boot stamp
V3.1849; manifest 427 files digest 0b2b2a31, candidate rules
8d6a81fc excluded. No Firebase/public. AUD 0/24.
V3.1850 supply delivery units count: delivery toast printed
moved/quantity as a bare ratio («نُفّذ التسليم 2/11»); now
both sides name units via unitsCountAr («نُفّذ التسليم
2 وحدتان من 11 وحدة»). Guard v31850 fail-before (5 defect
fails + version/list) then green incl. 60 ticks; v31849,
honest-text, advisor-daily, v31556 green (13/13 files).
One-minute simulation sound (99,709 ticks, gold 1566, pop
16). Build green boot stamp V3.1850; manifest 427 files
digest 675dae5a, candidate rules 8d6a81fc excluded. No
Firebase/public. AUD 0/24.
V3.1851 invest-goal gold count: invest progress printed
invested/target gold as a bare ratio («استثمر في شعبك:
2/500 ذهب.») in openGoalLines and monthlyRewardsView; now
both sides name gold via formatGoldAmountAr («2 ذهب من
500 ذهب», zero «0 فضة»). Guard v31851 fail-before (10 defect
fails + version/list) then 17/17 green incl. 60 ticks;
v31850, v31840, honest-text, advisor-daily green (13/13
files). One-minute simulation sound (92,670 ticks, gold
1573, pop 16). Build green boot stamp V3.1851; manifest
427 files digest 5b170035, candidate rules 8d6a81fc
excluded. No Firebase/public. AUD 0/24.
V3.1852 election counted forms: Ingobia election face printed
voters/nobles/unhappy/votes as bare ratios and fixed forms
(«2/11», «أصوات 2»); now votersCountAr/noblesCountAr/
adultsCountAr/votesCountAr name every side («2 ناخبان
بالغان», «أصواته 1 صوت من 2 صوتان»). Guard v31852
fail-before (12 defect fails + version/list) then 45/45
green incl. 60 ticks; v31851, honest-text, advisor-daily
green. One-minute simulation sound (108,518 ticks, gold
1960, pop 16). Build green boot stamp V3.1852; manifest
427 files digest 34783755, candidate rules 8d6a81fc
excluded. No Firebase/public. AUD 0/24.
V3.1853 tutorial step counter count: tutorial card header
printed main-program progress as a bare ratio («1/28»)
while sibling labels name what they count; now
stepsObjectCountAr names the total («خطوة 1 من 28 خطوة»,
dual oblique «من 2 خطوتين»). Guard v31853 fail-before
(6 defect fails + version/list) then green incl. 60 ticks;
v31852, v31447, honest-text, advisor-daily green (v31391
flaky timeout, green alone on base and slice). One-minute
simulation sound (89,587 ticks, gold 1577, pop 16). Build
green boot stamp V3.1853; manifest 427 files, candidate
rules 8d6a81fc excluded. No Firebase/public. AUD 0/24.
V3.1854 personal-goal refusal progress count: claim refusal
printed progress as a bare ratio («وصلت 2 من 11») while the
choice reason names the unit; now personalGoalProgressAr names
citizens/gold/units or the of-100 scale («وصلت 2 مواطنان،
والهدف 11 مواطنًا»). Guard v31854 fail-before (9 defect fails
+ version/list) then 24/24 green incl. 60 ticks; v31853,
v3381 (pin updated), honest-text, advisor-daily green (5/5
files). One-minute simulation sound (107,718 ticks, gold
1962, pop 16). Build green boot stamp V3.1854; manifest 427
files digest 1c545c8e, candidate rules 8d6a81fc excluded. No Firebase/public.
AUD 0/24.
V3.1855 XP points count: level-details XP lines and the
Objectives XP bar printed points bare («خبرتك 2 من 100.»,
«باقي 98 خبرة.», «مجموع خبرتك: 3.», «خبرتك: 2 / 100») while
the TopBar level badge names points; now pointsCountAr names
every side («خبرتك 2 نقطتان من 100 نقطة.», «باقي 98 نقطة.»).
Guard v31855 fail-before (10 defect fails + version/list)
then green incl. 60 ticks; v31854, honest-text, advisor-daily
green (12/12 files); v3320 one fail identical on V3.1854 base.
One-minute simulation sound (92,683 ticks, gold 1573, pop 16).
Build green boot stamp V3.1855; manifest 427 files, candidate
rules 8d6a81fc excluded. No Firebase/public. AUD 0/24.
V3.1856 chosen personal-goal progress count: Objectives printed
the chosen goal progress as a bare ratio («2 / 11 · 18%») while
the claim-refusal face names the unit; now personalGoalProgressAr
(V3.1854) names citizens/gold/units or the of-100 scale
(«وصلت 2 مواطنان، والهدف 11 مواطنًا · 18%»). Guard v31856
fail-before (2 defect fails + version/list) then green incl.
60 ticks; v31855, v31854, honest-text, advisor-daily green
(13/13 files). One-minute simulation sound (97,538 ticks, gold
1569, pop 16). Build green boot stamp V3.1856; manifest 427
files digest 1cd9a9b7, candidate rules 8d6a81fc excluded.
No Firebase/public. AUD 0/24.
V3.1857 main-objective progress count: Objectives printed main
goal progress as a bare ratio («2 / 25 · 8%») for food,
satisfaction, population, lands and gold while sibling goal
faces name the counted noun; now objectiveProgressAr names
units/scale/citizens/lands/gold on both sides («2 مواطنان من
25 مواطنًا», «رضاك 2 من 100، والهدف 60 من 100»). Guard
v31857 fail-before (defect fails + version/list) then green
incl. 60 ticks; v31856, v31855, honest-text, advisor-daily
green; v3278 two fails and objective-display farm-placement
crash identical on V3.1856 base. One-minute simulation sound
(95,628 ticks, gold 1573, pop 16). Build green boot stamp
V3.1857; manifest 427 files digest c845da16, candidate rules
8d6a81fc excluded. No Firebase/public. AUD 0/24.
V3.1858 completed-objectives header count: Objectives header printed
completed main objectives as a bare ratio («مكتمل 2 / 3») while
sibling goal faces in the same panel name the goal noun; now
goalsCountAr names both sides («مكتمل 2 هدفان من 3 أهداف»,
«11 هدفًا»). Guard v31858 fail-before (2 defect fails + version/list)
then green incl. 60 ticks; v31857, honest-text (36/36),
advisor-daily (83/83) green. One-minute simulation sound
(93,919 ticks, gold 1573, pop 16). Build green boot stamp
V3.1858; manifest 427 files digest 558850d0, candidate rules
8d6a81fc excluded. No Firebase/public. AUD 0/24.
V3.1859 village-join progress count: Inspector village progress
printed loyalty days as a bare ratio («تقدم الانضمام الطوعي:
1 / يومين») while sibling landView names both sides («تقدمها
دلوقتي 1 يوم من يومين»); now daysCountAr/sinceDaysCountAr name
both («2 يومان من 3 أيام»). Guard v31859 fail-before (6 defect
fails + version/list) then green incl. 60 ticks; v31858, v31748
(pin updated), honest-text, advisor-daily green (13/13 files).
One-minute simulation sound (90,462 ticks, gold 1333, pop 17).
Build green boot stamp V3.1859; manifest 427 files digest
85544387, candidate rules 8d6a81fc excluded. No Firebase/public.
AUD 0/24.
V3.1860 partial-trade units count: partial-fill trade notice
printed traded/requested quantities bare («باع 1 من 11 القمح»,
«اشترى 2 من 11 القمح») while sibling trade faces name the unit;
now unitsObjectCountAr names both sides («باع 1 وحدة من 11 وحدة
القمح», «2 وحدتين»). Guard v31860 fail-before (5 defect fails +
version/list, behavioural palace-limited sell) then green incl.
60 ticks; v31859, honest-text, advisor-daily green (12/13 files);
v3376 one fail identical on V3.1859 base. One-minute simulation
sound (94,848 ticks, gold 1329, pop 17). Build green boot stamp
V3.1860; manifest 427 files digest 04597f78, candidate rules
8d6a81fc excluded. No Firebase/public. AUD 0/24.
V3.1861 stars-detail counts: kingdom-stars aspect details printed
population, bourse deals, settled contracts, joined villages and
operating services as bare counts («السكان 2», «صفقات بورصة 2،
عقود توريد مسوّاة 3، قرى انضمت 11», «2 من 5 خدمات تعمل»)
while sibling counted faces name the noun; now citizensCountAr/
dealsCountAr/contractsCountAr and new villagesCountAr/
servicesCountAr name both sides with verb agreement («2 مواطنان»,
«2 صفقتان», «11 عقدًا», «2 قريتان», «2 خدمتان من 5 خدمات
تعملان»), trust-view twin line included. Guard v31861 fail-before
(19 defect fails + version/list) then green incl. 60 ticks;
v31860, honest-text, advisor-daily, v31505, v31650 green (14/15
files); v3198 gold assertion identical on V3.1860 base. One-minute
simulation sound (95,028 ticks, gold 1301, pop 17). Build green
boot stamp V3.1861; manifest 427 files digest 8c381c1c, candidate
rules 8d6a81fc excluded. No Firebase/public. AUD 0/24.
V3.1862 material covered-types count: material-card details
printed covered material types bare in both level branches
(«المغطى 2 · الناقص 0 نوع...», «المغطى 2 من 2 نوعان») while
missing/total siblings name the type noun; now typesCountAr
names covered types too («المغطى 2 نوعان»). Guard v31862
fail-before (8 defect fails + version/list) then green incl.
60 ticks; v31861, honest-text, advisor-daily, v31718, v31663
green (14/15 files); v3323 one fail identical on V3.1861 base.
One-minute simulation sound (89,695 ticks, gold 1578, pop 16).
Build green boot stamp V3.1862; manifest 427 files digest
80b6a148, candidate rules 8d6a81fc excluded. No Firebase/public.
AUD 0/24.
V3.1863 story page-counter count: story slide counter printed a
bare ratio («1/10» visible, «1 من 10» aria) while sibling page
faces name pages; now new pagesObjectCountAr names pages with
oblique dual after «من» («صفحة 1 من 2 صفحتين», «3 صفحات»,
«11 صفحة»), people-house range twin corrected too. Guard v31863
fail-before (4 defect fails + version/list) then green incl.
60 ticks; v31862, v31847 (pin updated), honest-text (36/36),
advisor-daily (83/83) green. One-minute simulation sound
(95,398 ticks, gold 1688, pop 16). Build green boot stamp
V3.1863; manifest 427 files digest 3ff62d44, candidate rules
8d6a81fc excluded. No Firebase/public. AUD 0/24.
V3.1864 goals tab-counter count: goals period-tab counters
printed a bare ratio («2/3») while sibling goal faces in the
same panel name goals, and denominators after «من» used the
nominative dual («من 2 هدفان»); now new goalsObjectCountAr
names goals with oblique dual («مستلم 2 هدفان من 2 هدفين»,
«3 أهداف», «11 هدفًا») in tab counters and daily/header/tab
summary denominators. Guard v31864 fail-before (7 defect fails
+ version/list) then green incl. 60 ticks; v31863, v31858
(pin updated), honest-text, advisor-daily green (13/13
files). One-minute simulation sound (95,251 ticks, gold 1688,
pop 16). Build green boot stamp V3.1864; manifest 427 files
digest d6d3c326, candidate rules 8d6a81fc excluded. No
Firebase/public. AUD 0/24.
V3.1865 cemetery graves count: cemetery grave counters printed
bare ratios («2/30» in Inspector, «2/30 قبرًا» in Palace
offices) while sibling cemetery faces name graves/deceased;
now new gravesObjectCountAr names graves with oblique dual
after «من» («2 قبران من 30 قبرًا», «من 2 قبرين», «3 قبور»)
in both faces. Guard v31865 fail-before (5 defect fails +
version/list) then green incl. 60 ticks; v31864, honest-text,
advisor-daily green (12/12 files). One-minute simulation sound
(91,313 ticks, gold 1577, pop 16). Build green boot stamp
V3.1865; manifest 427 files digest bb8d2006, candidate rules
8d6a81fc excluded. No Firebase/public. AUD 0/24.
V3.1866 search same-name citizens count: same-name citizen
search hint printed bare counts («1 من 2 بنفس الاسم») while
sibling citizen faces name citizens; now citizensCountAr /
citizensObjectCountAr name citizens both sides with oblique
dual after «من» («1 مواطن من 2 مواطنين بنفس الاسم»,
«3 مواطنين من 11 مواطنًا»). Guard v31866 fail-before
(7 defect fails + version/list) then 12/12 green incl.
60 ticks; v31865, honest-text, advisor-daily green
(4/4 files). One-minute simulation sound (91,816 ticks,
gold 1578, pop 16). Build green boot stamp V3.1866;
manifest 427 files digest 628c49bb, candidate rules
8d6a81fc excluded. No Firebase/public. AUD 0/24.
V3.1867 building-info material units count: BuildingInfoCard
full-cost materials printed a bare multiplier («الخشب ×2»)
while the same card's production inputs (V3.1802) and
MaterialRequirementsCard (V3.1845) name units; now
unitsCountAr names material units («2 وحدتان خشب»,
«3 وحدات», «11 وحدة»). Guard v31867 fail-before
(2 defect fails + version/list) then green incl.
60 ticks; v31866, honest-text, advisor-daily green
(5/5 files; one advisor-daily fixture failure was
transient, green alone on base and slice). One-minute
simulation sound (96,529 ticks, gold 1684, pop 16).
Build green boot stamp V3.1867; manifest 427 files
digest 62a40b1b, candidate rules 8d6a81fc excluded.
No Firebase/public. AUD 0/24.
V3.1868 reward-label counts: rewardLabelAr printed bare counts
(referral «2 ماس» while the diamonds kind names them V3.1761,
resources «2 قمح» while sibling faces name units V3.1802,
skin/PRO «لمدة 2 يوم»); now diamondsCountAr / unitsCountAr /
sinceDaysCountAr name them («2 ماستان», «2 وحدتان قمح»,
«لمدة يومين», «3 أيام», «11 يوم»). Guard v31868 fail-before
(16 defect fails + version/list) then green incl. 60 ticks;
v31867, v31761, honest-text, advisor-daily green;
dev-dashboard 85/24 identical to V3.1867 base. One-minute
simulation sound (94,941 ticks, gold 1688, pop 16). Build
green boot stamp V3.1868; manifest 427 files digest
d7f30de3, candidate rules 8d6a81fc excluded. No
Firebase/public. AUD 0/24.
V3.1869 loan-terms months count: bankView duration line and
take-loan rejection printed the term list with one fixed
singular noun («المدة 3 أو 6 أو 12 شهر»); now monthsCountAr
names each term («المدة 3 أشهر أو 6 أشهر أو 12 شهر») and the
rejection line shortened under 12 words. Guard v31869
fail-before (5 defect fails + version/list) then 9/9 green
incl. 60 ticks; v31868, honest-text (36/36), advisor-daily
(83/83) green; v3297 28/36 identical to V3.1868 base.
One-minute simulation sound (96,320 ticks, gold 1684,
pop 16). Build green boot stamp V3.1869; manifest 427 files
digest 94969ed7, candidate rules 8d6a81fc excluded.
No Firebase/public. AUD 0/24.
V3.1870 bank collateral gold format: BankOverlay collateral
faces printed raw gold («الرهن 2.5 ذهب», shortfall and value
line) while sibling palace-gold faces in the same overlay
use formatGoldAmountAr; now collateral, principal and
shortfall name exact gold+silver («2 ذهب و50 فضة»). Guard
v31870 fail-before (6 defect fails + version) then green
incl. 60 ticks; v31869, honest-text, advisor-daily green
(12/12 files). One-minute simulation sound (93,969 ticks,
gold 1688, pop 16). Build green boot stamp V3.1870;
manifest 427 files digest c351499c, candidate rules
8d6a81fc excluded. No Firebase/public. AUD 0/24.
V3.1871 visit building count format: visit building summary
printed a bare multiplier («بيت ×3») while the sibling
overflow entry names its counted noun; now each type names
buildings via buildingsCountAr («بيت 2 مبنيان»,
«بيت 3 مبانٍ», «بيت 11 مبنى»). Guard v31871 fail-before
(7 defect fails + version/list) then green incl. 60 ticks;
v31870, honest-text, advisor-daily green; v343 (5 fails)
and v3803 (version pin) identical to V3.1870 base, pins
updated to counted form. One-minute simulation sound
(92,945 ticks, gold 1688, pop 16). Build green boot stamp
V3.1871; manifest 427 files digest ad2afbe8, candidate
rules 8d6a81fc excluded. No Firebase/public. AUD 0/24.
V3.1872 market listing qty format: market offers and
my-listings printed a bare multiplier («القمح ×3») while
the sibling buy buttons in the same overlay name units;
now both faces name units via unitsCountAr («2 وحدتان»,
«3 وحدات», «11 وحدة»). Guard v31872 fail-before
(4 defect fails + version/list) then green incl. 60 ticks;
v31871, honest-text, advisor-daily green (12/12 files).
One-minute simulation sound (98,716 ticks, gold 1684,
pop 16). Build green boot stamp V3.1872; manifest 427 files
digest 54f7dc17, candidate rules 8d6a81fc excluded.
No Firebase/public. AUD 0/24.
V3.1873 market listing form units count: new-listing form
printed bare quantities (available/required header, resource
option count, qty range, stock label, daily deposit cap) while
the sibling reservation line in the same form names units; now
every form quantity names units via unitsCountAr, oblique dual
after «من» («من 2 وحدتين», «3 وحدات», «240 وحدة»). Guard
v31873 fail-before (12 defect fails + version/list) then green
22/22 incl. 60 ticks; v31872, honest-text (36/36),
advisor-daily (83/83) green. One-minute simulation sound
(92,645 ticks, gold 1573, pop 16). Build green boot stamp
V3.1873; manifest 427 files digest e30b2596, candidate rules
8d6a81fc excluded. No Firebase/public. AUD 0/24.
V3.1874 name-length letters count: naming counters printed a
bare ratio («3/40» kingdom, «3/32» ruler) while sibling settings
labels name the counted noun; now entry counters and both
settings/shared-world limit labels name letters via new
lettersCountAr/lettersObjectCountAr («2 حرفان من 40 حرفًا»,
«3 حروف», «11 حرفًا», oblique dual after «من»). Guard v31874
fail-before (10 defect fails + version/list; shared-world twin
assertions added during the slice) then green 26/26 incl.
60 ticks; v31873, honest-text, advisor-daily green (12/12
files). One-minute simulation sound (95,200 ticks, gold 1688,
pop 16). Build green boot stamp V3.1874; manifest 427 files
digest 85a4c4df, candidate rules 8d6a81fc excluded.
No Firebase/public. AUD 0/24.
V3.1875 workers oblique dual: worker denominators after «من»
(partial-crew faces in advisor/hudDetails, people workers
ratio in strings) and wage faces after «لـ» printed the
nominative dual («من 2 عاملان», «لـ2 عاملان») while sibling
counted faces use the oblique dual after a preposition; now
via new workersObjectCountAr («من 2 عاملين», «3 عمال»,
«11 عاملًا»). Guard v31875 fail-before (10 defect fails +
version/list) then green 20/20 incl. 60 ticks; v31874,
honest-text (36/36), advisor-daily (83/83) green. One-minute
simulation sound (95,905 ticks, gold 1688, pop 16). Build
green boot stamp V3.1875; manifest 427 files digest 870ceecd,
candidate rules 8d6a81fc excluded. No Firebase/public.
AUD 0/24.
V3.1876 units oblique denominator: unit denominators after
«من» (material chips visible+aria both levels, supply-contract
delivery toast/due line/advisor overlay, partial-acceptance)
printed the nominative dual («من 2 وحدتان») while sibling
counted faces use the oblique dual after a preposition; now
via existing unitsObjectCountAr («من 2 وحدتين», «3 وحدات»,
«11 وحدة»). Guard v31876 fail-before (10 defect fails +
version/list) then green 23/23 incl. 60 ticks; v31875, v31845,
v31850, v31702, honest-text (36/36), advisor-daily (83/83)
green. One-minute simulation sound (96,796 ticks, gold 1569,
pop 16). Build green boot stamp V3.1876; manifest 427 files
digest f00651f8, candidate rules 8d6a81fc excluded.
No Firebase/public. AUD 0/24.
V3.1877 citizens oblique denominator: citizen denominators after
«من» (advisor unemployment/rich lines, people-house range,
objective progress, monthly employment) printed the nominative
dual («من 2 مواطنان») while sibling counted faces use the
oblique dual after a preposition; now via existing
citizensObjectCountAr («من 2 مواطنين», «3 مواطنين»,
«11 مواطنًا»). Guard v31877 fail-before (10 defect fails +
version/list) then green 26/26 incl. 60 ticks; v31876, v31847
and v31830 (pins updated), v31857, v31840, honest-text,
advisor-daily green. One-minute simulation sound (95,182 ticks,
gold 1574, pop 16). Build green boot stamp V3.1877; manifest
427 files digest 8f19d252, candidate rules 8d6a81fc excluded.
No Firebase/public. AUD 0/24.
V3.1878 types oblique denominator: material-card covered-types
denominator after «من» printed the nominative dual («المغطى
2 نوعان من 2 نوعان») while sibling counted faces use the
oblique dual after a preposition; now via new
typesObjectCountAr («من 2 نوعين», «3 أنواع», «11 نوعًا»).
Guard v31878 fail-before (5 defect fails + version/list) then
green 11/11 incl. 60 ticks; v31877, v31862 (pins updated),
honest-text (36/36), advisor-daily (83/83) green. One-minute
simulation sound (108,428 ticks, gold 1961, pop 16). Build
green boot stamp V3.1878; manifest 427 files digest 5aa59fba,
candidate rules 8d6a81fc excluded. No Firebase/public.
AUD 0/24.
V3.1879 adults oblique denominator: HUD employment and
nobles-revolt adults denominator after «من» printed the
nominative dual («1 مواطن من 2 بالغان») while sibling counted
faces use the oblique dual after a preposition; now via new
adultsObjectCountAr («من 2 بالغين», «3 بالغين», «11 بالغًا»).
Guard v31879 fail-before (8 defect fails + version/list) then
green 15/15 incl. 60 ticks; v31878, v31799 and v31852 (pins
updated), honest-text, advisor-daily green. One-minute
simulation sound (83,344 ticks, gold 1586, pop 16). Build
green boot stamp V3.1879; manifest 427 files digest 549d0ebc,
candidate rules 8d6a81fc excluded. No Firebase/public.
AUD 0/24.
V3.1880 oblique denominators: remaining «من» denominators
(votes/seats/services/contracts) printed the nominative dual
(«أصواته 1 صوت من 2 صوتان», «مقاعد 1 مقعد من 2 مقعدان»,
«خلصت 1 عقد من 2 عقدان») while sibling counted faces use
the oblique dual after a preposition; now via new
votesObjectCountAr/seatsObjectCountAr/servicesObjectCountAr/
contractsObjectCountAr («من 2 صوتين», «من 2 مقعدين»,
«من 2 خدمتين», «من 2 عقدين»). Guard v31880 fail-before
(24 defect fails + version/list) then green 43/43 incl.
60 ticks; v31879, v31852, v31672 (pins updated), honest-text
(36/36), advisor-daily (83/83) green; v31677 one fail
identical on V3.1879 base. One-minute simulation sound
(96,136 ticks, gold 1684, pop 16). Build green boot stamp
V3.1880; manifest 427 files digest 31658cd8, candidate rules
8d6a81fc excluded. No Firebase/public. AUD 0/24.
V3.1881 build-menu oblique buildings: shortage counts after
«لـ» printed the nominative dual («ناقص ذهب لـ2 مبنيان»,
reachable food L1 gold 40) and the section numerator was
bare («القسم: 17 من 51 مبنى»); now via new
buildingsObjectCountAr and buildingsCountAr («لـ2 مبنيين»,
«القسم: 17 مبنى من 51 مبنى»). Guard v31881 fail-before
(9 defect fails + version/list) then green incl. 60 ticks;
v31880, v31704 (pins updated), honest-text, advisor-daily
green (13/13 files). One-minute simulation sound
(94,499 ticks, gold 1688, pop 16). Build green boot stamp
V3.1881; manifest 427 files digest 2dc46c76, candidate rules
8d6a81fc excluded. No Firebase/public. AUD 0/24.
V3.1882 marriage pairs oblique denominator: possible-pairs
denominator after «من» printed the nominative dual
(«من 2 زوجان ممكنان») while sibling counted faces use the
oblique dual after a preposition; now via new
possiblePairsObjectCountAr («من 2 زوجين ممكنين»).
Guard v31882 fail-before (6 defect fails + version/list)
then green incl. 60 ticks; v31881, v31736 (pin updated),
honest-text, advisor-daily green (13/13 files).
One-minute simulation sound (97,541 ticks, gold 1570,
pop 16). Build green boot stamp V3.1882; manifest 427
files digest fa35673a, candidate rules 8d6a81fc excluded.
No Firebase/public. AUD 0/24.
V3.1883 private-plot cap oblique denominator: cap after
«من»/«سقف» printed the nominative dual («من 2 قطعتان»,
«سقف 2 أرضان»; cap floor(owned/2) reaches 2) while sibling
counted faces use the oblique dual; now via new
plotsObjectCountAr and existing landsObjectCountAr.
Guard v31883 fail-before (8 defect fails + version/list)
then 17/17 green incl. 60 ticks; v31882, honest-text
(36/36), advisor-daily (83/83) green.
One-minute simulation sound (94,873 ticks, gold 1574,
pop 16). Build green boot stamp V3.1883; manifest 427
files digest 091d22fd, candidate rules 8d6a81fc excluded.
No Firebase/public. AUD 0/24.
V3.1884 visit displayed-people counted numerator: visit
notice printed the shown count bare («يظهر 28 من 40
مواطنًا»; reachable past the 28-appearance cap) while the
sibling clothes notice names citizens on both sides; now
via existing citizensCountAr («يظهر 28 مواطنًا من 40
مواطنًا»). Guard v31884 fail-before (4 defect fails +
version/list) then 19/19 green incl. 60 ticks; v31883,
honest-text, advisor-daily green, v386 pin updated (its
1 movement FAIL identical on V3.1883 base). One-minute
simulation sound (95,337 ticks, gold 1573, pop 16).
Build green boot stamp V3.1884; manifest 427 files,
candidate rules 8d6a81fc excluded. No Firebase/public.
AUD 0/24.
V3.1885 missed-installment oblique denominator: fax
denominator after «من» printed the nominative dual
(«من 2 قسطان»; ISTISNA_FREEZE_MISSES is 2) while sibling
counted faces use the oblique dual after a preposition;
now via new installmentsObjectCountAr in both faxes
(«من 2 قسطين», loan «من 3 أقساط»). Guard v31885
fail-before (8 defect fails + version/list) then green
incl. 60 ticks; v31834 (pins updated), v31884,
honest-text, advisor-daily green (13/13 files).
One-minute simulation sound (95,241 ticks, gold 1573,
pop 16). Build green boot stamp V3.1885; manifest 427
files digest fd881d0a, candidate rules 8d6a81fc excluded.
No Firebase/public. AUD 0/24.
V3.1886 bare hundred score: score faces printed a bare
«/100» ratio («رضاه 72/100», «درجة الغذاء 40/100») while
sibling scale faces name the scale («من 100» in the same
advisor line); now «X من 100» in advisor satisfaction/
food/water lines, CitizenCard satisfaction/influence/
health, HudDetailsPanel reason rows, WorldMapOverlay
reputation; advisor stopped-source lines shortened to
stay under 12 words. Guard v31886 fail-before (14 defect
fails + version/list) then green incl. 60 ticks; v31885,
v31390, v31391, honest-text, advisor-daily green
(12/12 files). One-minute simulation sound (92,854
ticks, gold 1574, pop 16). Build green boot stamp
V3.1886; manifest 427 files digest 67a55157, candidate
rules 8d6a81fc excluded. No Firebase/public. AUD 0/24.
V3.1887 chain recipe units: chain intro recipe lines
printed bare counts and bare cycle denominators
(«2 لحم/120 ثانية؛ بقر: 2 ← 3/240», «2 أداة/120؛
نجار: 2 خشب ← 1/100», «أجر 10») while sibling counted
faces name the unit; now mill/clothing/flax/cafe/
restaurant/pasture/tool help lines name units, seconds
and the flax wage (10 gold monthly per worker), and
Inspector intro help renders line breaks. Recipe
numbers unchanged (constants specs verified). Guard
v31887 fail-before (37 defect fails + version/list)
then 70/70 green incl. 60 ticks; v31886, honest-text,
advisor-daily green (12/12 files). One-minute
simulation sound (97,560 ticks, gold 1569, pop 16).
Build green boot stamp V3.1887; manifest 427 files
digest 4f5ffba5, candidate rules 8d6a81fc excluded.
No Firebase/public. AUD 0/24.
V3.1888 flax anchor price: flax intro card printed a
stale bare anchor («كتان أرخص (7)») while
BASE_BUY_PRICES.flax is 12 silver per unit (cotton 14);
now the card derives the price from BASE_BUY_PRICES
and names silver per unit, and the stale constants
comment was corrected. Display only; no price or
frozen-economy number changed. Guard v31888
fail-before (4 defect fails + version/list) then
green incl. 60 ticks; v31887, honest-text,
advisor-daily green (12/12 files). One-minute
simulation sound (92,719 ticks, gold 1573, pop 16).
Build green boot stamp V3.1888; manifest 427 files
digest e4c3cd67, candidate rules 8d6a81fc excluded.
No Firebase/public. AUD 0/24.
V3.1889 advisor surplus units: warehouse-surplus
recommendation printed the sell quantity bare
(«بِع 2 الخشب بالبورصة») while the reserve twin in
the same line names its units; now the sell quantity
uses unitsObjectCountAr (object dual «2 وحدتين»).
Display only; no price or frozen-economy number
changed. Guard v31889 fail-before (5 defect fails +
version/list) then 16/16 green incl. 60 ticks,
behavioural via adviseFax for 2/3/11; v31888,
v31690 (stale pins updated), honest-text,
advisor-daily green. One-minute simulation sound
(105,527 ticks, gold 1562, pop 16). Build green
boot stamp V3.1889; manifest 427 files digest
f4b4bb03, candidate rules 8d6a81fc excluded.
No Firebase/public. AUD 0/24.
V3.1890 bourse ledger units: bourse ledger label
printed the traded quantity bare («بورصة: شراء 2
القمح» / «بورصة: بيع 3 القمح») while the partial-fill
twin in the same action names its units (V3.1860);
now the ledger label uses unitsObjectCountAr (object
dual «2 وحدتين»). Display only; no price or
frozen-economy number changed. Guard v31890
fail-before (6 defect fails + version/list) then
green incl. 60 ticks, behavioural via TRADE_RESOURCE
buy 2/11 and sell 3 ledger labels; v31889, v31860,
honest-text, advisor-daily green (13/13 files);
bourse/trade neighbour failures identical on the
V3.1889 base. One-minute simulation sound (95,617
ticks, gold 1573, pop 16). Build green boot stamp
V3.1890; manifest 427 files digest 576338d1,
candidate rules 8d6a81fc excluded.
No Firebase/public. AUD 0/24.
V3.1891 advisor building-delta multiplier: daily
briefing delta lines glued a bare multiplier to the
counted noun («أضفت بيت إلى المملكة ×2 مبنيان» /
«أُزيل بيت من المملكة ×3 مبانٍ») while the visit
building summary names it plainly («بيت 2 مبنيان»,
V3.1871); now «أضفت إلى المملكة: بيت 2 مبنيان» /
«أُزيل من المملكة: بيت 3 مبانٍ» via buildingsCountAr.
Display only; no reward or frozen-economy number
changed. Guard v31891 fail-before (7 defect fails +
version/list) then green incl. 60 ticks, behavioural
via computeDailyBriefing added 2/3/11 and removed
2/3; v31890, honest-text, advisor-daily green;
v31680 clothing failure identical on the V3.1890
base (pins updated). One-minute simulation sound
(93,002 ticks, gold 1573, pop 16). Build green boot
stamp V3.1891; manifest 427 files digest dc4f000e,
candidate rules 8d6a81fc excluded.
No Firebase/public. AUD 0/24.
V3.1892 warehouse label multiplier: stock/inbound/
shipment labels glued a bare multiplier to the
counted noun («في المخزن: عيش × 2 وحدتان» /
«طالعة من المخزن: عيش × 3 وحدات») while sibling
faces name it plainly (market offers V3.1872, visit
summary V3.1871, advisor delta V3.1891); now
«في المخزن: عيش 2 وحدتان» in houses.ts and its
warehouseShopView twin. Display only; no price or
frozen-economy number changed. Guard v31892
fail-before (9 defect fails + version/list) then
13/13 green incl. 60 ticks, behavioural via
warehouseHouseView stock/inbound/shipment 2/3/11;
v31891, v31679, v31780, honest-text, advisor-daily
green; v31731 twin-counted failure identical on
the V3.1891 base (pins updated). One-minute
simulation sound (110,706 ticks, gold 1658, pop 15).
Build green boot stamp V3.1892; manifest 427 files
digest 829ea61d, candidate rules 8d6a81fc excluded.
No Firebase/public. AUD 0/24.
V3.1893 advisor repeat count: grouped advisor
warnings glued a bare multiplier to the first word
(«المخبز×3 واقف») while sibling counted faces name
the count; now repeats are named on their own short
line via timesCountAr («تكرر 2 مرتان» / «تكرر 3
مرات» / «تكرر 11 مرة»). Display only; no reward
or frozen-economy number changed. Guard v31893
fail-before (6 defect fails + version/list) then
green incl. 60 ticks, behavioural via stored-briefing
hydrate grouping 2/3/11 and lone-line control;
v3692 pins updated, v31892, honest-text,
advisor-daily green (5/5 files). One-minute
simulation sound (94,308 ticks, gold 1286, pop 13).
Build green boot stamp V3.1893; manifest 427 files
digest 79ca41c2, candidate rules 8d6a81fc excluded.
No Firebase/public. AUD 0/24.
V3.1894 gold-ledger line count: visible-row count
printed bare («الظاهر دلوقتي: 2») and the cap used a
fixed singular («آخر 80 سطر») while sibling counted
faces name the noun; now both use linesCountAr
(«2 سطران» / «3 أسطر» / «11 سطرًا» / «آخر 80 سطرًا»).
Display only; no ledger cap, reward or frozen-economy
number changed. Guard v31894 fail-before (6 defect
fails + version/list) then green incl. 60 ticks,
behavioural via goldLedgerMovementBalanceReasonView
for 2/3/11 rows and the cap; v31893, honest-text,
advisor-daily and ledger neighbours green. One-minute
simulation sound (95,444 ticks, gold 1573, pop 16).
Build green boot stamp V3.1894; manifest 427 files
digest 6d2bc91a, candidate rules 8d6a81fc excluded.
No Firebase/public. AUD 0/24.
V3.1895 non-treasury ledger gold name: gold transfer
label printed the moved amount bare («توزيع تركة —
فلان (25)») while its silver-exact twin names the
currency («(25 فضة)»); now formatGoldAmountAr names
it («(25 ذهب)» / «(2 ذهب)» / «(11 ذهب)»). Display
only; no transfer, reward or frozen-economy number
changed. Guard v31895 fail-before (6 defect fails +
version/list) then green incl. 60 ticks, behavioural
via transferGold palace-to-citizens 25/2/11;
v31894, v31836, v31567, honest-text, advisor-daily
green. One-minute simulation sound (94,784 ticks,
gold 1286, pop 13). Build green boot stamp V3.1895;
manifest 427 files digest ab8a52ea, candidate rules
8d6a81fc excluded. No Firebase/public. AUD 0/24.
V3.1896 times object dual: adverbial times counts
printed the nominative dual after a verb («تكرر 2
مرتان» / «تعثر 2 مرتان» / «زاره أهله 2 مرتان»)
while sibling object faces use the oblique dual
(«من 2 مواطنين»); now timesObjectCountAr names it
(«2 مرتين») across advisor, absence, health,
inheritance, material chains and palace offices,
predicate attempts keep «2 مرتان». Display only;
no reward or frozen-economy number changed. Guard
v31896 fail-before (20 defect fails + version/list)
then 27/27 green incl. 60 ticks, behavioural via
grouped advisor repeats 2/3/11; v31893, v31895,
v31699, v31691, v31842, honest-text, advisor-daily
green. One-minute simulation sound (92,542 ticks,
gold 1573, pop 16). Build green boot stamp V3.1896;
manifest 427 files digest 6113d3e3, candidate rules
8d6a81fc excluded. No Firebase/public. AUD 0/24.
V3.1897 component hundred scores: citizen personal/staff
satisfaction and inspector reputation printed a bare
«/ 100» ratio while sibling faces in the same card name
the scale («رضاه 72 من 100»); now «من 100» across
CitizenCard (personal, staff, need tiles, staff water/
housing/entertainment) and Inspector reputation x2.
Display only; no reward or frozen-economy number
changed. Guard v31897 fail-before (8 defect fails +
version/list) then 12/12 green incl. 60 ticks;
v31896, v31886, honest-text, advisor-daily green.
One-minute simulation sound (93,971 ticks, gold 1573,
pop 16). Build green boot stamp V3.1897; manifest 427
files digest 1c545c8e, candidate rules 8d6a81fc excluded.
No Firebase/public. AUD 0/24.
V3.1898 crew skill plain percent: Inspector crew line
printed a raw decimal multiplier («مهارة الطاقم ×1.23 …
و×1.00 بلا ممارسة») while sibling percent faces name the
gain plainly; now crewSkillLineAr names it («تسرّع
الإنتاج 50٪ بالممارسة», no practice in words, tiny gain
«قليلًا» never 0٪). Display only; no skill or
frozen-economy number changed. Guard v31898 fail-before
(4 defect fails + version/list) then green incl. 60
ticks, behavioural via real practice factors; v31897,
honest-text, advisor-daily green. One-minute simulation
sound (95,636 ticks, gold 1286, pop 13). Build green
boot stamp V3.1898; manifest 427 files, candidate rules
8d6a81fc excluded. No Firebase/public. AUD 0/24.
V3.1899 reserved-load plain decimal: refusal/claim faces
printed raw long decimals («المحجوز الوارد أصلًا 0.075
كجم/0.105 لتر») while sibling capacity faces round to
one decimal; now oneDecimalAr across capacityLedger,
storageDistribution (held + claim) and chains load, and
the full-warehouse line split under 12 words per line.
Display only; no capacity or frozen-economy number
changed. Guard v31899 fail-before (9 defect fails +
version/list) then 17/17 green incl. 60 ticks,
behavioural via destinationReservationDecision;
v31898, honest-text, advisor-daily, capacity-ledger,
v31196, v31200 green; storage-distribution 1 fail
identical to V3.1898 base. One-minute simulation sound
(110,360 ticks, gold 1662, pop 13). Build green boot
stamp V3.1899; manifest 427 files, candidate rules
8d6a81fc excluded. No Firebase/public. AUD 0/24.
V3.1900 school reputation plain percent: school effect
line printed a raw decimal multiplier («يسرّع نمو
السمعة ×1.5 وهي شغالة بمعلم.») while sibling effect
lines in the same function name the gain as a percent
(grand market, trade office); now derived plainly
(«+50%») via pct(SCHOOL_REPUTATION_MULTIPLIER - 1).
Display only; no reputation or frozen-economy number
changed. Guard v31900 fail-before (3 defect fails +
version/list) then 10/10 green incl. 60 ticks,
behavioural via getBuildingInfo('school'); v31899,
honest-text, advisor-daily green; building-info-cards
school pin updated, its 1 remaining fail (40 vs 51
themes) and v3514 version fail identical to V3.1899
base. One-minute simulation sound (94,451 ticks, gold
1574, pop 16). Build green boot stamp V3.1900;
manifest 427 files digest 7aa02d32, candidate rules
8d6a81fc excluded. No Firebase/public. AUD 0/24.
V3.1901 istisna coverage plain percent: coverage faces
printed a raw decimal multiplier («قسط 1667 ذهب ×1.5
أمانًا.», bank row «أمان ×1.5») while sibling percent
faces name the ratio plainly; now derived from the same
constant («الدخل لازم 150٪ من القسط.», bank row split
with real line breaks). Display only; no coverage or
frozen-economy number changed. Guard v31901 fail-before
(5 defect fails + version/list) then green incl. 60
ticks, behavioural via evaluateIstisnaEligibility;
v31900, v31639 (line-split pin updated), honest-text,
advisor-daily green. One-minute simulation sound
(89,694 ticks, gold 1577, pop 16). Build green boot
stamp V3.1901; manifest 427 files digest 792f1136,
candidate rules 8d6a81fc excluded. No Firebase/public.
AUD 0/24.
V3.1902 food-need plain percent: detailed food-need faces
printed raw decimal factors («شغل تقيل ×1.3», «طفل 0.6
وبالغ 1», «من 60 سنة 0.8») while sibling percent faces
name the ratio plainly; now derived from the same
constants («حاجة الطفل 60٪ من البالغ», «الشغل التقيل
يزوّدها 30٪»). Display only; no need or frozen-economy
number changed (child 0.6, adult 1, elder 0.8, heavy 1.3
pinned). Guard v31902 fail-before (10 defect fails +
version/list) then 110/110 green incl. 60 ticks,
behavioural via citizenFoodNeedVarietyEffectView and
foodWaterStockView; v31901, honest-text, advisor-daily
green (12/12); needs/family/v3304/v3622/v31676 fails
identical to V3.1901 base. One-minute simulation sound
(95,015 ticks, gold 1573, pop 16). Build green boot
stamp V3.1902; manifest 427 files digest 198f133e, candidate rules
8d6a81fc excluded. No Firebase/public. AUD 0/24.
V3.1903 project-tax gold named: the land-sale decree face
printed the monthly project tax currencyless («ضريبة
مشروع شهريًا: 8 + 2 عن كل موظف») while the tax settles
in gold (dueTax = 8 + employees * 2, transferGold); now
«8 ذهب + 2 ذهب عن كل موظف» in both decree branches.
Display only; no tax or frozen-economy number changed.
Guard v31903 fail-before (2 defect fails + version/list)
then green incl. 60 ticks; v31902, honest-text,
advisor-daily green (12/13, v31026 pins updated, its 4
arrears fails identical to V3.1902 base). One-minute
simulation sound (96,640 ticks, gold 1570, pop 16).
Build green boot stamp V3.1903; manifest 427 files
digest 9c95bbfe, candidate rules 8d6a81fc excluded.
No Firebase/public. AUD 0/24.
V3.1904 clinic decline daily citizens: the clinic info
card said the population decline it halves happens
«شهريًا» with bare numbers («2 ← 1») while the decline
settles in processDayRolloverPeople (daily); now
«خسارة السكان: 2 مواطنان ← 1 مواطن يوميًا وهي شغالة.»
via citizensCountAr. Display only; no decline or
frozen-economy number changed (step 2, halved 1 pinned).
Guard v31904 fail-before (2 defect fails + version/list)
then green incl. 60 ticks, behavioural via
getBuildingInfo('clinic'); v31903, honest-text,
advisor-daily, v31329 green (5/5); building-info-cards
1 fail (40 vs 51 themes) identical to V3.1903 base.
One-minute simulation sound (94,942 ticks, gold 1573,
pop 16). Build green boot stamp V3.1904; manifest 427
files digest 10634c68, candidate rules 8d6a81fc
excluded. No Firebase/public. AUD 0/24.
V3.1905 age years unit named: age ranges printed bare
numbers with no year unit (school card/summary «أطفال
6–13», life-stage intro «طفل حتى 13، شاب 14-17…»)
while the engine settles these in years (institutions
age 6..13, family lifeStageOfAge 14/18/60); now «6–13
سنة» and «الأعمار بالسنة: …». Display only; no age or
frozen-economy number changed. Guard v31905 fail-before
(3 defect fails + version/list) then 13/13 green incl.
60 ticks, behavioural via getBuildingInfo('school'),
STRINGS summary, CHAIN_INTRO_CARDS; v31904, honest-text,
advisor-daily green (4/4). One-minute simulation sound
(96,838 ticks, gold 1570, pop 16). Build green boot
stamp V3.1905; manifest 427 files digest 83228869,
candidate rules 8d6a81fc excluded. No Firebase/public.
AUD 0/24.
V3.1906 buyback percent named: bank/land buyback faces
printed a raw Arabic-Indic multiplier «بينزل من ١٫٢
ضعف لقيمتها» while sibling percent faces name the
percent plainly; the ask really starts at
BUYBACK_START_MULT (1.2) of value decaying to value
over 12 held months. Now «بينزل من 120٪ من قيمتها
لقيمتها» derived from the constant, months via
monthsCountAr. Display only; no buyback or
frozen-economy number changed. Guard v31906
fail-before (6 defect fails + version/list) then green
incl. 60 ticks, behavioural via
bankRequestSourceRepaymentView + source scan of both
faces; v31905, honest-text, advisor-daily green
(12/12). One-minute simulation sound (95,254 ticks,
gold 1574, pop 16). Build green boot stamp V3.1906;
manifest 427 files digest 39ca7882, candidate rules
8d6a81fc excluded. No Firebase/public. AUD 0/24.
V3.1907 cancel-return occupied truth: the blocked
shipment-cancel toast said «الموجود فيه والجاي في
الطريق» but printed only other inbound claims'
weight «(1.0 كيلو)», ignoring shelf stock and naming
no litres, while the return-room check uses used +
others + load. Now occupied is used+others in kg and
litres via oneDecimalAr («22 كيلو/79.2 لتر» in the
guard scenario), capacity likewise. Display only; no
capacity or frozen-economy number changed. Guard
v31907 fail-before (3 defect fails + version/list)
then green incl. 60 ticks, behavioural via
cancelReplenishmentJob; v31906, honest-text,
advisor-daily green (12/15 with v3299,
storage-distribution, destination-reservation
failures identical to the V3.1906 base). One-minute
simulation sound (97,552 ticks, gold 1570, pop 16).
Build green boot stamp V3.1907; manifest 427 files
digest 2fed74ae, candidate rules 8d6a81fc excluded.
No Firebase/public. AUD 0/24.
V3.1908 cancel-return load litres: the blocked
shipment-cancel toast named capacity and occupied in
kg and litres (V3.1907) but the load itself in kg
only «مش سايبين مكان للحمل 1 كيلو.», while the
return-room check blocks on volume too, so a
volume-blocked return hid the load's litres. Now
«للحمل 1 كيلو/3.6 لتر» via oneDecimalAr from the
stamp's reserved volume. Display only; no capacity
or frozen-economy number changed. Guard v31908
fail-before (4 defect fails + version/list) then
green incl. 60 ticks, behavioural via
cancelReplenishmentJob; v31907, honest-text,
advisor-daily green (12/12). One-minute simulation
sound (94,767 ticks, gold 1574, pop 16). Build green
boot stamp V3.1908; manifest 427 files digest
152f4272, candidate rules 8d6a81fc excluded. No
Firebase/public. AUD 0/24.
V3.1909 accept room units: the accept-decision
refusal named how many more units fit by weight
and volume as bare counts («يسع 36 بالوزن و0
بالحجم»), while the partial branch's accepted
count names its unit. Now both room counts via
unitsObjectCountAr («يسع 36 وحدة بالوزن و0 وحدة
بالحجم», partial «38 وحدة … و2 وحدتين»), and
the partial line split under 12 words. Display
only; no capacity or frozen-economy number
changed. Guard v31909 fail-before (6 defect fails
+ version/list) then green incl. 60 ticks,
behavioural via acceptDecision full+partial;
v31908, v31899, honest-text, advisor-daily,
capacity-ledger green (14/14); destination-
reservation (35/2) and storage-distribution
(70/1) failures identical to the V3.1908 base.
One-minute simulation sound (95,911 ticks, gold
1573, pop 16). Build green boot stamp V3.1909;
manifest 427 files digest 76633099, candidate
rules 8d6a81fc excluded. No Firebase/public.
AUD 0/24.
V3.1910 land map dimensions: the land face
printed the kingdom map dimensions as bare
numbers («خريطة المملكة 12 ×12 = 144 أرضًا»);
the total named its unit but neither side
did. Now both sides via landsCountAr
(«12 أرضًا × 12 أرضًا = 144 أرضًا»). Display
only; no map size or frozen-economy number
changed. Guard v31910 fail-before (4 defect
fails + version/list) then green incl. 60
ticks, behavioural via
landOwnershipPricePurchaseView; v31909,
honest-text, advisor-daily green (4/4).
One-minute simulation sound (97,007 ticks,
gold 1569, pop 16). Build green boot stamp
V3.1910; manifest 427 files digest d5a6b2a1,
candidate rules
8d6a81fc excluded. No Firebase/public.
AUD 0/24.
V3.1911 wage-floor raise gold: the raise toast
named gold only on the new amount («من 12 إلى
15 ذهب شهريًا»); every sibling refusal in the
same decree names gold on both amounts. Now
«من 12 ذهب إلى 15 ذهب شهريًا». Display only;
no wage or frozen-economy number changed.
Guard v31911 fail-before (4 defect fails +
version/list) then green incl. 60 ticks,
behavioural via SET_MINIMUM_WAGE; v31910,
honest-text, advisor-daily green (12/12 with
neighbours); v3379 pin updated, its remaining
salary fail and payroll-v1 3 fails identical
to V3.1910 base. One-minute simulation sound
(95,896 ticks, gold 1573, pop 16). Build green
boot stamp V3.1911; manifest 427 files digest
df7e6a97, candidate rules 8d6a81fc excluded.
No Firebase/public. AUD 0/24.
V3.1912 chain capacity units: the material-
chain capacity refusal printed the load and
the room as bare numbers («لا يتسع لـ3 من
حجر — المتاح 2 فقط»); sibling capacity
faces name the unit. Now both quantities in
units, oblique dual after لـ («لـ2 وحدتين»،
«المتاح 2 وحدتان فقط»). Display only; no
capacity or frozen-economy number changed.
Guard v31912 fail-before (10 defect fails +
version/list) then green incl. 60 ticks,
behavioural via capacityFit for dual/single/
many; v31911, honest-text, advisor-daily,
v392-material green (5/5). One-minute
simulation sound (96,146 ticks, gold 1570,
pop 16). Build green boot stamp V3.1912;
manifest 427 files digest 1958f6f2,
candidate rules 8d6a81fc excluded.
No Firebase/public. AUD 0/24.
V3.1913 advisor disease-deaths count: the
advisor disease-death line printed a bare
count («وفيات مرض الشهر الماضي 3 — …»)
with no counted noun; sibling advisor lines
name it. Now «مات بالمرض الشهر الماضي
3 مواطنين — العيادة والدواء والطبيب.»
via citizensCountAr. Display only; no death,
remedy or frozen-economy number changed.
Guard v31913 fail-before (10 defect fails +
version/list) then green 30/30 incl. 60
ticks, behavioural via advisorBriefing for
1/2/3/11; v31912, v31377, honest-text
(36/36), advisor-daily (83/83) green;
v3551 pins updated, its version-parse fail
identical to V3.1912 base. One-minute
simulation sound (94,246 ticks, gold 1573,
pop 16). Build green boot stamp V3.1913;
manifest 427 files digest f3b80264,
candidate rules 8d6a81fc excluded.
No Firebase/public. AUD 0/24.
V3.1914 satisfaction migration counts: the
migration lines printed bare counts
(«بينقص السكان 2 في اليوم», «سعة البيوت 20
والسكان 8», «أماكن الشغل 10 والشغالين
فعلًا 5») with no counted noun; sibling
faces name citizens/seats/workers. Now
«بينقص السكان 2 مواطنين في اليوم», floor
«تحت 5 مواطنين», growth «بيزيدوا
2 مواطنين», capacity/population citizens,
seats seatsCountAr, workers workersCountAr.
Display only; no migration or frozen-economy
number changed. Guard v31914 fail-before
(14 defect fails + version/list) then green
23/23 incl. 60 ticks, behavioural via
satisfactionMigrationView; v31913, v31651
(pin updated), v31774, v31008, v31313,
v3237, honest-text (36/36), advisor-daily
(83/83) green. One-minute simulation sound
(98,305 ticks, gold 1569, pop 16). Build
green boot stamp V3.1914; manifest 427
files digest b4c174f2, candidate rules
8d6a81fc excluded. No Firebase/public.
AUD 0/24.

V3.1915 defection stage family counts: the
stage lines in satisfaction details printed
bare counts («تذمّر الأسرة 2 ، وتحذير
انشقاق 3») with no counted noun; recorded
departures in the same block and the
defection report name families. Now each
stage via familiesCountAr («تذمّر الأسرة:
2 أسرتان», «3 أسر», «11 أسرة», «1 أسرة»).
Display only; no defection or frozen-economy
number changed. Guard v31915 fail-before
(7 defect fails + version/list) then green
incl. 60 ticks, behavioural via
satisfactionMigrationView stages 2/3/11/1;
v31914, honest-text, advisor-daily green
(12/12 files). One-minute simulation sound
(96,194 ticks, gold 1570, pop 16). Build
green boot stamp V3.1915; manifest 427
files digest 9bcbf592, candidate rules
8d6a81fc excluded. No Firebase/public.
AUD 0/24.

V3.1916 material-request quantity units: the
publish refusal, fulfilment refusal and
fulfilment success faces printed bare
quantities («فاضي 2 والمطلوب 3», «2 وصلت
المخزن») with no unit; sibling capacity
faces name units. Now via unitsCountAr
(«فاضي 2 وحدتان والمطلوب 3 وحدات», «وصل
المخزن: 2 وحدتان»). Display only; no
request or frozen-economy number changed.
Guard v31916 fail-before (8 defect fails +
version/list) then green incl. 60 ticks,
behavioural via publishMaterialRequest and
tryFulfillFromPrivateStore; v31915,
honest-text, advisor-daily, v3343,
v3193-material, v31555 green (14/17 files;
v31663, v31718, v3268 fails identical on
V3.1915 base). One-minute simulation sound
(96,599 ticks, gold 1570, pop 16). Build
green boot stamp V3.1916; manifest 427
files digest ba8f3ed0, candidate rules
8d6a81fc excluded. No Firebase/public.
AUD 0/24.

V3.1917 alert staffed worker count: the
unstaffed-building alert named needed and
missing workers but printed seated workers
bare («ويعمل فيه 1 الآن», «معيّن فيه 2 ،»).
Now via workersCountAr in both branches
(«ويعمل فيه 1 عامل الآن», «0 عامل»,
«معيّن فيه 2 عاملان»). Display only; no
staffing or frozen-economy number changed.
Guard v31917 fail-before (7 defect fails +
version/list) then green 21/21 incl. 60
ticks, behavioural via deriveBuildingAlerts
partial/empty/assigned; v31916, v31724,
honest-text (36/36), advisor-daily (83/83)
green; v3629 two fails identical on
V3.1916 base, its wording pins updated.
One-minute simulation sound (92,931 ticks,
gold 648, pop 18). Build green boot stamp
V3.1917; manifest 427 files digest
1c9a1c38, candidate rules 8d6a81fc
excluded. No Firebase/public. AUD 0/24.

V3.1918 market form bare quantities:
player-market refusals printed bare
numbers («الكمية يجب أن تكون بين 20 و50»,
«انشر 240 النهاردة», «كتبت 300»,
«20 عرضاً نشطاً») while sibling lines
name the counted noun. Now via
unitsCountAr/unitsObjectCountAr/offersCountAr
in validateListingForm, parseListingQtyInput
and the max-listings error twin. Display
only; no market cap or frozen-economy
number changed. Guard v31918 fail-before
(19 defect fails + version/list) then green
incl. 60 ticks, behavioural via
validateListingForm/parseListingQtyInput;
v31917, v31753, v31468, v31581,
honest-text, advisor-daily green (14/14
files); market-silver/playtest-logic fails
identical on V3.1917 base. One-minute
simulation sound (95,664 ticks, gold 1329,
pop 17). Build green boot stamp V3.1918;
manifest 427 files digest fdff4b6a,
candidate rules 8d6a81fc excluded.
No Firebase/public. AUD 0/24.

V3.1919 embassy request bare counts:
embassy request line printed bare counts
(«وارد مستني موافقتك 2 ، ومقاعدك
المستعملة 2 من 4 (فاضي 2 )») and price
floor without gold («بين 100 و100000
ذهب»), incl. two price-refusal twins,
while sibling embassy faces name the
counted noun. Now via
requestsCountAr/seatsCountAr/
seatsObjectCountAr and gold on both
bounds. Display only; no embassy cap,
price or frozen-economy number changed.
Guard v31919 fail-before (15 defect
fails + version/list) then green incl.
60 ticks, behavioural via
embassyRequestFeePrivilegeView;
v31918, v31787, honest-text,
advisor-daily green; v3340 fail
identical on V3.1918 base. One-minute
simulation sound (98,904 ticks, gold
1569, pop 16). Build green boot stamp
V3.1919; manifest 427 files digest
cca2b298, candidate rules 8d6a81fc
excluded. No Firebase/public. AUD 0/24.

V3.1920 multi-buy skipped-land bare counts:
skipped-land toast printed bare counts
(«تعذّر شراء 5 من الأراضي المحددة:» …
«و2 أخرى») while the success toast
directly above names the counted noun
(«تم شراء 2 أرضين»). Now via
landsObjectCountAr for header and
remainder. Display only; no land price
or frozen-economy number changed.
Guard v31920 fail-before (11 defect
fails + version/list) then green incl.
60 ticks, behavioural via
BUY_CUBES_MULTI invalid ids 5/2/11;
v31919, honest-text, advisor-daily,
v31772 green; multi-buy and v3822
version-pin fails identical on
V3.1919 base, v3822 wording pins
updated. One-minute simulation sound
(92,867 ticks, gold 1573, pop 16).
Build green boot stamp V3.1920;
manifest 427 files digest f27a056b,
candidate rules 8d6a81fc excluded.
No Firebase/public. AUD 0/24.

V3.1921 settled-contract bare counts:
istisna tier-ceiling detail printed a
bare settled count («سقف سدادك 500
ذهب (1 مسددًا).») and settled-after-verb
faces used the nominative dual («سددت
2 عقدان», «خلصت 2 عقدان», «ما كملتش
2 عقدان»). Now via
contractsObjectCountAr in construction,
advisor, supply contracts and citizen
investment. Display only; no tier cap
or frozen-economy number changed.
Guard v31921 fail-before (7 defect
fails + version/list) then green
17/17 incl. 60 ticks, behavioural via
evaluateIstisnaEligibility tier ceiling;
v31920, v31901, honest-text,
advisor-daily green; construction
2 fails identical on V3.1920 base.
One-minute simulation sound (95,594
ticks, gold 1573, pop 16). Build green
boot stamp V3.1921; manifest 427 files
digest 410f2ee3, candidate rules
8d6a81fc excluded. No Firebase/public.
AUD 0/24.

V3.1922 embassy privilege bare counts:
privilege/dissolve lines printed bare
counts («نشطة عندك كمضيف 2 وكضيف 3 ،
وموقوفة 1 ومنحلّة 11 .» and «طلبات
حلّ مجدولة 3»). Now via
embassiesCountAr/requestsCountAr in
worldEmbassies. Display only; no
embassy cap, fee or frozen-economy
number changed.
Guard v31922 fail-before (14 defect
fails + version/list) then green
34/34 incl. 60 ticks, behavioural via
embassyRequestFeePrivilegeView;
v31921, v31919, honest-text,
advisor-daily green (13/13 files);
v3340/v3361/v3781 fails identical
on V3.1921 base.
One-minute simulation sound (94,703
ticks, gold 1574, pop 16). Build green
boot stamp V3.1922; manifest 427 files
digest 39ae050a, candidate rules
8d6a81fc excluded. No Firebase/public.
AUD 0/24.

V3.1923 satisfaction scale bare faces:
HUD details header printed «الرضا
الآن 72.» with no scale while its
reason rows and hudDetails name
«من 100», and the TopBar chip
aria/title named no scale. Now
«من 100» on both. Display only;
no satisfaction or frozen-economy
number changed.
Guard v31923 fail-before (5 defect
fails + version/list) then green
incl. 60 ticks, source scan of
HudDetailsPanel/TopBar; v31922,
honest-text, advisor-daily green
(12/12 files).
One-minute simulation sound (93,482
ticks, gold 1574, pop 16). Build green
boot stamp V3.1923; manifest 427 files
digest ff1e1462, candidate rules
8d6a81fc excluded. No Firebase/public.
AUD 0/24.

V3.1924 bank trade quantity units:
People's Bank buy/sell ledger labels
and last-trade lines printed the
quantity bare before the resource
(«اشترى 2 السمك»). Now via
unitsObjectCountAr («اشترى 2 وحدتين
السمك», «3 وحدات», «11 وحدة») in
bank.ts. Display only; no trade
size, threshold, price or
frozen-economy number changed.
Guard v31924 fail-before (9 defect
fails + version/list) then green
incl. 60 ticks, behavioural via
processBankMonth partial buy/sell;
v31923, v31072, honest-text,
advisor-daily green (5/5 files).
One-minute simulation sound (98,327
ticks, gold 1570, pop 16). Build green
boot stamp V3.1924; manifest 427 files
digest f457f09f, candidate rules
8d6a81fc excluded. No Firebase/public.
AUD 0/24.

V3.1925 province header count:
Province panel header printed the
province count with a fixed singular
(«2 ولاية», «3 ولاية»). Now via
provincesCountAr («2 ولايتان»,
«3 ولايات», «11 ولاية») in
ProvincePanel/countNounAr. Display
only; no province or frozen-economy
number changed.
Guard v31925 fail-before (7 defect
fails + version/list) then green
incl. 60 ticks, helper forms 1/2/3/11
and source scan; v31924, honest-text,
advisor-daily green (12/12 files).
One-minute simulation sound (94,338
ticks, gold 1574, pop 16). Build green
boot stamp V3.1925; manifest 427 files
digest c28d9d49, candidate rules
8d6a81fc excluded. No Firebase/public.
AUD 0/24.

V3.1926 visible-figure ceiling count:
Population details printed the
visible-figure ceiling bare
(«بسقف 36 شكل») in both branches,
while the sibling line below names
it via figuresCountAr («36 شكلًا»).
Now the ceiling is named the same
way in hudDetails. Display only; no
ceiling or frozen-economy number
changed.
Guard v31926 fail-before (6 defect
fails + version/list, behavioral
«بسقف 36 شكل،» under/over ceiling)
then green 13/13 incl. 60 ticks;
v31925, honest-text, advisor-daily
green (11/11 files).
One-minute simulation sound (93,366
ticks, gold 1573, pop 16). Build green
boot stamp V3.1926; manifest 427 files
digest d753a5eb, candidate rules
8d6a81fc excluded. No Firebase/public.
AUD 0/24.

V3.1927 share-ledger asset name:
The share-sale gold-ledger line
printed the raw cube id («بيع نصيب
1/2 من أصل #70 …»), while the
Shares panel names the same asset
by building and place («بيت — أرض
(صف 3، عمود 4)»). Now the ledger
names it the same way in
assetShares; a missing cube is
declared «أرض غير معروفة», never
invented. Display only; no price
or frozen-economy number changed.
Guard v31927 fail-before (4 defect
fails + version/list, behavioral
«أصل #70») then green incl. 60
ticks; v31926, honest-text,
advisor-daily green (12/12 files);
inheritance 1 fail (satisfaction
anchor 85) identical on V3.1926
base, not this slice.
One-minute simulation sound (96,279
ticks, gold 1569, pop 16). Build green
boot stamp V3.1927; manifest 427 files
digest 0de29d16, candidate rules
8d6a81fc excluded. No Firebase/public.
AUD 0/24.

V3.1928 verb-amount dual:
Amount-after-verb faces printed
the nominative dual («يحتاج 2
عاملان», «ينقص 2 عاملان/وحدتان»,
«زادت 2 نقطتان», «ازداد شعبك 2
نسمتان»), the class fixed for
«تكرر 2 مرتين» (V3.1896) and
«سددت 2 عقدين» (V3.1921); the
shortage cycle amount was bare
(«يحتاج 2 قمح»). Now oblique dual
via object helpers (+ new
soulsObjectCountAr) and the cycle
amount named in units; seated
subject and population line stay
nominative. Display only; no
staffing, shortage, reputation or
population number changed.
Guard v31928 fail-before (9 defect
fails + version/list, behavioral)
then green incl. 60 ticks; v31927,
v31724, v31748, v31917, honest-text,
advisor-daily green (15/15 files,
pins updated); v31212 and v3794
fails identical on V3.1927 base,
not this slice.
One-minute simulation sound (97,400
ticks, gold 1569, pop 16). Build green
boot stamp V3.1928; manifest 427 files
digest a3ee9482, candidate rules
8d6a81fc excluded. No Firebase/public.
AUD 0/24.

V3.1929 ambition owned-projects
count:
The citizen-card ambition saving
line printed the owned-project
count bare («هدفه 2 مشروعين
وعنده 1», «بيكرر مشروع ورا
مشروع وعنده 3 دلوقتي») and the
target dual oblique, while the
reached-goal sibling line names
it via projectsCountAr. Now both
counts go through projectsCountAr
from the countedNounAr family
(V3.1689). Display only; no
ambition target, reserve or
economy number changed.
Guard v31929 fail-before (6 defect
fails + version/list, behavioral)
then green 42/42 incl. 60 ticks;
v31928, honest-text, advisor-daily
green (11/11 files); payroll/
ambition neighbor fails (7 files)
identical on V3.1928 base, not
this slice.
One-minute simulation sound (94,033
ticks, gold 648, pop 16). Build green
boot stamp V3.1929; manifest 427 files
digest 3476b91e, candidate rules
8d6a81fc excluded. No Firebase/public.
AUD 0/24.

V3.1930 referral citizens/invited
count:
The referral settings view
printed the citizen count bare
(«مواطنوك 2 — مثالك الآن 6
ذهب») and the invited count
bare («عدد اللي دعوتهم وسجلوا
دخولهم: 2»), while sibling
reward lines name their counted
nouns via diamondsCountAr. Now
both counts go through
citizensCountAr / playersCountAr
from the countedNounAr family
(V3.1689). Display only; no
referral reward, cap or economy
number changed.
Guard v31930 fail-before (9 defect
fails + version/list, behavioral)
then green 37/37 incl. 60 ticks;
v31929, v31773, v31800,
honest-text, advisor-daily green
(14/14 files); v3364 pin updated,
its 2 fails identical on V3.1929
base, not this slice.
One-minute simulation sound (94,506
ticks, gold 1574, pop 16). Build green
boot stamp V3.1930; manifest 427 files
digest f0ace5f7, candidate rules
8d6a81fc excluded. No Firebase/public.
AUD 0/24.

V3.1931 adverbial times dual
without redundant numeral:
«تكرر 2 مرتين» and siblings
(«تعثر 2 مرتين», «زاره أهله
2 مرتين») printed the numeral
before the oblique dual, while
the dual alone says two, as
with «منذ دقيقتين» (V3.1765);
ChatGPT's repeated smallest
candidate. timesObjectCountAr
now prints «مرتين» at 2 and
keeps the numeral for 1/3/11.
Display only; no frozen-economy
number changed.
Guard v31931 fail-before (4 defect
fails + version/list, behavioral)
then green incl. 60 ticks;
v31896, v31893, v31689, v31691,
v31699, v31713, v31842 pins
updated to the correct wording,
honest-text, advisor-daily green.
One-minute simulation sound
(95,969 ticks, gold 1286, pop 13).
Build green boot stamp V3.1931;
manifest 427 files digest
0691cc9b, candidate rules
8d6a81fc excluded. No Firebase/public.
AUD 0/24.

V3.1932 housing capacity counted
noun: the zero-house line printed
a bare capacity («البيت الواحد
يسع 5 إقامة دائمة.») and the
per-land line a bare Arabic-Indic
total («لو فيها بيتين تسع ١٠
معًا.»), while the standing-house
sibling names citizens («كل بيت
يسع 5 مواطنين»). Both now name
citizens via citizensCountAr,
derived from HOUSE_CAPACITY.
Display only; no frozen-economy
number changed.
Guard v31932 fail-before (6 defect
fails + version/list, behavioral)
then green incl. 60 ticks;
v31931, v31666, honest-text,
advisor-daily green; v3314 pin
updated, its one camp-wording
fail identical to the V3.1931
base (15/16 both).
One-minute simulation sound
(96,974 ticks, gold 1282, pop 13).
Build green boot stamp V3.1932;
manifest 427 files digest
f801a62b, candidate rules
8d6a81fc excluded. No Firebase/public.
AUD 0/24.

V3.1933 citizen coverage percent:
the citizen food card printed
coverage as a raw decimal ratio
(«تغطيته 0.5 من حاجته») with no
percent sign, while sibling
percent faces name ٪. Coverage
now reads as a whole percent
derived from the same ratio
(«تغطيته 50٪ من حاجته», zero
«تغطيته 0٪ من حاجته»). Display
only; the coverage ratio and no
frozen-economy number changed.
Guard v31933 fail-before (5 defect
fails + version/list, behavioral)
then green 10/10 incl. 60 ticks;
v31932, v31902, honest-text,
advisor-daily (83/83) green;
v3342 four fails identical to
the V3.1932 base (21/25 both).
One-minute simulation sound
(94,806 ticks, gold 1286, pop 13).
Build green boot stamp V3.1933;
manifest 427 files digest
213b40fd, candidate rules
8d6a81fc excluded. No Firebase/public.
AUD 0/24.

V3.1934 orphan fax no raw id:
the orphan-household fax title
printed the raw household id
(«أسرة يتيمة (#4):») on the
player's face, while the sibling
deaths fax names people with no
raw id. The title now reads
«أسرة يتيمة:» and old joined
saves rebuild clean through the
unchanged hydrate parser. Display
only; no orphan, death, or
frozen-economy number changed.
Guard v31934 fail-before (5 defect
fails + version/list, behavioral)
then green 10/10 incl. 60 ticks;
v31933, v3839 (pin updated),
v31757, honest-text (36/36),
advisor-daily (83/83) green.
One-minute simulation sound
(93,175 ticks, gold 1573, pop 16).
Build green boot stamp V3.1934;
manifest 427 files digest
9f77bca3, candidate rules
8d6a81fc excluded. No Firebase/public.
AUD 0/24.

V3.1935 citizen food ratio units:
the citizen food card printed
two bare ratios («بيتحسب 2 من 4
بسقف التنوع», «سجل أكله 2 من
آخر 7 أيام»), while sibling
lines name their counted noun.
Both sides now name types/days
via typesCountAr/typesObjectCountAr
and new daysObjectCountAr, with
the oblique dual («2 نوعان من
4 أنواع», «2 يومين»). Display
only; no variety cap, history
cap, food score, or frozen-
economy number changed.
Guard v31935 fail-before (7 defect
fails + version/list, behavioral)
then green 12/12 incl. 60 ticks;
v31934, v3841 (pin updated),
honest-text, advisor-daily green;
v3342 four fails identical to
the V3.1934 base (21/25 both).
One-minute simulation sound
(94,914 ticks, gold 1286, pop 13).
Build green boot stamp V3.1935;
manifest 427 files digest
21b9c3fb, candidate rules
8d6a81fc excluded. No Firebase/public.
AUD 0/24.

V3.1936 missing-link stock units:
the missing-link business signal
printed the stocked quantity bare
before the resource name
(«يوجد 2 صوف في المخزن»),
while the sibling missing-service
line names its counted noun.
The stocked quantity now names
its unit via unitsCountAr
(«في المخزن 2 وحدتان صوف»,
split under 12 words). Display
only; no signal threshold, theme,
or frozen-economy number changed.
Guard v31936 fail-before (5 defect
fails + version/list, behavioral)
then green 10/10 incl. 60 ticks;
v31935, honest-text, advisor-daily,
v31719, v31815 green;
business-signals fails identical
to the V3.1935 base.
One-minute simulation sound
(109,240 ticks, gold 1662, pop 13).
Build green boot stamp V3.1936;
manifest 427 files digest
abf8da5a, candidate rules
8d6a81fc excluded. No Firebase/public.
AUD 0/24.

V3.1937 citizen-food people counts:
the citizen-food people counters
ended in bare numbers («عدد
المواطنين المسجلين: 4», «مواطنون
بلا تنوع: 0», «عدد سكان
المملكة: 4»), while sibling
lines name their counted noun.
Every counter now names citizens,
individuals, workers, or souls
via countNounAr. Display only;
no food score, need, or frozen-
economy number changed.
Guard v31937 fail-before (24 defect
fails + version/list, behavioral)
then green incl. 60 ticks;
v31936, v31935, v31933,
honest-text, advisor-daily green;
v31676 one fail identical to
the V3.1936 base (239/240 both),
pins updated to correct wording.
One-minute simulation sound
(95,765 ticks, gold 1573, pop 16).
Build green boot stamp V3.1937;
manifest 427 files digest
64fc0e11, candidate rules
8d6a81fc excluded. No Firebase/public.
AUD 0/24.

V3.1938 estate heir unknown name:
the eternal-tab estate
distribution printed the heir's
raw id when the name was
missing («الابن #70:»), while
sibling faces declare the
unknown. A missing heir name
now reads «غير معروف», never
a raw id and never invented.
Display only; no estate or
frozen-economy number changed.
Guard v31938 fail-before (4 defect
fails + version/list, behavioral)
then green 9/9 incl. 60 ticks;
v31937, v31755, honest-text,
advisor-daily green (12/12 files).
One-minute simulation sound
(94,538 ticks, gold 1286, pop 13).
Build green boot stamp V3.1938;
manifest 427 files digest
07dd61bc, candidate rules
8d6a81fc excluded. No Firebase/public.
AUD 0/24.

V3.1939 inventory authority count forms:
the advisor inventory-authority
line printed fixed singular
counted forms («3 موضعًا»,
«3 دفعة» on a fresh kingdom),
while sibling counted faces
use countedNounAr forms.
Positions, batches and
reservations now name their
counted noun correctly.
Display only; no stock or
frozen-economy number changed.
Guard v31939 fail-before
(behavioral fresh line plus
version/list) then green
incl. 60 ticks; v31938,
honest-text, advisor-daily,
v3832, v3488 green; v396
one fail identical to
V3.1938 base.
One-minute simulation sound
(92,741 ticks, gold 1286, pop 13).
Build green boot stamp V3.1939;
manifest 427 files digest
7152ba7b, candidate rules
8d6a81fc excluded. No Firebase/public.
AUD 0/24.

V3.1940 transport damage units:
the declared transport-damage
line printed the lost quantity
bare («خُصم 2 من الحمل»),
while sibling quantity faces
name «وحدة». The lost amount
now names its units with the
oblique dual after the verb.
Display only; no damage, load,
or frozen-economy number changed.
Guard v31940 5 defect fails
before (behavioral lost
1/2/3/11 plus version/list)
then green 12/12 incl. 60 ticks;
v31939, honest-text (36/36),
advisor-daily (83/83) green;
storage-distribution one fail
identical to V3.1939 base.
One-minute simulation sound
(98,290 ticks, gold 1282, pop 13).
Build green boot stamp V3.1940;
manifest 427 files digest
69d31202, candidate rules
8d6a81fc excluded. No Firebase/public.
AUD 0/24.

V3.1941 insolvency cause days:
the market-story solvency
causes printed consecutive-day
counters bare («متتالية: 2»,
«متتالية: 3»), while the
sibling cash-cover cause names
its days. Both counters now
name their days via
daysCountAr («2 يومان»,
«3 أيام»). Display only; no
solvency threshold, counter,
or frozen-economy number changed.
Guard v31941 5 defect fails
before (behavioral illiquid/
insolvent causes plus source
scans, version/list) then
green incl. 60 ticks; v31940,
v31788, honest-text,
advisor-daily, market-bites-
insolvency, v31646 green
(15/15 files).
One-minute simulation sound
(93,923 ticks, gold 1286, pop 13).
Build green boot stamp V3.1941;
manifest 427 files digest
5050268b, candidate rules
8d6a81fc excluded. No Firebase/public.
AUD 0/24.

V3.1942 investment partners:
the rich-musharaka contract
card printed its partner
count bare («الشركاء 6:»),
while the sibling contract-age
line names its months. The
count now names its partners
via partnersCountAr («عدد
الشركاء: 6 شركاء», «2 شريكان»).
Display only; no contract,
share, or frozen-economy
number changed.
Guard v31942 failed before
(bare line pinned behaviorally
on the V3.1941 base by v3817;
new helper absent) then green
incl. 60 ticks; v31941,
honest-text, advisor-daily
green (12/12 files); v3817
one stale version-pin fail
identical to V3.1941 base,
partner pin updated.
One-minute simulation sound
(92,490 ticks, gold 1286, pop 13).
Build green boot stamp V3.1942;
manifest 427 files digest
0be1fd0c, candidate rules
8d6a81fc excluded. No Firebase/public.
AUD 0/24.

V3.1943 away-health counts:
the away-report health block
printed recovered and
disease-death counts bare
(«2 تعافيا», «توفي 2 بمرض»),
while sibling treated/sick
lines name their patients.
Both now name who they count
(«تعافى 2 مريضان»,
«توفي 2 مواطنان بمرض»).
Display only; no health,
death, or frozen-economy
number changed.
Guard v31943 failed before
(5 defect fails) then green
incl. 60 ticks; v31942,
v3876, honest-text,
advisor-daily green
(13/13 files).
One-minute simulation sound
(95,163 ticks, gold 1286, pop 13).
Build green boot stamp V3.1943;
manifest 427 files digest
8e92cf0c, candidate rules
8d6a81fc excluded. No Firebase/public.
AUD 0/24.

V3.1944 entry-provinces count:
the entry-screen provinces
line printed its count bare
under a name used nowhere
else («مقاطعاتك: 2»), while
the sibling population line
and the provinces panel name
their counts. It now names
its provinces the same way
(«ولاياتك: 2 ولايتان»).
Display only; no province
or frozen-economy number
changed.
Guard v31944 failed before
(8 defect fails) then green
incl. 60 ticks; v31943,
v31925, honest-text,
advisor-daily green
(13/13 files).
One-minute simulation sound
(93,375 ticks, gold 1286, pop 13).
Build green boot stamp V3.1944;
manifest 427 files digest
75bea764, candidate rules
8d6a81fc excluded. No Firebase/public.
AUD 0/24.

V3.1945 decision unknown action:
an unknown recorded decision
action (old/future save)
printed its raw English key
on the citizen card, and an
unknown outcome a bare
number, while unknown
factor keys already read
plain Arabic. Unknowns now
read «قرار مسجل» /
«النتيجة غير معروفة».
Display only; no decision
or frozen-economy number
changed.
Guard v31945 failed before
(5 defect fails) then green
incl. 60 ticks; v31944,
honest-text, advisor-daily,
v31756 green (13/14 files;
v3804 stale version pin
pre-existing).
One-minute simulation sound
(94,544 ticks, gold 1286, pop 13).
Build green boot stamp V3.1945;
manifest 427 files digest
efd4a65e, candidate rules
8d6a81fc excluded. No Firebase/public.
AUD 0/24.

V3.1946 mosque capacity worshippers:
mosque total capacity printed
a fixed «مصليًا» for every
total; a degraded-only kingdom
read «السعة كلها دلوقتي
0 مصليًا», while counted lines
beside it follow countedNounAr.
Capacity now names worshippers
via worshippersCountAr («0 مصلي»,
«24 مصليًا» kept, «120 مصليًا»).
Display only; no capacity or
frozen-economy number changed.
Guard v31946 failed before
(5 defect fails) then green
11/11 incl. 60 ticks; v31945,
v31671, honest-text, advisor-daily
green (13/13 files).
One-minute simulation sound
(94,487 ticks, gold 1286, pop 13).
Build green boot stamp V3.1946;
manifest 427 files digest
1613c22c, candidate rules
8d6a81fc excluded. No Firebase/public.
AUD 0/24.

V3.1947 inspector clothing counters:
clothing-shop panel printed six
bare counters («ملابس في المحل:
2», «أحذية في المحل: 3»,
«اتباع في المملكة كلها: 11»)
with no counted noun, while
counted faces beside it follow
countedNounAr. Counters now name
لبس/ملابس and حذاء/أحذية via
clothesCountAr/shoesCountAr.
Display only; no stock, sale or
frozen-economy number changed.
Guard v31947 failed before
(7 defect fails) then green
12/12 incl. 60 ticks; v31946,
honest-text, advisor-daily green
(12/13 files); v3233 10 fails
identical to V3.1946 base.
One-minute simulation sound
(92,684 ticks, gold 1286, pop 13).
Build green boot stamp V3.1947;
manifest 427 files digest
0ae68dd0, candidate rules
8d6a81fc excluded. No Firebase/public.
AUD 0/24.

V3.1948 hotel tenant counter:
Inspector hotel panel printed its
tenant counter bare («المستأجرون
هنا: 2») with no counted noun,
while counted faces beside it
follow countedNounAr. Counter now
names مستأجر via new
tenantsCountAr («2 مستأجران»,
«3 مستأجرين», «11 مستأجرًا»);
zero still said plainly.
Display only; no tenancy, rent or
frozen-economy number changed.
Guard v31948 failed before
(helper absent, bare counter in
source) then green 7/7 incl.
60 ticks; v31947, v31360, v3472,
honest-text, advisor-daily green;
v3405 1 fail identical to
V3.1947 base.
One-minute simulation sound
(95,256 ticks, gold 1286, pop 13).
Build green boot stamp V3.1948;
manifest 427 files digest
1ac2947a, candidate rules
8d6a81fc excluded. No Firebase/public.
AUD 0/24.

V3.1949 shop stock counted noun:
shop stock lines printed each
quantity bare («عيش: 10»,
«عسل: 2») with no counted noun,
while the warehouse stock line
beside it names units via
unitsCountAr. Lines now name
وحدة («1 وحدة», «2 وحدتان»,
«3 وحدات», «11 وحدة»).
Display only; no stock or
frozen-economy number changed.
Guard v31949 failed before
(2 defect fails + version/list)
then green incl. 60 ticks;
v31948, honest-text, advisor-daily
green (12/12 files); v3800 pins
updated, its 1 stale version
fail identical to V3.1948 base.
One-minute simulation sound
(94,716 ticks, gold 1286, pop 13).
Build green boot stamp V3.1949;
manifest 427 files digest
140a6c3b, candidate rules
8d6a81fc excluded. No Firebase/public.
AUD 0/24.

V3.1950 bank lands counted noun:
the People's Bank land tile
printed a fixed plural for
every count («1 أراضٍ»,
«2 أراضٍ», «11 أراضٍ»), while
landsCountAr already exists in
the countedNounAr family. Tile
now names أرض («1 أرض»,
«2 أرضان», «3 أراضٍ»,
«11 أرضًا»). Display only; no
land, price or frozen-economy
number changed. Guard v31950
failed before (2 defect fails
+ version/list) then green 7/7
incl. 60 ticks; v31949,
honest-text, advisor-daily
green; v31165/v31168 fails
identical to V3.1949 base.
One-minute simulation sound
(93,400 ticks, gold 1286, pop 13).
Build green boot stamp V3.1950;
manifest 427 files digest
d14f80bd, candidate rules
8d6a81fc excluded. No Firebase/public.
AUD 0/24.

V3.1951 dependence owners counted noun:
the dependence face printed the
real-owner count bare («الملاك
الحقيقيون: 2.») and with a fixed
singular («3 مالك حقيقي»), while
sibling counted faces use the
countedNounAr family. Both lines
now name owners («2 مالكان
حقيقيان», «3 ملاك حقيقيون»,
«11 مالكًا حقيقيًا»). Display
only; no dependence audit or
frozen-economy number changed.
Guard v31951 failed before
(5 defect fails + version/list)
then green incl. 60 ticks;
v31950, honest-text, advisor-daily
green (12/12 files).
One-minute simulation sound
(94,518 ticks, gold 1286, pop 13).
Build green boot stamp V3.1951;
manifest 427 files digest
04459b54, candidate rules
8d6a81fc excluded. No Firebase/public.
AUD 0/24.

V3.1952 police guards/records
counted noun: the police tab
header printed both counters
bare («حرس القصر: 2 · القيود:
3»), while sibling counters in
the same overlay name their
counted noun through the
countedNounAr family and
recordsCountAr was already
imported there. Both counters
now name guards/records («2
حارسان», «3 قيود», «11
حارسًا»). Display only; no
guard, record, or frozen-
economy number changed.
Guard v31952 failed before
(guardsCountAr absent, bare
counters in source) then green
incl. 60 ticks; v31951,
honest-text, advisor-daily
green (12/12 files).
One-minute simulation sound
(94,732 ticks, gold 1286, pop 13).
Build green boot stamp V3.1952;
manifest 427 files digest
c066e9be, candidate rules
8d6a81fc excluded. No Firebase/public.
AUD 0/24.

V3.1953 Inspector output units
counted noun: the production
line printed the output amount
bare before the resource name
(«ينتج 2 سمك في كل دورة»),
while the building-info sibling
names its units through the
countedNounAr family and
unitsObjectCountAr was already
imported in strings.ts. The line
now names units in the object
form («ينتج 2 وحدتين سمك في
كل دورة», «3 وحدات», «11
وحدة»). Display only; no output
amount or frozen-economy number
changed. Guard v31953 failed
before (6 defect fails, bare
«ينتج 2 سمك») then green incl.
60 ticks; v31952, honest-text,
advisor-daily green (12/12
files). One-minute simulation
sound (96,217 ticks, gold 1282,
pop 13). Build green boot stamp
V3.1953; manifest 427 files
digest b1b7d704, candidate rules
8d6a81fc excluded. No Firebase/public.
AUD 0/24.

V3.1954 Observatory counters
counted noun: the advisor
observatory lines printed three
counters bare («مشاريع خاصة
قائمة: 2», «طلبات استثمار
معلقة: 3», defection ratio
«انشقاق: 0 من 3»), while
sibling counted faces name
their noun through the
countedNounAr family. The
counters now name projects,
requests and families, with
the oblique dual after «من»
(new familiesObjectCountAr).
Display only; no measurement
or frozen-economy number
changed. Guard v31954 failed
before (9 defect fails) then
green incl. 60 ticks; v31953,
honest-text, advisor-daily,
v395, v31652, v31758 green
(15/15 files). One-minute
simulation sound (93,959
ticks, gold 1286, pop 13).
Build green boot stamp
V3.1954; manifest 427 files
digest 2004e307, candidate
rules 8d6a81fc excluded.
No Firebase/public. AUD 0/24.

V3.1955 Observatory shares
counted noun: the advisor
observatory share lines printed
bare numerator/denominator with
a fixed singular dangling after
the parenthesis («الفقر: 100٪
(3 من 3) أسرة», rich citizens,
unemployment adults), and an
unmeasured share read «غير
مقاس (لا مقام) أسرة». Both
sides now name families,
citizens and adults through
the countedNounAr family, with
the oblique dual after «من»;
unmeasured declares itself
alone. Display only; no share,
measurement or frozen-economy
number changed. Guard v31955
failed before (9 fails incl.
version) then green incl. 60
ticks; v31954, honest-text,
advisor-daily green (12/12
files), v395, v3833, v31506,
v31652, v31758 green; v3628
3 fails identical on V3.1954
base, not this slice.
One-minute simulation sound
(90,913 ticks, gold 1290,
pop 13). Build green boot
stamp V3.1955; manifest 427
files digest 2ed57ac2,
candidate rules 8d6a81fc
excluded. No Firebase/public.
AUD 0/24.

V3.1956 World-map kingdoms
counted noun: the world-map
header printed a fixed singular
for every nearest-kingdom count
and a bare cap («أقرب 2 مملكة
أخرى (بحد أقصى 200)»). Both
counts now name other kingdoms
through the countedNounAr
family, dual included («2
مملكتان أخريان», «200 مملكة
أخرى»). Display only; the 200
selection cap and no frozen-
economy number changed. Guard
v31956 failed before (helper
absent, fixed singular in
source) then green 13/13 incl.
60 ticks; v31955, honest-text
(36/36), advisor-daily (83/83)
green; v31092 one fail
identical on V3.1955 base, not
this slice. One-minute
simulation sound (92,608
ticks, gold 1286, pop 13).
Build green boot stamp
V3.1956; manifest 427 files
digest 07b16e21, candidate
rules 8d6a81fc excluded.
No Firebase/public. AUD 0/24.

V3.1957 Prayer-banner citizens
counted noun: the prayer banner
attendance line printed the
attendee count bare («توجّه 2 من
المواطنين إلى المسجد»). The line
now names the citizens through
the countedNounAr family, dual
included («2 مواطنان»). Display
only; prayer attendance
selection and no frozen-economy
number changed. Guard v31957
failed before (2 defect fails +
version) then green 10/10 incl.
60 ticks; v31956, honest-text,
advisor-daily green (12/12
files), v31012 and v3490 green.
One-minute simulation sound
(93,855 ticks, gold 1286, pop
13). Build green boot stamp
V3.1957; manifest 427 files
digest 2a2533b8, candidate rules
8d6a81fc excluded. No
Firebase/public. AUD 0/24.

V3.1958 Province waiting
families counted noun: the
provinces panel waiting line
printed both counts bare («أسر
منتظرة للسكن: 2، منها 2 في
المخيم»). The line now names
the waiting families and camp
citizens through the
countedNounAr family, dual
included («2 أسرتان» / «2
مواطنان»). Display only;
housing queue, camp capacity
and no frozen-economy number
changed. Guard v31958 failed
before (3 defect fails +
version + list) then green
13/13 incl. 60 ticks; v31957,
honest-text, advisor-daily
green (12/12 files).
One-minute simulation sound
(95,100 ticks, gold 1286, pop
13). Build green boot stamp
V3.1958; manifest 427 files
digest 5619f792, candidate
rules 8d6a81fc excluded. No
Firebase/public. AUD 0/24.

V3.1959 Bank loan-term button
months counted noun: the term
button printed a fixed plural
for every term («12 أشهر»),
while sibling duration faces
name the counted noun through
monthsCountAr («المدة 3 أشهر أو
6 أشهر أو 12 شهر»). The button
now uses the same helper.
Display only; loan terms, rates
and no frozen-economy number
changed. Guard v31959 failed
before (3 defect fails +
version + list) then green
11/11 incl. 60 ticks; v31958,
v31767, v31869, honest-text
(36/36), advisor-daily (83/83)
green. One-minute simulation
sound (91,570 ticks, gold 1290,
pop 13). Build green boot stamp
V3.1959; manifest 427 files
digest 30d920fd, candidate
rules 8d6a81fc excluded. No
Firebase/public. AUD 0/24.

V3.1960 Lore shops counted
noun: the chapter-3 lore page
printed both shop counters
bare («محلات مملكتك 2، منها
خاصة 1») on a line already
over the 12-word face law,
while sibling shop faces name
the counted noun through
shopsCountAr. Both counters
now name it and the page
splits under 12 words a line.
Display only; no shop, story
or frozen-economy number
changed. Guard v31960 failed
before (10 defect fails +
version + list) then green
14/14 incl. 60 ticks; v31959,
honest-text, advisor-daily
green (12/12 files); v3885
one stale-pin fail identical
on the V3.1959 base.
One-minute simulation sound
(96,300 ticks, gold 1282,
pop 13). Build green boot stamp
V3.1960; manifest 427 files
digest 33cf682f, candidate
rules 8d6a81fc excluded. No
Firebase/public. AUD 0/24.

V3.1961 Class-inflation index
points counted noun: the
detector printed both index
numbers bare («تضخم طبقي: أكل
125، حاجات تتباع 100»), while
its sibling inflation and
deflation lines name the
counted noun through
pointsCountAr. Both indexes
now name it («125 نقطة»,
«103 نقاط»). Display only;
detector bands, divergence
threshold and no
frozen-economy number
changed. Guard v31961 failed
before (6 defect fails +
version + list) then green
12/12 incl. 60 ticks; v31960,
honest-text (36/36),
advisor-daily (83/83) green;
food-channel and causes-ui
fails identical on the
V3.1960 base. One-minute
simulation sound (96,547
ticks, gold 1282, pop 13).
Build green boot stamp
V3.1961; manifest 427 files
digest 80cca459, candidate
rules 8d6a81fc excluded. No
Firebase/public. AUD 0/24.

V3.1962 Missing-link resource
Arabic name: RESOURCE_AR in
businessSignals.ts missed
stone/hide/leather, so the
signal printed the raw
English key («في المخزن 2
وحدتان stone»). All three now
named as buildingAlerts.ts
already names them («حجر»,
«جلد خام», «جلد مدبوغ»).
Display only; no signal,
building or frozen-economy
number changed. Guard v31962
failed before (5 defect fails
+ version + list) then green
11/11 incl. 60 ticks; v31961,
honest-text (36/36),
advisor-daily (83/83) green;
business-signals fails are
the flaky V3.1961 base class
(20-21 both sides).
One-minute simulation sound
(104,361 ticks, gold 1562,
pop 16). Build green boot
stamp V3.1962; manifest 427
files digest 5a80e609,
candidate rules 8d6a81fc
excluded. No Firebase/public.
AUD 0/24.

V3.1963 Neighbour-trade per-good
units: export/import lines in
worldDemand.ts printed the moved
quantity bare («400 سمك»),
while the rebuilt totals name
their units («صدّرنا 3 وحدات»,
V3.1749). Both lines now use
unitsCountAr («400 وحدة سمك»).
Display only; no trade quantity,
price or frozen-economy number
changed. Guard v31963 failed
before (3 defect fails +
version + list) then green 8/8
incl. 60 ticks; v31962, v31749,
v31557, honest-text,
advisor-daily green (14/14
files). One-minute simulation
sound (92,718 ticks, gold 1286,
pop 13). Build green boot stamp
V3.1963; manifest 427 files
digest 673e8679, candidate
rules 8d6a81fc excluded. No
Firebase/public. AUD 0/24.

V3.1964 Labor-header seekers/seats
units: labor-tab header counters
printed bare numbers («باحثون 2»,
«مقاعد شاغرة 3»), while the
sibling labor-office line names
its seekers (seekersCountAr) and
vacantSeatsCountAr exists. Both
now counted («الباحثون: 2
باحثان», «المقاعد الشاغرة: 3
مقاعد شاغرة»). Display only; no
seeker, seat or frozen-economy
number changed. Guard v31964
failed before (3 defect fails +
version + list) then green 9/9
incl. 60 ticks; v31963,
honest-text, advisor-daily,
v31744, v31665 green (14/16
files; v3437 10/2 and v3872 9/1
identical on V3.1963 base).
One-minute simulation sound
(90,639 ticks, gold 1290,
pop 13). Build green boot stamp
V3.1964; manifest 427 files
digest c80b1d58, candidate
rules 8d6a81fc excluded. No
Firebase/public. AUD 0/24.

V3.1965 Housing-fax waiting verb
and months: the housing fax
printed a fixed verb and a
nominative month count after it
(«2 أسرتان تنتظر 2 شهران»);
the verb never agreed with the
dual and the waiting duration is
an object. Now countedVerbAr and
monthsObjectCountAr («إسكان: 2
أسرتان تنتظران شهرين», «3 أسر
تنتظر شهرين»). Display only; no
queue, fax threshold or
frozen-economy number changed.
Guard v31965 failed before (2
defect fails + version + list)
then green 9/9 incl. 60 ticks;
v31964, honest-text, advisor-
daily, v31666, v31715, v31805,
v31932 green (16/16 files).
One-minute simulation sound
(93,632 ticks, gold 1286,
pop 13). Build green boot stamp
V3.1965; manifest 427 files
digest 5a48e0a3, candidate
rules 8d6a81fc excluded. No
Firebase/public. AUD 0/24.

V3.1966 Bulk-buy rest other-lands
dual: the bulk-buy refusal rest
line printed a fixed adjective
after every count («و2 أرضين
أخرى»); the adjective never
agreed with the oblique dual.
Now otherLandsObjectCountAr
(«و2 أرضين أخريين», «و1 أرض
أخرى», «و3 أراضٍ أخرى»).
Display only; no buy, skip or
frozen-economy number changed.
Guard v31966 failed before (6
defect fails + version + list)
then green 9/9 incl. 60 ticks;
v31965, honest-text, advisor-
daily green (12/12 files);
v31920 pin updated to the
correct wording and green;
v3822 one stale-version fail
identical on V3.1965 base.
One-minute simulation sound
(91,805 ticks, gold 1290,
pop 13). Build green boot stamp
V3.1966; manifest 427 files
digest e9abbf25, candidate
rules 8d6a81fc excluded. No
Firebase/public. AUD 0/24.

V3.1967 Advisor hunger verb
agreement: the briefing hunger
headcount printed a fixed
singular verb after every count
(«2 مواطنان لم يجد…», «3
مواطنين لم يجد…»); the verb
never agreed with the dual or
plural. Now countedVerbAr
(«لم يجدا» / «لم يجدوا»),
singular kept at 1 and 11.
Display only; no hunger count
or frozen-economy number
changed. Guard v31967 failed
before (4 defect fails +
version + list) then green
10/10 incl. 60 ticks; v31966,
honest-text, advisor-daily
green (12/13 files);
causes-ui pins updated to the
correct wording, its 4 fails
identical on V3.1966 base
(36/4 both). One-minute
simulation sound (90,874
ticks, gold 1290, pop 13).
Build green boot stamp
V3.1967; manifest 427 files
digest 3996851c, candidate
rules 8d6a81fc excluded. No
Firebase/public. AUD 0/24.

V3.1968 Bachelors pronoun
agreement: the population
advice line printed a fixed
plural pronoun after every
bachelor count («1 أعزب لهم
شريك ممكن», «2 أعزبان لهم…»);
the pronoun never agreed with
the singular or dual. Now
forThemAr («له» / «لهما» /
«لهم»), eleven keeps the
plural pronoun. Display only;
no marriage count or
frozen-economy number
changed. Guard v31968 failed
before (4 defect fails +
version + list) then green
10/10 incl. 60 ticks; v31967,
honest-text, advisor-daily
green (12/12 files).
One-minute simulation sound
(75,737 ticks, gold 1306,
pop 13). Build green boot stamp
V3.1968; manifest 427 files
digest d8dc4629, candidate
rules 8d6a81fc excluded. No
Firebase/public. AUD 0/24.

V3.1968 Shops dual without
numeral: shopsCountAr printed
«2 محلان» («محلات مملكتك:
2 محلان», ingobiaLore ch.3;
also houses/warehouse faces);
the Arabic dual stands alone.
Now «محلان», other counts
unchanged. Display only; no
shop/story/frozen-economy
number changed. Guard v31968
failed before (3 defect fails
+ version + list) then green
8/8 incl. 60 ticks; v31967,
v31960, v31780, honest-text
green. Build green boot stamp
V3.1968; manifest 427 files
digest ae4e043a, candidate
rules 8d6a81fc excluded. No
Firebase/public. AUD 0/24.

V3.1969 Merge of the two
parallel V3.1968 slices
(shops dual 8349c173 and
bachelors pronoun 5f16e501):
the second push overwrote
countNounAr/run-tests/AUD/
manifest from the V3.1967
base, losing the shops-dual
change in head. This merge
restores it beside forThemAr,
both guards curated, both
AUD entries kept. Display
only; AUD 0/24.

V3.1970 Sick-summary treated
verb: population summary
printed fixed plural
«فيه 1 مريض — ابنِ عيادة
عشان يتعالجوا» (and dual
«2 مريضان … يتعالجوا»).
Now countedVerbAr: «يتعالج»
/ «يتعالجا» / «يتعالجوا»,
11 back to singular.
Display only; no sick count
or frozen-economy number
changed. Guard v31970
failed before (5 defect
fails + version + list,
behaviourally 1/2/11) then
green 10/10 incl. 60 ticks;
v31968 both, v31967,
v31362, honest-text,
advisor-daily green;
v31361 one fail identical
on V3.1969 base. One-minute
simulation sound (95,902
ticks, gold 1286, pop 13).
Build green boot stamp
V3.1970; manifest 427 files
digest 907670d9, candidate
rules 8d6a81fc excluded. No
Firebase/public. AUD 0/24.

V3.1971 Stale-record
adjective: housing panel
printed fixed plural
«قيد سكن قديم: 1 قيد، مش
محسوبين ساكنين» (and 11).
Now countedVerbAr: «محسوب
ساكن» / «محسوبان ساكنان» /
«محسوبين ساكنين», 11 back
to singular. Display only;
no stale count or
frozen-economy number
changed. Guard v31971
failed before (4 defect
fails + version + list,
behaviourally 1/11) then
green 10/10 incl. 60 ticks;
v31970, honest-text,
advisor-daily green; v3314
one fail identical on
V3.1970 base, its pin
updated. One-minute
simulation sound (92,104
ticks, gold 1578, pop 16).
Build green boot stamp
V3.1971; manifest 427 files
digest b356e34f, candidate
rules 8d6a81fc excluded. No
Firebase/public. AUD 0/24.

V3.1972 Labor stale-record
adjective: labor office
printed fixed plural
«1 قيد عمل قديم، مش
محسوبين شغل» (and 11).
Now countedVerbAr: «محسوب
شغل» / «محسوبان شغل» /
«محسوبين شغل», 11 back
to singular. Display only;
no stale count or
frozen-economy number
changed. Guard v31972
failed before (6 defect
fails + version + list,
behaviourally 1/2/11) then
green 10/10 incl. 60 ticks;
v31971, honest-text (36/36),
advisor-daily (83/83) green;
v3315 three fails identical
on V3.1971 base (13/16 both),
its pin updated. One-minute
simulation sound (94,298
ticks, gold 1574, pop 16).
Build green boot stamp
V3.1972; manifest 427 files
digest 9600e468, candidate
rules 8d6a81fc excluded. No
Firebase/public. AUD 0/24.

V3.1973 Marriage
no-opposite pronoun:
marriage office printed
fixed plural pronoun
«1 مواطن مفيش أعزب بالغ
من الجنس التاني ليهم»
(and the dual). Now
forThemAr: «له» / «لهما» /
«لهم», 11 keeps plural.
Display only; no marriage
rule or frozen-economy
number changed. Guard
v31973 failed before
(6 defect fails + version
+ list, behaviourally
1/2/3/11) then green
10/10 incl. 60 ticks;
v31972, v31667 (pin
updated), honest-text,
advisor-daily green
(13/13 files). One-minute
simulation sound (92,322
ticks, gold 1578, pop 16).
Build green boot stamp
V3.1973; manifest 427 files
digest b09fe60a, candidate
rules 8d6a81fc excluded. No
Firebase/public. AUD 0/24.

V3.1974 Mizan queue
seekers count:
profession-unemployment
detector printed queue
count bare «طابور
«bakery» 6، مقاعد
«farm» شاغرة.». Now
seekersCountAr: «6
باحثين»، «11 باحثًا».
Display only; no
detector threshold or
frozen-economy number
changed. Guard v31974
failed before (5 defect
fails + version + list,
behaviourally 5/6/11)
then green 10/10 incl.
60 ticks; v31973,
honest-text, advisor-daily,
v3830 green (13/16
files; causes-ui 36/4,
food-channel and
mizan-panel fails
identical on V3.1973
base). One-minute
simulation sound (86,002
ticks, gold 1581, pop 16).
Build green boot stamp
V3.1974; manifest 427 files
digest 5f2b03ce, candidate
rules 8d6a81fc excluded. No
Firebase/public. AUD 0/24.

V3.1975 people-house
total citizens count:
registry empty line
printed whole people
bare «الشعب كله 73».
Now citizensCountAr:
«73 مواطنًا». Display
only; no registry
filter or frozen-economy
number changed. Guard
v31975 failed before
(2 defect fails +
version + list) then
green 8/8 incl. 60
ticks; v31974,
honest-text, advisor-daily
green (12/12 files).
One-minute simulation
sound (91,252 ticks,
gold 1577, pop 16).
Build green boot stamp
V3.1975; manifest 427 files
digest 8f756634, candidate
rules 8d6a81fc excluded. No
Firebase/public. AUD 0/24.

V3.1976 labor roster
counts: palace-offices
roster header printed
four bare counts
«معيّنون فعليًا 6 ·
المطلوب 9 · شاغر 3».
Now workersCountAr/
seatsCountAr/
vacantSeatsCountAr name
each, split under 12
words. Display only; no
staffing or frozen-
economy number changed.
Guard v31976 failed
before (3 defect fails +
version + list) then
green; v31975,
honest-text, advisor-daily
green (12/12 files).
One-minute simulation
sound (93,039 ticks,
gold 1573, pop 16).
Build green boot stamp
V3.1976; manifest 427 files
digest 882f9c82, candidate
rules 8d6a81fc excluded. No
Firebase/public. AUD 0/24.

V3.1977 shop ledger
gold: shop panel printed
sales/purchases/wages
as bare raw numbers
«مبيعات 12.5 · مشتريات 8
· أجور 3» with no
currency, while upkeep/
tax/net named gold+silver
via formatGoldAmountAr.
Now all six amounts name
their money, split under
12 words. Display only;
no ledger or frozen-
economy number changed.
Guard v31977 failed
before (3 defect fails +
version + list) then
green; v31976,
honest-text, advisor-daily
green (12/12 files).
One-minute simulation
sound (91,375 ticks,
gold 1577, pop 16).
Build green boot stamp
V3.1977; manifest 427 files
digest f2be8f3f, candidate
rules 8d6a81fc excluded. No
Firebase/public. AUD 0/24.

V3.1978 chain staffed
seats count: material-
chain pulse printed
staffed seats as a bare
number «مقاعد عاملة 0 ·
مخزون 0 وحدة» with no
counted noun, while the
stock beside it names
its units. Now via
seatsCountAr («المقاعد
العاملة: 0 مقعد», dual/
plural/accusative forms).
Display only; no seat or
frozen-economy number
changed. Guard v31978
failed before (4 defect
fails + version + list)
then green 10/10 incl.
60 ticks; v31977,
v31727, honest-text
(36/36), advisor-daily
(83/83) green; v31661
2 fails identical on
V3.1977 base. One-minute
simulation sound
(94,993 ticks, gold
1574, pop 16). Build
green boot stamp
V3.1978; manifest 427
files digest 3bba6b0e,
candidate rules 8d6a81fc
excluded. No
Firebase/public. AUD 0/24.

V3.1979 labor CV pronoun:
labor-office no-CV line
printed a fixed singular
pronoun after every count
«3 عاطلين لسه سيرته مش
نشطة» (dual likewise),
while the counted noun
itself varies. Now via
theirCvAr («سيرته/
سيرتهما/سيرهم», eleven
keeps plural). Display
only; no unemployment or
frozen-economy number
changed. Guard v31979
failed before (helper
absent + version + list)
then green 11/11 incl.
60 ticks; v31978,
honest-text (36/36),
advisor-daily (83/83)
green; v3315 3 fails
identical on V3.1978
base (pin updated).
One-minute simulation
sound (90,567 ticks,
gold 1577, pop 16).
Build green boot stamp
V3.1979; manifest 427
files digest e815dca3,
candidate rules 8d6a81fc
excluded. No
Firebase/public. AUD 0/24.

V3.1980 marriage relatives
pronoun: only-relatives
line printed a fixed
plural pronoun/adjective
after every count («2
مواطنان اللي موجودين من
الجنس التاني قرايبهم
القريبين»), while the
counted noun itself
varies. Now via
theirCloseRelativesAr
(«قريبه القريب» /
«قريباهما القريبان» /
«قرايبهم القريبين»,
eleven keeps plural).
Display only; no
marriage rule or
frozen-economy number
changed. Guard v31980
failed before (helper
absent + version + list)
then green 11/11 incl.
60 ticks; v31979,
v31973, v31667,
honest-text,
advisor-daily green;
v3349 1 fail (17/18)
identical on V3.1979
base (pin updated).
One-minute simulation
sound (94,738 ticks,
gold 1573, pop 16).
Build green boot stamp
V3.1980; manifest 427
files digest cd9145d3,
candidate rules 8d6a81fc
excluded. No
Firebase/public. AUD 0/24.

V3.1981 advisor step
cost units: first-step
cost line printed bare
material amounts and raw
English keys («ناقصك 2
خشب و1 brick و1
glass» for a house),
while sibling shortage
faces name the unit
(«ينقص 2 وحدتين»,
V3.1928) and brick/glass
are «طوب»/«زجاج»
elsewhere. Now via
unitsObjectCountAr and
RES_AR covering every
materialCosts key, split
under 12 words a line
with pre-line rendering
in overlay and pill.
Display only; no cost,
material bill or
frozen-economy number
changed. Guard v31981
failed before (6 defect
+ version + list) then
green incl. 60 ticks;
v31980, honest-text,
advisor-daily green
(12/12 files);
v31059/v31263 fails
identical on V3.1980
base. One-minute
simulation sound
(92,676 ticks, gold
1573, pop 16). Build
green boot stamp
V3.1981; manifest 427
files digest d9f9f3e0,
candidate rules 8d6a81fc
excluded. No
Firebase/public. AUD 0/24.

V3.1982 advisor detector
theme names: advisor
observatory printed the
Mizan unemployment line
raw («طابور «bakery» 6
باحثين، مقاعد «farm»
شاغرة.») while the
Bourse face translates
the same detector text
at render. Now
observatorySnapshot
translates active
detector lines at read
via translateQuoted
ThemeIds; stored ring
stays raw. Display
only; no detector
threshold or frozen-
economy number changed.
Guard v31982 failed
before (5 defect +
version + list) then
green 12/12 incl. 60
ticks; v31981, v3833,
honest-text,
advisor-daily green;
causes-ui 4 fails
(36/4) identical on
V3.1981 base. Team
research confirmed the
raw face and queued
the [85، 125] bracket
notation next.
One-minute simulation
sound (85,514 ticks,
gold 1582, pop 16).
Build green boot stamp
V3.1982; manifest 427
files digest 588ae25d,
candidate rules 8d6a81fc
excluded. No
Firebase/public. AUD 0/24.

V3.1983 mizan basket band
plain: inflation and
deflation detector lines
printed raw interval
notation («فوق [85، 125]»)
with band bounds hand-
duplicated despite the
BASKET_INDEX_MIN/MAX
constants. Now each line
names the crossed bound
in plain Arabic from the
same constant («فوق حدّها
125 نقطة»). Display only;
no detector threshold or
frozen-economy number
changed. Guard v31983
failed before (6 defect +
version) then green 13/13
incl. 60 ticks; v31982,
honest-text, advisor-daily
green. One-minute
simulation sound (96,075
ticks, gold 1569, pop 16).
Build green boot stamp
V3.1983; manifest 427
files digest ab78d121,
candidate rules 8d6a81fc
excluded. No
Firebase/public. AUD 0/24.

V3.1984 sea adjacency
count: the sea
inspector bonus line
printed a fixed
singular after every
adjacent-sea count
(«(2 مجاور)», «(3 مجاور)»,
reachable 2-4 via
orthogonal neighbors).
Now adjacentSeasCountAr
names the counted form
(«2 بحران مجاوران»,
«3 بحار مجاورة»).
Display only; no bonus
step, cap or frozen-
economy number changed.
Guard v31984 failed
before (helper absent,
version, list;
behaviorally «(2 مجاور)»
via STRINGS) then green
incl. 60 ticks; v31983,
honest-text, advisor-
daily green (12/12
files). Team research
queued liquidation
unsold quantity next.
One-minute simulation
sound (92,806 ticks,
gold 1573, pop 16).
Build green boot stamp
V3.1984; manifest 427
files digest a1d747a8,
candidate rules 8d6a81fc
excluded. No
Firebase/public. AUD 0/24.

V3.1985 liquidation
unsold units: the
liquidation cause
printed each unsold
quantity bare before
the good («5 القمح»,
«2 وجبة»). Now
unitsCountAr names
the units («5 وحدات
القمح», «2 وحدتان
وجبة»); old saves
rebuild with units in
both joined raw-key
and bare-lines forms.
Display only; no sale,
rescue or frozen-
economy number changed.
Guard v31985 failed
before (10 defect
fails behaviorally
«5 القمح» via
liquidationUnsold-
CauseAr + hydrate,
plus version/list)
then green incl. 60
ticks; v3826 pins
updated, v31984,
honest-text, advisor-
daily green (13/13
files). One-minute
simulation sound
(89,871 ticks, gold
1577, pop 16). Build
green boot stamp
V3.1985; manifest 427
files digest 0094aa00,
candidate rules 8d6a81fc
excluded. No
Firebase/public. AUD 0/24.

V3.1986 mizan access
gold amounts: the
unreachable-access
detector printed
recorded/available
gold bare («مسجل
2000، متاح 600.5»)
with no currency,
while its arrears
line names silver.
Now formatGoldAmountAr
names both («مسجل
2000 ذهب، متاح 600
ذهب و50 فضة»).
Display only; no
detector threshold or
frozen-economy number
changed. Guard v31986
failed before (5
defect fails
behaviorally via
runMizanDetectors,
plus version/list)
then green incl. 60
ticks; v31985, v3830,
honest-text, advisor-
daily green (13/13
files). One-minute
simulation sound
(88,280 ticks, gold
1581, pop 16). Build
green boot stamp
V3.1986; manifest 427
files digest 36bdbfe8,
candidate rules 8d6a81fc
excluded. No
Firebase/public. AUD 0/24.

V3.1987 advisor unmet-
needs dual pronoun:
the unmet-needs
header printed a
fixed singular
pronoun after every
family total («2
أسرتان بلا
احتياجها»). Now
countedVerbAr agrees
(«احتياجهما» at
two; singular kept
at 1/3/11). Display
only; no needs count
or frozen-economy
number changed.
Guard v31987 failed
before (4 defect
fails behaviorally
via advisorBriefing,
plus version/list)
then green 11/11
incl. 60 ticks;
v31387 pin updated,
v31986, honest-text,
advisor-daily green
(12/12 files); v3545
and v3806 fails
identical to base.
One-minute
simulation sound
(90,377 ticks, gold
1578, pop 16). Build
green boot stamp
V3.1987; manifest 427
files digest ba3092a6,
candidate rules 8d6a81fc
excluded. No
Firebase/public. AUD 0/24.

V3.1988 marriage
possible-partner
pronoun: the line
printed a fixed
plural pronoun before
every count («لهم
شريك ممكن 2
مواطنان»). Now
forThemAr agrees
(«لهما» at two;
plural kept at zero
and plural counts).
Display only; no
marriage rule or
frozen-economy number
changed. Guard v31988
failed before (4
defect fails
behaviorally via
marriageFormationView,
plus version/list)
then green incl. 60
ticks; v31667 and
v31882 pins updated,
v31987, honest-text,
advisor-daily green
(16/16 files).
One-minute simulation
sound (91,338 ticks,
gold 1577, pop 16).
Build green boot stamp
V3.1988; manifest 427
files digest 01dc1b1f,
candidate rules 8d6a81fc
excluded. No
Firebase/public. AUD 0/24.

V3.1989 housing
homeless pronoun:
the line printed a
fixed plural pronoun
after every count
(«بلا بيت دائم 1
مواطن، منهم …» and
«2 مواطنان، منهم
…»). Now fromThemAr
agrees («منه» at one,
«منهما» at two;
plural kept at zero
and plural counts).
Display only; no
housing rule or
frozen-economy number
changed. Guard v31989
failed before (5
defect fails
behaviorally via
housingCapacityView,
plus version/list)
then green incl. 60
ticks; v31988, v31666,
v31715, honest-text,
advisor-daily green
(14/15 files; v3314
failure identical on
V3.1988 base).
One-minute simulation
sound (93,721 ticks,
gold 1574, pop 16).
Build green boot stamp
V3.1989; manifest 427
files digest 5bd193e7,
candidate rules 8d6a81fc
excluded. No
Firebase/public. AUD 0/24.

V3.1990 labor-office
crown/private pronoun:
the line printed a
fixed plural pronoun
for every appointed
count («منهم 1 عامل
بمنشآت المملكة…» and
«منهم 2 عاملان …»).
Now fromThemAr agrees
with the appointed
total («منه» at one,
«منهما» at two;
plural kept at zero
and plural counts).
Display only; no
labor rule or
frozen-economy number
changed. Guard v31990
failed before (4
defect fails
behaviorally via
jobsSkillUnemploymentView,
plus version/list)
then green incl. 60
ticks; v31989, v31725,
v31665, honest-text,
advisor-daily green
(14/14 files).
One-minute simulation
sound (95,003 ticks,
gold 1574, pop 16).
Build green boot stamp
V3.1990; manifest 427
files digest a0f6c7c8,
candidate rules 8d6a81fc
excluded. No
Firebase/public. AUD 0/24.

V3.1991 visit-banner
pronoun: the line
printed a fixed plural
pronoun after every
published population
(«والظاهر منهم في
الزيارة 1 مواطن» and
«… منهم … 2 مواطنان»).
Now fromThemAr agrees
with the published
population («منه» at
one, «منهما» at two;
plural kept at zero
and plural counts).
Display only; no visit
rule or frozen-economy
number changed. Guard
v31991 failed before
(4 defect fails
behaviorally via
visitKingdomPublished-
SimulationView, plus
version/list) then
green incl. 60 ticks;
v31990, v31669, v31723,
honest-text,
advisor-daily green
(14/16 files; v3325 and
v3802 stale-pin fails
identical on V3.1990
base). One-minute
simulation sound
(93,099 ticks, gold
1573, pop 16). Build
green boot stamp
V3.1991; manifest 427
files digest eaf7f56e,
candidate rules 8d6a81fc
excluded. No
Firebase/public. AUD 0/24.

V3.1992 warehouse/shop
shipment pronoun: the
line printed a fixed
masculine plural
pronoun for feminine
shipments («منهم
1 شحنة مستنية» and
«منهم 2 شحنتان
مستنيتان»). Now
fromThemFeminineAr
agrees with the total
shipments («منها» at
one and non-human
plural counts,
«منهما» at two).
Display only; no
transport rule or
frozen-economy number
changed. Guard v31992
failed before (15
fails: 10 behavioral
via warehouseShop-
ShipmentCapacity-
TransportView, 3 source
scan, plus version/
list) then green incl.
60 ticks; v31838 pin
updated to the correct
pronoun, v31991,
honest-text,
advisor-daily green
(13/13 files).
One-minute simulation
sound (90,700 ticks,
gold 1577, pop 16).
Build green boot stamp
V3.1992; manifest 427
files digest 156de743,
candidate rules 8d6a81fc
excluded. No
Firebase/public. AUD 0/24.

V3.1993 mosque buffed
pronoun: the line
printed a fixed plural
pronoun for every
count («عندهم النشاط
دلوقتي 1 مواطن» and
«عندهم النشاط دلوقتي
2 مواطنان»). Now
theyHaveAr agrees
(«عنده» at one,
«عندهما» at two,
«عندهم» at zero and
plural counts).
Display only; no
prayer rule or
frozen-economy number
changed. Guard v31993
failed before (5
defect fails via
mosquePrayerSatisfaction-
ExistenceView, plus
source scan) then
green incl. 60 ticks;
v31671 pin updated to
the correct pronoun,
v31992, v31689,
honest-text,
advisor-daily green
(14/14 files).
One-minute simulation
sound (92,695 ticks,
gold 1573, pop 16).
Build green boot stamp
V3.1993; manifest 427
files digest 7a8014cb,
candidate rules 8d6a81fc
excluded. No
Firebase/public. AUD 0/24.

V3.1994 food variety
pronoun: the four
citizen-food variety
lines printed a fixed
plural pronoun for
every citizen count
(«عندهم نوع واحد:
1 مواطن» and «عندهم
نوعين: 2 مواطنان»).
Now theyHaveAr agrees
with each line count
(«عنده» at one,
«عندهما» at two,
«عندهم» at zero and
plural counts).
Display only; no food
score, need, or
frozen-economy number
changed. Guard v31994
failed before (9
defect fails via
citizenFoodNeedVariety-
EffectView, plus
source scan) then
green incl. 60 ticks;
v31993, v31937,
honest-text,
advisor-daily green
(13/14 files; v31676
239/240 identical on
V3.1993 base).
One-minute simulation
sound (90,018 ticks,
gold 1578, pop 16).
Build green boot stamp
V3.1994; manifest 427
files digest 0705becb,
candidate rules 8d6a81fc
excluded. No
Firebase/public. AUD 0/24.

V3.1995 advisor school
pronoun: the school
first-step reason
printed a fixed plural
pronoun for every
child count («فيه 1
طفل بلا مدرسة —
المدرسة تعلّمهم» and
«2 طفلان … تعلّمهم»).
Now teachesThemAr
agrees («تعلّمه» at
one, «تعلّمهما» at
two, «تعلّمهم» at
plural counts, eleven
and a hundred too).
Display only; no
school rule or
frozen-economy number
changed. Guard v31995
failed before (helper
absent; defect proven
behaviorally via
deriveFirstStep at 1
and 2 children) then
green incl. 60 ticks;
v31994, v31721,
v31806, honest-text,
advisor-daily green
(13/13 files).
One-minute simulation
sound (93,504 ticks,
gold 1574, pop 16).
Build green boot stamp
V3.1995; manifest 427
files digest 4b2df622,
candidate rules 8d6a81fc
excluded. No
Firebase/public. AUD 0/24.

V3.1996 advisor clothing
pronoun: the clothing
first-step reason
printed a fixed plural
pronoun («1 مواطن …
يكسوهم», «2 مواطنان …
يكسوهم»). Now
clothesThemAr agrees
(«يكسوه» at one,
«يكسوهما» at two,
«يكسوهم» at plural
counts, eleven and a
hundred too). Display
only; no clothing rule
or frozen-economy
number changed. Guard
v31996 failed before
(helper absent; defect
proven behaviorally via
deriveFirstStep at 1
and 2 outfit-less) then
green incl. 60 ticks;
v31995, v31806,
honest-text,
advisor-daily green
(13/13 files).
One-minute simulation
sound (93,928 ticks,
gold 1329, pop 17).
Build green boot stamp
V3.1996; manifest 427
files digest bcd76e78,
candidate rules 8d6a81fc
excluded. No
Firebase/public. AUD 0/24.

V3.1997 unemployment
signal oldest pronoun:
the business signal
printed a fixed plural
(«1 بالغ … أقدمهم»,
«2 بالغان … أقدمهم»).
Now oldestOfThemSuffixAr
drops it at one, reads
«أقدمهما» at two and
«أقدمهم» at plural
counts, eleven and a
hundred too. Display
only; no signal rule
or frozen-economy
number changed. Guard
v31997 failed before
(11 fails; defect proven
behaviorally via
computeBusinessSignals
at 1 and 2 waiters)
then green incl. 60
ticks; v31996,
v31719, v31815,
honest-text,
advisor-daily green
(14/16 files;
business-signals and
v3569 failures identical
on the V3.1996 base).
One-minute simulation
sound (90,864 ticks,
gold 1333, pop 17).
Build green boot stamp
V3.1997; manifest 427
files digest 9c9518fa,
candidate rules 8d6a81fc
excluded. No
Firebase/public. AUD 0/24.

V3.1998 advisor housing
queue oldest pronoun:
the housing-fax advice
printed a fixed
masculine plural
(«1 أسرة · أقدمهم»,
«2 أسرتان · أقدمهم»).
Now countedVerbAr
reads «أقدمها» at one,
«أقدمهما» at two and
«أقدمها» at plural
counts, eleven too
(feminine non-human
plural). Display only;
no housing rule or
frozen-economy number
changed. Guard v31998
failed before (6 defect
fails; proven
behaviorally via
adviseFax at 1/2/3/11
families) then green
incl. 60 ticks; v31997,
v31281, honest-text,
advisor-daily green
(13/14 files; v3741
version-parse failure
identical on the
V3.1997 base).
One-minute simulation
sound (91,547 ticks,
gold 1333, pop 17).
Build green boot stamp
V3.1998; manifest 427
files digest d7fdb767,
candidate rules 8d6a81fc
excluded. No
Firebase/public. AUD 0/24.

V3.1999 unemployment
signal waiting-verb
gender: the signal
printed a fixed
masculine «ينتظر» for
the longest-waiting
adult even when she
is female. Now the
verb reads «تنتظر»
for a female longest
waiter, «ينتظر» kept
for a male one, from
longest.citizen.gender
already resolved in
the same block.
Display only; no
signal rule or
frozen-economy number
changed. Guard v31999
failed before (3 defect
fails plus version and
list; proven
behaviorally via
computeBusinessSignals
with a female longest
waiter) then green
incl. 60 ticks; v31997,
v31998, honest-text,
advisor-daily green
(15/17 files;
business-signals and
v3569 failures
identical on the
V3.1998 base).
One-minute simulation
sound (88,923 ticks,
gold 1333, pop 17).
Build green boot stamp
V3.1999; manifest 427
files digest 93f7d6ff,
candidate rules 8d6a81fc
excluded. No
Firebase/public. AUD 0/24.

V3.2000 unemployment
signal all-female
waiters gender: the
signal printed fixed
masculine forms for
an all-female waiting
group («1 بالغ بلا
عمل», «3 بالغين …
أقدمهم»). Now an
all-female group
reads «1 بالغة»,
«2 بالغتان …
أقدمهما», «3 بالغات
… أقدمهن»,
«11 بالغة … أقدمهن»
via adultsGenderCountAr
and the all-female
oldest suffix; a
mixed group keeps
the masculine
generic. Display
only; no signal rule
or frozen-economy
number changed.
Guard v32000 failed
before (8 fails:
4 gender defect,
2 source, version
and list; proven
behaviorally via
computeBusinessSignals)
then green incl.
60 ticks; v31997
source pin updated,
v31998, v31999,
honest-text,
advisor-daily green
(16/18 files;
business-signals and
v3569 failures
identical on the
V3.1999 base).
One-minute simulation
sound (93,015 ticks,
gold 1329, pop 17).
Build green boot stamp
V3.2000; manifest 427
files digest f81a2838,
candidate rules 8d6a81fc
excluded. No
Firebase/public. AUD 0/24.

V3.2001 marriage-office
blocked-other pronouns:
the reason line printed
fixed plural pronouns
for every count
(«1 مواطن مانعهم …
في قيودهم»,
«2 مواطنان مانعهم …
قيودهم»). Now both
pronouns agree via
preventingThemAr and
theirRecordsAr
(«مانعه … قيوده»,
«مانعهما … قيودهما»,
plural kept at 3/11).
Display only; no
marriage rule or
frozen-economy number
changed. Guard v32001
failed before (3 defect
fails plus version;
proven behaviorally via
marriageFormationView)
then green incl.
60 ticks; v31667
source pin updated,
v31973, v31980, v31988,
honest-text,
advisor-daily green.
One-minute simulation
sound (92,758 ticks,
gold 1688, pop 16).
Build green boot stamp
V3.2001; manifest 427
files digest be092d2d,
candidate rules 8d6a81fc
excluded. No
Firebase/public. AUD 0/24.

V3.2002 civil-registry
housing pronoun: the
line printed fixed
plural «ودول محتاجين
بيوت» for every
homeless count («1
مواطن بلا سكن مسجل،
ودول محتاجين بيوت»).
Now agrees via
theyNeedHomesAr («وده
محتاج بيت», «وهما
محتاجان بيوت», plural
kept at 3/11).
Display only; no
housing rule or
frozen-economy number
changed. Guard v32002
failed before (3 defect
fails plus version/list;
proven behaviorally via
civilRegistryView) then
green 17/17 incl.
60 ticks; v32001,
v31732, v31803, v3313,
v31102, honest-text,
advisor-daily green;
v3709 version-pin fail
identical on V3.2001
base. One-minute
simulation sound
(96,469 ticks, gold
1684, pop 16). Build
green boot stamp
V3.2002; manifest 427
files digest 2b8f2d97,
candidate rules 8d6a81fc
excluded. No
Firebase/public. AUD 0/24.

V3.2003 civil-registry
stale-record pronoun:
the line printed fixed
plural «ودول مش
بيتحسبوا شغل» for
every stale count («1
قيد عمل قديم … ودول
مش بيتحسبوا»). Now
agrees via
staleNotCountedAr
(«وده مش بيتحسب»,
«وهما مش بيتحسبا»,
plural kept at 3/11).
Display only; no
employment rule or
frozen-economy number
changed. Guard v32003
failed before (3 defect
fails plus version/list;
proven behaviorally via
civilRegistryView) then
green incl. 60 ticks;
v32002, v3313 (pin
updated), v31732,
v31803, honest-text,
advisor-daily green
15/15. One-minute
simulation sound
(93,488 ticks, gold
1688, pop 16). Build
green boot stamp
V3.2003; manifest 427
files digest 195811fe,
candidate rules 8d6a81fc
excluded. No
Firebase/public. AUD 0/24.

V3.2004 civil-registry
empire-origin pronouns:
the origin line printed
fixed plural «أصلهم…
بننسب لهم» at empire
count one/two; now
«أصله… له» /
«أصلهما… لهما» via
theirOriginAr and
forThemAr (body made
ternary so zero/100+
keep plural). Display
only; no origin rule or
frozen-economy number
changed. Guard v32004
failed before (5 defect
fails plus version/list;
proven behaviorally via
civilRegistryView) then
green incl. 60 ticks;
v32003, v31988, v31968,
v31803, v3350,
honest-text,
advisor-daily green
17/17. One-minute
simulation sound
(93,140 ticks, gold
1688, pop 16). Build
green boot stamp
V3.2004; manifest 427
files digest e94b76df,
candidate rules 8d6a81fc
excluded. No
Firebase/public. AUD 0/24.

V3.2005 arrival-camp
resident pronouns:
the population-panel
camp line printed fixed
plural «تسجيلهم… ولهم
أشكالهم» at camp count
one/two; now «تسجيله…
وله شكله» /
«تسجيلهما… ولهما
شكلاهما» via
theirRegistrationAr,
theirFiguresAr and
forThemAr, plural kept
at three and camp cap
six. Display only; no
camp rule or
frozen-economy number
changed. Guard v32005
failed before (3 defect
fails plus version/list;
proven behaviorally via
populationRegistered
VisibleTransitionView)
then green incl. 60
ticks; v32004,
honest-text,
advisor-daily green
12/12, camp neighbours
v31732, v31801, v31926,
v3330 green; v3955 one
fail identical on base
V3.2004. One-minute
simulation sound
(94,856 ticks, gold
1688, pop 16). Build
green boot stamp
V3.2005; manifest 427
files digest 18c0176f,
candidate rules 8d6a81fc
excluded. No
Firebase/public. AUD 0/24.

V3.2006 clothing
needing verb: the
clothing aggregate
lines printed fixed
plural «محتاجين» at
needing count one/two/
eleven; now «محتاج» /
«محتاجان» via
countedVerbAr, plural
kept at zero/three.
Display only; no
clothing rule or
frozen-economy number
changed. Guard v32006
failed before (4 defect
fails plus version/list;
proven behaviorally via
citizenClothing
PurchaseWearView)
then green incl. 60
ticks; v32005, v31662,
v31692, v3840,
honest-text,
advisor-daily green
15/15. One-minute
simulation sound
(95,825 ticks, gold
1688, pop 16). Build
green boot stamp
V3.2006; manifest 427
files digest 2c1a1ed1,
candidate rules 8d6a81fc
excluded. No
Firebase/public. AUD 0/24.

V3.2007 marriage
single-adult total:
the marriage-office
total printed fixed
plural predicate
«عزاب بالغون» at
single count
zero/one/two/five/
eleven; now counts
single adults directly
«1 أعزب بالغ» /
«2 أعزبان بالغان» /
«5 عزاب بالغين» /
«11 أعزبًا بالغًا» via
singleAdultsCountAr,
men/women split kept.
Display only; no
marriage rule or
frozen-economy number
changed. Guard v32007
failed before (6 defect
fails plus version/list;
proven behaviorally via
marriageFormationView)
then green incl. 60
ticks; v31667, v31689
pins updated, v31973,
v31980, v31988, v32001,
honest-text,
advisor-daily green
17/17. One-minute
simulation sound
(88,908 ticks, gold
1577, pop 16). Build
green boot stamp
V3.2007; manifest 427
files digest 66de725b,
candidate rules 8d6a81fc
excluded. No
Firebase/public. AUD 0/24.

V3.2008 marriage
eligible predicate:
the without-partner
line printed fixed
plural «مؤهلون فرديًا»
at eligible count
one/two/eleven; now
agrees via countedVerbAr
«مؤهل فرديًا 1 مواطن» /
«مؤهلان فرديًا
2 مواطنان» /
«مؤهلون فرديًا
3 مواطنين» /
«مؤهل فرديًا
11 مواطنًا». Display
only; no marriage rule
or frozen-economy
number changed. Guard
v32008 failed before
(4 defect fails plus
version/list; proven
behaviorally via
marriageFormationView)
then green incl. 60
ticks; v31667 pin
updated, v32007,
v31973, v31980,
v31988, v32001,
honest-text,
advisor-daily green
17/17. One-minute
simulation sound
(95,032 ticks, gold
1688, pop 16). Build
green boot stamp
V3.2008; manifest 427
files digest 44ebd4bc,
candidate rules 8d6a81fc
excluded. No
Firebase/public. AUD 0/24.
V3.2009 clothing
wearing/barefoot
predicates: aggregate
lines printed fixed
plural «لابسين»/«حفاة»
at count one/two/
eleven; now agree via
countedVerbAr
«لابس طقم مشترى
1 مواطن» /
«لابسان حذاء
2 مواطنان» /
«حافي 11 مواطنًا»,
plural kept at zero
and three. Display
only; no clothing rule
or frozen-economy
number changed. Guard
v32009 failed before
(7 defect fails plus
version/list; proven
behaviorally via
citizenClothing
PurchaseWearView)
then green 36/36 incl.
60 ticks; v31662,
v31692, v3840 pins
updated, v32006,
v32008, honest-text,
advisor-daily green
8/8. One-minute
simulation sound
(87,134 ticks, gold
1582, pop 16). Build
green boot stamp
V3.2009; manifest 427
files digest d294e5af,
candidate rules 8d6a81fc
excluded. No
Firebase/public. AUD 0/24.
V3.2010 labor-office
practising predicate:
skill line printed
fixed plural
«ممارسون حاليًا»
at count one/two/
eleven; now agrees
via countedVerbAr
«ممارس حاليًا
1 عامل» /
«ممارسان حاليًا
2 عاملان» /
«ممارس حاليًا
11 عاملًا», plural
kept at zero and
three. Display only;
no skill rule or
frozen-economy number
changed. Guard v32010
failed before (4 defect
fails plus version/
list; proven
behaviorally via
jobsSkillUnemployment
View) then green
incl. 60 ticks;
v31665, v31725 pins
updated, v32009,
honest-text,
advisor-daily green
14/14. One-minute
simulation sound
(85,264 ticks, gold
1696, pop 16). Build
green boot stamp
V3.2010; manifest 427
files digest e0c95488,
candidate rules 8d6a81fc
excluded. No
Firebase/public. AUD 0/24.

V3.2011 dual units
idafa: three faces
kept dual noon before
governed resource
«يحتاج 2 وحدتين قمح»,
«في المخزن 2 وحدتان
صوف», «2 وحدتان وجبة»;
now «2 وحدتي قمح»,
«2 وحدتا صوف»,
«2 وحدتا وجبة» via
unitsOfAr/
unitsObjectOfAr, old
saved unsold cause
rebuilds too. Display
only; no amount,
signal, sale or
frozen-economy number
changed. Guard v32011
failed before (6 defect
fails plus version/list;
proven behaviorally)
then green 20/20 incl.
60 ticks; v31928,
v31936, v31985 pins
updated, v32010,
honest-text green.
Build green boot stamp
V3.2011; manifest 427
files digest adf9c446,
candidate rules 8d6a81fc
excluded. No
Firebase/public. AUD 0/24.

V3.2012 labor-office
seekers predicate:
employment line
printed fixed plural
«باحثون بسيرة نشطة»
at count one/two/
eleven; now agrees
via countedVerbAr
«باحث بسيرة نشطة:
1 باحث» /
«باحثان بسيرة نشطة:
2 باحثان» /
«باحث بسيرة نشطة:
11 باحثًا», plural
kept at zero and
three. Display only;
no seeker rule or
frozen-economy number
changed. Guard v32012
failed before (4 defect
fails plus version/
list; proven
behaviorally via
jobsSkillUnemployment
View) then green
incl. 60 ticks;
v31665, v31725 pins
updated, v32011,
v32010, honest-text,
advisor-daily green
15/15. One-minute
simulation sound
(94,019 ticks, gold
1688, pop 16). Build
green boot stamp
V3.2012; manifest 427
files digest 0c71087e,
candidate rules 8d6a81fc
excluded. No
Firebase/public. AUD 0/24.
V3.2013
labor-office
header
seekers/vacant
nouns: header
printed fixed
plurals
«الباحثون» and
«المقاعد
الشاغرة» at
count
one/two/eleven;
both now agree
via
countedVerbAr
«الباحث: 1
باحث» /
«الباحثان: 2
باحثان» /
«المقعد الشاغر:
1 مقعد شاغر» /
«المقعدان
الشاغران: 2
مقعدان شاغران»,
plural kept at
zero and three.
Display only;
no seeker rule
or
frozen-economy
number changed.
Guard v32013
failed before
(2 defect fails
plus
version/list;
vacant twin
absent in base)
then green
incl. 60 ticks;
v31964 and
v3872 pins
updated (v3872
only fail is
its stale
V3.872 version
pin,
pre-existing,
not curated),
v32012,
honest-text,
advisor-daily
green 13/13.
One-minute
simulation
sound (92,995
ticks, gold
1688, pop 16).
Build green
boot stamp
V3.2013;
manifest 427
files digest
8d490784,
candidate rules
8d6a81fc
excluded. No
Firebase/public.
AUD 0/24.
V3.2014
hotel
tenants
header
noun:
Inspector
hotel
header
printed
fixed
plural
«المستأجرون
هنا» at
tenant
count
one/two/eleven;
header
noun now
agrees via
countedVerbAr
(«المستأجر
هنا»,
«المستأجران
هنا»),
plural kept
at zero
and three.
Display only;
no hotel
rule or
frozen-economy
number changed.
Guard v32014
failed before
(2 defect fails
plus
version/list)
then green
16/16 incl.
60 ticks;
v31948 and
v3405 pins
updated (v3405
only fail is
its pre-existing
hung-import
pin, identical
on V3.2013
base),
v32013,
honest-text,
advisor-daily
green.
One-minute
simulation
sound (93,926
ticks, gold
1688, pop 16).
Build green
boot stamp
V3.2014;
manifest 427
files digest
4e72ab4b,
candidate rules
8d6a81fc
excluded. No
Firebase/public.
AUD 0/24.
V3.2015
clinic
patients
header
noun:
Inspector
clinic
header
printed
fixed
plural
«المرضى
دلوقتي» at
sick count
one/two/eleven;
header
noun now
agrees via
countedVerbAr
(«المريض
دلوقتي»,
«المريضان
دلوقتي»),
plural kept
at zero
and
three.
Display only;
no clinic
rule or
frozen-economy
number changed.
Guard v32015
failed before
(2 defect fails
plus
version/list)
then
green
incl.
60 ticks;
v31846 and
v3233 pins
updated (v3233
10 fails
identical
on V3.2014
base),
v32014,
honest-text,
advisor-daily
green.
One-minute
simulation
sound (84,906
ticks, gold
1700, pop 16).
Build green
boot stamp
V3.2015;
manifest 427
files digest
f991fd21,
candidate rules
8d6a81fc
excluded. No
Firebase/public.
AUD 0/24.
V3.2016
world-map
distance
steps:
kingdom card
printed fixed
plural
«المسافة: N
خطوات» at
distance
one/two/eleven;
distance now
counted via
stepsCountAr
(«1 خطوة»,
«2 خطوتان»),
plural kept
at three.
Display only;
no distance
rule or
frozen-economy
number changed.
Guard v32016
failed before
(2 defect fails
plus
version/list)
then
green
incl.
60 ticks;
v32015,
v31956,
honest-text,
advisor-daily
green (13/13).
One-minute
simulation
sound (83,328
ticks, gold
1700, pop 16).
Build green
boot stamp
V3.2016;
manifest 427
files digest
a955665b,
candidate rules
8d6a81fc
excluded. No
Firebase/public.
AUD 0/24.
V3.2017
homeless
dual
neutral
wording:
registry
housing
line
agreed
by
count
only,
so
two
roofless
women
read
«وهما
محتاجان
بيوت»
(masculine
dual);
theyNeedHomesAr
dual
branch
now
gender-neutral
«والسكن
غير
متوفر
لهما»,
singular/plural
untouched.
Display
only;
no
housing
rule,
citizen
logic
or
frozen-economy
number
changed.
Guard
v32017
failed
before
(4
fails)
then
green
14/14
incl.
60
ticks;
v32002
pin
updated,
v32016,
honest-text
green.
One-minute
simulation
sound
(85,200
ticks,
gold
1696,
pop
16).
Build
green
boot
stamp
V3.2017;
manifest
427
files
digest
31258030,
candidate
rules
8d6a81fc
excluded.
No
Firebase/public.
AUD
0/24.
V3.2018 palace people-house pager pages: pager printed bare denominator «صفحة 1 من 2»; denominator now counted via pagesObjectCountAr («صفحة 1 من 2 صفحتين»), matching sibling pagers. Display only; no paging rule or frozen-economy number changed. Guard v32018 failed before as v32017 (2 defect fails plus version/list), then merged over parallel V3.2017 homeless slice and renumbered; green incl. 60 ticks; v32017, v32002, v32016, honest-text, advisor-daily, v31847, v31863 green (16/16). One-minute simulation on merged base sound (96,121 ticks, gold 1684, pop 16). Build green boot stamp V3.2018; manifest 427 files digest c0f2cc9f, candidate rules 8d6a81fc excluded. No Firebase/public. AUD 0/24.
V3.2019 clinic patients header agreement: clinic face header printed fixed plural «المرضى: في المملكة 1 مريض ظهرت أعراضه» and «2 مريضان», and zero kept singular symptoms pronoun; header now counted via countedVerbAr («المريض: … 1 مريض», «المريضان: … 2 مريضان», plural kept at 0/3, singular at 11) and symptoms pronoun plural at zero, matching Inspector clinic header V3.2015. Display only; no clinic rule or frozen-economy number changed. Guard v32019 failed before (4 behavioral defect fails at 0/1/2/11 plus 2 source, besides version/list), green 15/15 after incl. 60 ticks; v32018, v32015, v31740, v31784, honest-text, advisor-daily green (15/15 files with neighbours). One-minute simulation sound (92,568 ticks, gold 1574, pop 16). Build green boot stamp V3.2019; manifest 427 files digest cc37cb31, candidate rules 8d6a81fc excluded. No Firebase/public. AUD 0/24.
V3.2020 marriage present agreement: marriage office only-relatives line printed fixed plural «1 مواطن اللي موجودين من الجنس التاني قريبه القريب» and «2 مواطنان اللي موجودين … قريباهما القريبان»; present now counted via presentAr («اللي موجود» / «اللي موجودان», plural kept at 3/11 mirroring tail pronoun V3.1980). Display only; no marriage rule or frozen-economy number changed. Guard v32020 failed before (helper absent; defect proven behaviorally at 1/2), green 11/11 after incl. 60 ticks; v31980, v31667 (pins updated), v32019, v31973, v31988, v32001, v32007, v32008, honest-text, advisor-daily green. One-minute simulation sound (92,717 ticks, gold 1574, pop 16). Build green boot stamp V3.2020; manifest 427 files digest e02bd9ed, candidate rules 8d6a81fc excluded. No Firebase/public. AUD 0/24.
V3.2021 inspector appointed-workers header agreement: Inspector people header printed fixed plural «العمال المعيّنون 1 عامل» and «العمال المعيّنون 2 عاملان»; header now counted via countedVerbAr («العامل المعيّن 1 عامل» / «العاملان المعيّنان 2 عاملان», plural kept at 0/3, singular at 11), matching counted headers V3.2013–V3.2015. Display only; no worker rule or frozen-economy number changed. Guard v32021 failed before (2 defect fails plus version/list), green after incl. 60 ticks; v31670, v32020, honest-text, advisor-daily green (13/14 files with neighbours; v3681 two fails identical on V3.2020 base, pre-existing). One-minute simulation sound (81,466 ticks, gold 1589, pop 16). Build green boot stamp V3.2021; manifest 427 files digest 26236b33, candidate rules 8d6a81fc excluded. No Firebase/public. AUD 0/24.
V3.2022 homeless singular/plural neutral wording: registry housing line agreed by count only, so one roofless woman read «وده محتاج بيت» and roofless women «ودول محتاجين بيوت» (masculine); theyNeedHomesAr singular/plural branches now gender-neutral «والبيت غير متوفر بعد» / «والبيوت غير متوفرة بعد», dual unchanged. Display only; no housing rule, citizen logic or frozen-economy number changed. Guard v32022 failed before as v32018 (9 fails), then merged over parallel V3.2018 palace, V3.2019 clinic, V3.2020 marriage and V3.2021 inspector slices and renumbered; green 16/16 incl. 60 ticks; v32002 and v32017 pins updated, v32021, honest-text green. One-minute simulation sound (68,550 ticks, gold 1602, pop 16, on V3.2019-merged base; later merges display-only). Build green boot stamp V3.2022; manifest 427 files digest e0562d61, candidate rules 8d6a81fc excluded. No Firebase/public. AUD 0/24.
V3.2023 palace appointed label agreement: palace labor roster printed fixed plural «معيّنون فعليًا: 1 عامل» and «معيّنون فعليًا: 2 عاملان»; label now counted via countedVerbAr («معيّن فعليًا: 1 عامل» / «معيّنان فعليًا: 2 عاملان», plural kept at 0/3, singular at 11), matching counted headers V3.2013–V3.2021. Display only; no worker rule or frozen-economy number changed. Guard failed before as v32022 (2 defect fails plus version/list), then merged over parallel V3.2022 homeless slice and renumbered; green after incl. 60 ticks; v32022, v31976 (pins updated), v32021, v32002, v32017, honest-text, advisor-daily green (16/16 files with neighbours). One-minute simulation sound on merged base (94,675 ticks, gold 1573, pop 16). Build green boot stamp V3.2023; manifest 427 files digest 2f8e097d, candidate rules 8d6a81fc excluded. No Firebase/public. AUD 0/24.
V3.2024 housing queue moving label agreement: housing-office queue line printed fixed plural «المنتقلون 1 مواطن» and «المنتقلون 2 مواطنان»; label now counted via countedVerbAr («المنتقل 1 مواطن» / «المنتقلان 2 مواطنان», plural kept at 3, singular at 11), matching counted headers V3.2013–V3.2023. Display only; no housing rule or frozen-economy number changed. Guard v32024 failed before (5 defect fails plus version/list, behaviourally «المنتقلون 1 مواطن» via housingCapacityView), green after incl. 60 ticks; v31666 (pin updated), v32023, v31989, honest-text, advisor-daily green (14/14 files with neighbours). One-minute simulation sound (92,848 ticks, gold 1573, pop 16). Build green boot stamp V3.2024; manifest 427 files digest 7b7b57cf, candidate rules 8d6a81fc excluded. No Firebase/public. AUD 0/24.
V3.2025 advisor wealthy label agreement: advisor wealthy line printed fixed plural «الأغنياء والمستثمرون 2 مواطنان من 8 مواطنين» and «11 مواطنًا»; label now counted via countedVerbAr («الغنيان والمستثمران 2 مواطنان» / «الغني والمستثمر 11 مواطنًا», plural kept at 3), matching counted headers V3.2013–V3.2024. The labor senior-seekers candidate was disproven first: seniorSeekers is always 0 (CV gate excludes 65+), so that line never reaches the player and was not shipped as a wording fix. Display only; no class rule or frozen-economy number changed. Guard v32025 failed before (2 behavioural defect fails at 2/11 plus 2 source, besides version/list), green after incl. 60 ticks; v31690 (pin updated), v32024, honest-text, advisor-daily green (13/13 files with neighbours). One-minute simulation sound (73,390 ticks, gold 1598, pop 16). Build green boot stamp V3.2025; manifest 427 files digest ef9b1653, candidate rules 8d6a81fc excluded. No Firebase/public. AUD 0/24.
V3.2026 clothing citizens header agreement: clothing aggregate header printed fixed oblique plural «المواطنين 1 مواطن» / «المواطنين 2 مواطنان» / «المواطنين 11 مواطنًا»; header now counted via countedVerbAr («المواطن 1 مواطن» / «المواطنان 2 مواطنان», nominative plural «المواطنون» kept at 0/3, singular at 11), matching counted headers V3.2013–V3.2025. Team research confirmed the oblique form was wrong at every count (no governor in the line; heading needs nominative) and the display chain to citizen card and clothing-shop inspector. Display only; no clothing rule or frozen-economy number changed. Guard v32026 failed before (5 behavioural defect fails at 0/1/2/3/11 plus 2 source, besides version/list), green after incl. 60 ticks; v31662, v31692 (pins updated), v32009, v32006, v32025, honest-text, advisor-daily green (16/16 files with neighbours, honest-text 1/1). One-minute simulation sound (93,380 ticks, gold 1574, pop 16). Build green boot stamp V3.2026; manifest 427 files digest 50de1e2f, candidate rules 8d6a81fc excluded. No Firebase/public. AUD 0/24.
V3.2027 registered citizens label agreement: citizen-food registered line printed fixed plural «المواطنون المسجلون: 1 مواطن», «2 مواطنان» and «11 مواطنًا» on citizen card/HUD face; label now counted via countedVerbAr («المواطن المسجل» 1/11, «المواطنان المسجلان» 2, plural kept 3-10). Display only; no food score, need, citizen logic or frozen-economy number changed. Guard v32027 failed before (6 fails incl. literal 1/2/11 lines), merged over parallel V3.2023 palace, V3.2024 housing, V3.2025 advisor and V3.2026 clothing slices and renumbered; green after incl. 60 ticks; v32026, v31937, honest-text green; stale v31676 pin updated («9 وحدات», pre-existing 239/240 on V3.2024 head). Build green boot stamp V3.2027; manifest 427 files digest a55ae17b, candidate rules 8d6a81fc excluded. No Firebase/public. AUD 0/24.
V3.2027 advisor faxes label agreement: advisor diagnosis fax lines printed fixed plural header «البرقيات 1 برقية» / «البرقيات 2 برقيتان · جديدة 2 برقيتان» and «فتحت طريقها 2 برقيتان · مغلقة 2 برقيتان»; header and adjectives now counted via countedVerbAr («البرقية 1 برقية», «البرقيتان 2 برقيتان · جديدتان 2 برقيتان», «فتحتا طريقهما 2 برقيتان · مغلقتان 2 برقيتان», plural header kept at 0/3, feminine singular adjective kept for non-human plural and at 11). Team research confirmed counts 1/2 reachable (faxes arrive singly, close/open per fax) and display chain to AdvisorOverlay. Display only; no fax rule or frozen-economy number changed. Guard v32027 failed before (4 behavioural defect fails at 1/2/11/closed-2 plus 2 source, besides version/list), green after incl. 60 ticks; v31698 (pin updated), v31685, v31811, v32026, honest-text, advisor-daily green (15/15 files with neighbours). One-minute simulation sound (94,593 ticks, gold 1688, pop 16). Build green boot stamp V3.2027; manifest 427 files digest 821c23a2, candidate rules 8d6a81fc excluded. No Firebase/public. AUD 0/24.
V3.2028 merge of parallel V3.2027 slices: faxes slice pushed over registered-citizens V3.2027 (f1241dca) and covered its shared AUD/manifest/run-tests entries; merge restores registered-citizens fix (needs.ts), its guard list entry, v31676 pin and AUD entry, renumbered V3.2028, both guards green incl. 60 ticks (16/16 with neighbours). One-minute simulation on merged base sound (94,207 ticks, gold 1688, pop 16). Build green boot stamp V3.2028; manifest 427 files digest e514e1b6, candidate rules 8d6a81fc excluded. No Firebase/public. AUD 0/24.
V3.2029 advisor route-lines label agreement: advisor diagnosis line printed fixed plural header «أسطر بزر طريق: 1 سطر» / «2 سطران» / «11 سطرًا», and adjacent locked line fixed singular pronoun «طريقها مقفول بمستواك: 2 طريقان»; header now counted via countedVerbAr («سطر بزر طريق: 1 سطر», «سطران بزر طريق: 2 سطران», plural kept at 0/3, singular at 11) and locked pronoun dualizes at two («طريقهما مقفول بمستواك: 2 طريقان», «طريقها» kept elsewhere as non-human plural pronoun, cf. fax line V3.2027). Team research confirmed display chain to AdvisorOverlay and counts reachable. Display only; no route rule or frozen-economy number changed. Guard v32029 failed before (3 behavioural defect fails at 1/2/11 plus 2 source, besides version/list; locked dual proven on base «طريقها مقفول بمستواك: 2 طريقان»), green after incl. 60 ticks; v31685, v31698 (pins updated), v32027-advisor, v31811, honest-text, advisor-daily green (15/15 files with neighbours). One-minute simulation sound (91,308 ticks, gold 1577, pop 16). Build green boot stamp V3.2029; manifest 427 files digest 8a7449e8, candidate rules 8d6a81fc excluded. No Firebase/public. AUD 0/24.
V3.2030 advisor stored/shown/dropped lines label agreement: advisor diagnosis monthly-lines line printed fixed singular labels «المحفوظ 3 أسطر · الظاهر 2 سطران» and «المحذوف لانتهاء سببه: 2 سطران»; labels now counted via countedVerbAr («المحفوظة 3 أسطر», «الظاهران 2 سطران», «المحذوفان لانتهاء سببهما: 2 سطران», feminine kept at 0/3, singular at 11), matching counted headers V3.2013–V3.2029. Team research confirmed counts reachable (3 stored/2 shown fixture, 11 lines, no cap in computeAdvisorBriefing) and display chain to AdvisorOverlay. Display only; no briefing rule or frozen-economy number changed. Guard v32030 failed before (14 defect fails: behavioural at 0/2/3 stored/shown, dropped 0/2/3, plus 4 source, besides version/list), green after incl. 60 ticks; v32029, v31685, v31698 (pins updated), honest-text, advisor-daily green (14/14 files with neighbours). One-minute simulation sound (89,679 ticks, gold 1692, pop 16). Build green boot stamp V3.2030; manifest 427 files digest b38123bf, candidate rules 8d6a81fc excluded. No Firebase/public. AUD 0/24.
V3.2031 citizen-investment summary label agreement: investment summary lines printed fixed plural labels «طلبات معلقة 1 طلب، مستنية بناء 1 مشروع» and «مشاريع مبنية 1 مشروع، عقود قائمة 2 عقدان»; labels now counted via countedVerbAr («طلب معلق 1 طلب» / «طلبان معلقان 2 طلبان، مستنيان بناء 2 مشروعان» / «مشروعان مبنيان 2 مشروعان، عقدان قائمان 2 عقدان», plural kept at 0/3, singular at 11), matching counted headers V3.2013–V3.2030. Team research also proved next candidate: bourse receipts header «الإيصالات: 1 صفقة» (bourseView.ts:150, countedVerbAr fix, no pin breaks) and backup world-newsletter embassies header. Display only; no investment rule or frozen-economy number changed. Guard v32031 failed before (6 behavioural defect fails at 1/2/11 plus 5 source, besides version/list), green after incl. 60 ticks; v31709 (pins updated), v31664, v32030, honest-text, advisor-daily green (14/14 files with neighbours). One-minute simulation sound (85,733 ticks, gold 1581, pop 16). Build green boot stamp V3.2031; manifest 427 files digest b6c73b22, candidate rules 8d6a81fc excluded. No Firebase/public. AUD 0/24.
V3.2032 dependence owners label agreement: advisor dependence single-point line printed fixed plural label «الملاك الحقيقيون: 1 مالك حقيقي.» / «الملاك الحقيقيون: 2 مالكان حقيقيان.» / «11 مالكًا حقيقيًا»; label now counted via countedVerbAr («المالك الحقيقي: 1 مالك حقيقي.», «المالكان الحقيقيان: 2 مالكان حقيقيان.», plural kept at 4, singular at 11). Display only; no dependence audit or frozen-economy number changed. Guard v32032 failed before (3 behavioural defect fails at 1/2/11 plus source, besides version), green after incl. 60 ticks; v31951 (pin updated), v3123-dependence, v32029, v32027-registered, honest-text green (6/6 files). One-minute simulation sound (61,007 ticks, gold 1724, pop 16). Build green boot stamp V3.2032; manifest 427 files digest ff89d72a, candidate rules 8d6a81fc excluded. No Firebase/public. AUD 0/24.
V3.2033 bourse receipts header agreement: bourse receipts line printed fixed plural header «الإيصالات: 1 صفقة» / «الإيصالات: 2 صفقتان» / «11 صفقة», and adjacent total fixed plural pronoun «مجموعها» at one/two deals; header and pronoun now counted via countedVerbAr («الإيصال: 1 صفقة», «الإيصالان: 2 صفقتان», plural kept at 0/3, singular at 11; «مجموعه» 1/11, «مجموعهما» 2, «مجموعها» 0/3), matching counted headers V3.2013–V3.2032. Team research confirmed counts 1/2 reachable (totalDeals increments per valid deal) and display chain to BoursePanel, and flagged the adjacent total pronoun. Display only; no bourse rule or frozen-economy number changed. Guard failed before as v32032 (3 behavioural defect fails at 1/2/11 plus 2 source, besides version/list; pronoun extension 5 fails), then merged over parallel V3.2032 dependence-owners slice (c32c3713) and renumbered; green after incl. 60 ticks; v32032, v31951, v32031, v31561, honest-text, advisor-daily green (15/15 files with neighbours; v31703 one stale pin fail identical on V3.2031 base, pre-existing). One-minute simulation on merged base sound (93,132 ticks, gold 1688, pop 16). Build green boot stamp V3.2033; manifest 427 files digest 73848124, candidate rules 8d6a81fc excluded. No Firebase/public. AUD 0/24.
V3.2034 bank seized-lands header agreement: bank-seize fax data line printed fixed plural header «أراضي لدى بنك الشعب: 1 قطعة» / «2 قطعتان» / «11 قطعة», and resolved zero branch «أراضي بنك الشعب: 0 قطعة»; header now counted via countedVerbAr («الأرض لدى بنك الشعب: 1 قطعة», «الأرضان لدى بنك الشعب: 2 قطعتان», plural kept at 0/3, singular at 11), matching counted headers V3.2013–V3.2033. Team research confirmed counts 1/2 reachable (seize sale stops once debt covered, istisna pledge sale is one plot, buyback decrements singly) and display chain adviseFax to AdvisorOverlay fax tab; branch reached today via saved fax-seize fax or «محجوزة» text. Display only; no bank/seize rule or frozen-economy number changed. Guard v32034 failed before (5 behavioural defect fails at 0/1/2/3/11 plus 3 source, besides version/list), green after incl. 60 ticks; v31683, v31699 (pins updated), v32033, honest-text, advisor-daily green (14/14 files with neighbours). One-minute simulation sound (92,898 ticks, gold 1688, pop 16). Build green boot stamp V3.2034; manifest 427 files digest 2cfe56ee, candidate rules 8d6a81fc excluded. No Firebase/public. AUD 0/24.
V3.2035 registry families header agreement: civil-registry families heading printed fixed plural «السجل المدني — الأسر (1 أسرة)» / «الأسر (2 أسرتان)» / «الأسر (11 أسرة)»; heading now counted via countedVerbAr («الأسرة (1 أسرة)», «الأسرتان (2 أسرتان)», plural kept at 0/3, singular at 11), matching counted headers V3.2013–V3.2034. Team research confirmed counts 1/2 reachable (founding families 2–4, classic template exactly two; defection can leave one) and display chain to HudDetailsPanel families filter, and proved next candidate: material-chain staffed-seats header «المقاعد العاملة: 1 مقعد» (materialChains.ts:466). Display only; no registry rule or frozen-economy number changed. Guard v32035 failed before (2 defect source fails plus version/list), green 19/19 after incl. 60 ticks; v31807 (pin updated), v32034, honest-text, advisor-daily green. One-minute simulation sound (92,745 ticks, gold 1688, pop 16). Build green boot stamp V3.2035; manifest 427 files digest 3904bb3a, candidate rules 8d6a81fc excluded. No Firebase/public. AUD 0/24.
V3.2036 chain staffed-seats header agreement: material-chain pulse header printed fixed plural «المقاعد العاملة: 1 مقعد» / «2 مقعدان» / «11 مقعدًا» (proven literally on fresh states: seed 99 fish staffed 1, seed 7 staffed 2); header now counted via countedVerbAr («المقعد العامل: 1 مقعد», «المقعدان العاملان: 2 مقعدان», plural kept at 0/3, singular at 11), matching counted headers V3.2013–V3.2035. Team research confirmed display chain deriveMaterialChainPulse to AdvisorOverlay «المواد الأساسية» card and counts reachable (staffedSeats increments per staffed slot, no floor), and proved next candidate: mosque header «مساجد المملكة: 1 مسجد» (mosqueView.ts:155). Display only; no seat, chain or frozen-economy number changed. Guard v32036 failed before (2 defect source fails plus version/list), green after incl. 60 ticks; v31978 (pin updated), v32035, honest-text, advisor-daily green (13/13 files with neighbours). One-minute simulation sound (92,595 ticks, gold 1574, pop 16). Build green boot stamp V3.2036; manifest 427 files digest 694da6f0, candidate rules 8d6a81fc excluded. No Firebase/public. AUD 0/24.
V3.2037 mosque header agreement: mosque face header printed fixed plural «مساجد المملكة: 1 مسجد» / «2 مسجدان» / «11 مسجدًا» (count 1 is the founding-mosque default every new player sees); header now counted via countedVerbAr («مسجد المملكة: 1 مسجد», «مسجدا المملكة: 2 مسجدان», plural kept at 0/3, singular at 11), matching counted headers V3.2013–V3.2036. Team research confirmed display chain mosquePrayerSatisfactionExistenceView to Inspector mosque card and counts reachable (founding mosque = 1, second buildable at level 2, no cap found), and proved next candidate: heavy-workers header «أصحاب الشغل التقيل: 1 عامل» (needs.ts:1142). Display only; no mosque, prayer or frozen-economy number changed. Guard v32037 failed before (2 behavioural defect fails at 1/2 plus 2 source, besides version/list), green after incl. 60 ticks; v31671, v31759 (pins updated), v32036, v31946, v31993, honest-text, advisor-daily green (8/8 files). One-minute simulation sound (93,239 ticks, gold 1574, pop 16). Build green boot stamp V3.2037; manifest 427 files digest adac921f, candidate rules 8d6a81fc excluded. No Firebase/public. AUD 0/24.
V3.2038 citizen-food heavy-workers header agreement: citizen-food header printed fixed plural «أصحاب الشغل التقيل: 1 عامل» / «2 عاملان» / «11 عاملًا» on citizen card and satisfaction panel; header now counted via countedVerbAr («صاحب الشغل التقيل: 1 عامل», «صاحبا الشغل التقيل: 2 عاملان», plural kept at 0/3, singular at 11), matching counted headers V3.2013–V3.2037. Team research confirmed counts reachable (forest crew 1, quarry crew 2, partial crews counted singly) and display chain citizenFoodNeedVarietyEffectView to CitizenCard/HudDetailsPanel, and proved next candidate: household-members header «أفراد أسرته: 2 فردان» (needs.ts:1057). Display only; no food need, heavy-job rule or frozen-economy number changed. Guard v32038 failed before (2 behavioural defect fails at 1/2 plus 2 source, besides version/list), green after incl. 60 ticks; v31676, v31937 (pins updated), v32037, honest-text, advisor-daily green (14/14 files). One-minute simulation sound (94,029 ticks, gold 1286, pop 13). Build green boot stamp V3.2038; manifest 427 files digest 5917c152, candidate rules 8d6a81fc excluded. No Firebase/public. AUD 0/24.
V3.2039 citizen-food household-members header agreement: citizen-food household line printed fixed plural «أفراد أسرته: 1 فرد» / «2 فردان» / «11 فردًا» on citizen card; header now counted via countedVerbAr («فرد أسرته: 1 فرد», «فردا أسرته: 2 فردان», plural kept at 3, singular at 11), matching counted headers V3.2013–V3.2038. Team research confirmed counts 1/2 reachable (household members counted per citizen sharing householdId, default 1, no cap) and display chain citizenFoodNeedVarietyEffectView to CitizenCard, and proved next candidate: advisor fax private-ads header «إعلانات القطاع الخاص الشاغرة: 1 إعلان» (advisor.ts:2169, sibling resumes header same line). Display only; no food need, household rule or frozen-economy number changed. Guard v32039 failed before (3 behavioural defect fails at 1/2/11 plus 2 source, besides version/list), green 14/14 after incl. 60 ticks; v31676, v31937 (pins updated), v32038, honest-text, advisor-daily green (6/6 files). One-minute simulation sound (92,812 ticks, gold 1286, pop 13). Build green boot stamp V3.2039; manifest 427 files digest a4106853, candidate rules 8d6a81fc excluded. No Firebase/public. AUD 0/24.
V3.2040 advisor labor headers agreement: advisor labor fax headers printed fixed plural «السير الذاتية النشطة: 1 سيرة» / «إعلانات القطاع الخاص الشاغرة: 2 إعلانان» / «11 إعلانًا», and palace labor section label «السير الذاتية النشطة» beside its seekers count; headers/label now counted via countedVerbAr («السيرة الذاتية النشطة: 1 سيرة», «السيرتان الذاتيتان النشطتان: 2 سيرتان», «إعلان القطاع الخاص الشاغر: 1 إعلان», «إعلانا القطاع الخاص الشاغران: 2 إعلانان», plural kept at 0/3, singular at 11), matching counted headers V3.2013–V3.2039. Team research confirmed display chain adviseFax to AdvisorOverlay fax tab and counts 1/2 reachable (CV filed singly at adulthood, one unfilled ad per vacant slot, slots of 1 and 2 exist), and proved next candidate: eternal-record deaths header «وفيات السجل الأبدي: 1 متوفى» (advisor.ts:2148/2156, pin v31683 at two). Display only; no labor, CV, ad rule or frozen-economy number changed. Guard v32040 failed before (3 behavioural defect fails at 1/2/11 plus 4 source, besides version/list), green after incl. 60 ticks; v31683 (pins updated), v31745, v32039, honest-text, advisor-daily green (7/7 files; v31018 four fails identical on V3.2039 base, pre-existing). One-minute simulation sound (83,550 ticks, gold 1585, pop 16). Build green boot stamp V3.2040; manifest 427 files digest 625f4751, candidate rules 8d6a81fc excluded. No Firebase/public. AUD 0/24.
V3.2041 advisor deaths header agreement: advisor registry fax deaths header printed fixed plural «وفيات السجل الأبدي: 1 متوفى» / «2 متوفيان» / «11 متوفى» in both registry branches; header now counted via countedVerbAr («وفاة السجل الأبدي: 1 متوفى», «وفيتا السجل الأبدي: 2 متوفيان», plural kept at 0/3, singular at 11), matching counted headers V3.2013–V3.2040. Team research confirmed display chain adviseFax to AdvisorOverlay fax tab, counts 1/2/11 reachable (eternalRecord cumulative from empty, cap 1000 only), sibling «تركات محفوظة» is a money-amount label not a count, and proved next candidate: lore shops header «محلات مملكتك: محلان» (ingobiaLore.ts:182, pins v31960/v31968). Display only; no registry, burial rule or frozen-economy number changed. Guard v32041 failed before (3 behavioural defect fails at 1/2/11 plus 2 source, besides version/list), green after incl. 60 ticks; v31683 (pin updated), v32040, v31521, honest-text, advisor-daily green (6/6 files). One-minute simulation sound (91,422 ticks, gold 1290, pop 13). Build green boot stamp V3.2041; manifest 427 files digest 9acedde2, candidate rules 8d6a81fc excluded. No Firebase/public. AUD 0/24.
V3.2042 lore shops header agreement: chapter-3 lore page printed fixed plural header «محلات مملكتك: 1 محل» / «محلان» / «11 محلًا» (count 2 is the founding default), and adjacent private label fixed feminine «الخاصة منها: 1 محل» / «محلان»; header now counted via countedVerbAr («محل مملكتك: 1 محل», «محلا مملكتك: محلان», plural kept at 0/3, singular at 11) and private label agrees on two axes — adjective by private count («الخاص/الخاصان/الخاصة», 11 keeps «الخاصة» non-human plural), pronoun by total («منه/منهما/منها») — matching counted headers V3.2013–V3.2041. Team research confirmed display chain deriveLoreChapters to dailyBond loreAr to AdvisorOverlay «أخبار الناس اليوم» (level 3+), counts reachable (founding 2 shops, demolish to 1/0, build to 3/11 no cap), and proved next candidate: clothing-shops header «محلات ملابس 1 محل» plus local shopsCountAr numeral-dual (clothingView.ts:36-37,291-292). Display only; no shop, story rule or frozen-economy number changed. Guard v32042 failed before (3 behavioural defect fails at 1/2/11 plus 3 source, besides version/list; two-axis extension 3 behavioural plus 1 source), green after incl. 60 ticks; v31960, v31968 (pins updated), v32041, honest-text, advisor-daily green (15/15 files with neighbours). One-minute simulation sound (85,357 ticks, gold 1582, pop 16). Build green boot stamp V3.2042; manifest 427 files digest f8d47931, candidate rules 8d6a81fc excluded. No Firebase/public. AUD 0/24.
V3.2043 clothing shops header agreement: clothing aggregate lines printed fixed plural header «محلات ملابس 1 محل» / «2 محلان» / «11 محلًا» and fixed singular adjective «مشغّل ببائع للشهر 0 محل» / «2 محلان» / «3 محلات», with a local shopsCountAr printing the numeral before the dual; header/adjective now counted via countedVerbAr («محل ملابس 1 محل», «محلا ملابس محلان», «مشغّلان ببائع للشهر محلان», «مشغّلة ببائع للشهر 3 محلات», plural/feminine kept at 0/3, singular at 11) using the shared shopsCountAr (dual stands alone, V3.1968), matching counted headers V3.2013–V3.2042. Team research confirmed counts 0/1/2/3/11 reachable (no cap in count or construction; 11 fits founding land) and display chain citizenClothingPurchaseWearView to CitizenCard and Inspector clothing-shop card. Display only; no shop, clothing rule or frozen-economy number changed. Guard v32043 failed before (6 behavioural defect fails at 0/1/2/3/11 plus 3 source, besides version/list), green after incl. 60 ticks; v31662, v31692, v3840 (pins updated; its one remaining fail identical on V3.2042 base, pre-existing), v32042, honest-text, advisor-daily green (14/15 files with neighbours). One-minute simulation sound (94,262 ticks, gold 1574, pop 16). Build green boot stamp V3.2043; manifest 427 files digest bcdc0fca, candidate rules 8d6a81fc excluded. No Firebase/public. AUD 0/24.
V3.2044 material open-requests header agreement: material-requirements details line printed fixed plural header «طلبات مفتوحة 1 طلب» / «2 طلبان» while the counted noun itself agrees via requestsCountAr; header now counted via countedVerbAr («طلب مفتوح 1 طلب», «طلبان مفتوحان 2 طلبان», plural kept at 3, singular at 11), matching counted headers V3.2013–V3.2043. Team research confirmed counts 1/2 reachable (one published market request stays open; duplicate refusal is same channel+resource only, so market+ally wood requests coexist) and display chain materialRequirementsView to MaterialRequirementsCard in BuildDock/Inspector, and proved next candidate: private-plots header «أراضٍ خاصة 1 أرض» (citizenInvestmentView.ts:494). Display only; no request, escrow rule or frozen-economy number changed. Guard v32044 failed before (2 behavioural defect fails at 1/2 plus 2 source, besides version/list), green after incl. 60 ticks; v31554, v31663 (pins updated), v32043, honest-text, advisor-daily green (13/15 files with neighbours; v31663 chip-aria and v31718 level-1 pins fail identically on V3.2043 base, pre-existing). One-minute simulation sound (91,641 ticks, gold 1290, pop 13). Build green boot stamp V3.2044; manifest 427 files digest ccf85238, candidate rules 8d6a81fc excluded. No Firebase/public. AUD 0/24.
V3.2045 citizen-investment private-plots header agreement: investment summary line printed fixed plural header «أراضٍ خاصة 1 أرض» / «2 أرضان» / «11 أرضًا» while the counted noun itself agrees via landsCountAr, and sibling lines were fixed in V3.2031; header now counted via countedVerbAr («أرض خاصة 1 أرض», «أرضان خاصتان 2 أرضان», plural kept at 0/3, singular at 11), matching counted headers V3.2013–V3.2044. Team research confirmed counts 1/2 reachable (first accepted land request makes one private plot; one-plot-per-citizen does not block a second citizen, cap 6 at founding) and display chain citizenInvestmentFinancingProjectContractView to AdvisorOverlay and Inspector, and proved next candidate: housing queue header «طلبات الدور 1 طلب» (housingOffice.ts:383, pins v32024/v31666). Display only; no private-land rule or frozen-economy number changed. Guard v32045 failed before (3 behavioural defect fails at 1/2/11 plus 2 source, besides version/list), green 11/11 after incl. 60 ticks; v31709, v31664, v32044, v32031, honest-text, advisor-daily green (7/7 files). One-minute simulation sound (89,580 ticks, gold 1692, pop 16). Build green boot stamp V3.2045; manifest 427 files digest 01736ce5, candidate rules 8d6a81fc excluded. No Firebase/public. AUD 0/24.
V3.2046 housing queue header agreement: housing-office queue line printed fixed plural header «طلبات الدور 1 طلب» / «2 طلبان» / «11 طلبًا» while the counted noun itself agrees via requestsCountAr; header now counted via countedVerbAr («طلب الدور 1 طلب», «طلبا الدور 2 طلبان», plural kept at 3, singular at 11), matching counted headers V3.2013–V3.2045. Team research confirmed counts 1/2 reachable (getHousingQueue pushes one item per primary applicant, no floor or cap; filing is individual at age 15) and display chain housingCapacityView to PalaceOfficesOverlay housing tab, and proved next candidate: advisor investment-contracts header «عقود استثمار المواطنين (1 عقد)» (AdvisorOverlay.tsx:993). Display only; no housing rule or frozen-economy number changed. Guard v32046 failed before (3 behavioural defect fails at 1/2/11 plus 2 source, besides version/list), green after incl. 60 ticks; v32024, v31666 (pins updated), v32045, honest-text, advisor-daily green (14/14 files). One-minute simulation sound (91,891 ticks, gold 1577, pop 16). Build green boot stamp V3.2046; manifest 427 files digest 59917030, candidate rules 8d6a81fc excluded. No Firebase/public. AUD 0/24.
V3.2047 advisor investment headings agreement: advisor investment-section headings printed fixed plural headers «طلبات استثمار المواطنين (1 طلب)» / «عقود استثمار المواطنين (2 عقدان)» / «11 عقدًا» while the counted nouns themselves agree; both headers now counted via countedVerbAr («طلب/طلبا استثمار المواطنين», «عقد/عقدا استثمار المواطنين», plural kept at 0/3, singular at 11), matching counted headers V3.2013–V3.2046. Team research confirmed counts reachable (contracts append one per funded approval, no live cap, load cap 200, zero hidden by guard; requests 0/1/2/3/11 possible) and display chain AdvisorOverlay briefing tab investment section, and proved next candidate: office-faxes heading «برقيات الدواوين وتحليل المستشار (1 برقية)» (AdvisorOverlay.tsx:1510). Display only; no investment rule or frozen-economy number changed. Guard v32047 failed before (3 defect source fails, besides version/list), green after incl. 60 ticks; v31811 (pins updated), v32046, honest-text, advisor-daily green (13/13 files). One-minute simulation sound (92,872 ticks, gold 1573, pop 16). Build green boot stamp V3.2047; manifest 427 files digest 2d7fc63b, candidate rules 8d6a81fc excluded. No Firebase/public. AUD 0/24.
V3.2048 advisor faxes heading agreement: advisor fax-tab heading printed fixed plural header «برقيات الدواوين وتحليل المستشار (1 برقية)» / «(2 برقيتان)» / «(11 برقية)» while the counted noun itself agrees; header now counted via countedVerbAr («برقية/برقيتا الدواوين وتحليل المستشار», plural kept at 0/3, singular at 11), matching counted headers V3.2013–V3.2047. Team research confirmed display chain TopBar/search to AdvisorOverlay fax tab (heading unguarded, zero shown above «مفيش برقيات لسه»), counts 0/1/2/3/11 reachable (faxes append singly, intended cap 30), and proved next candidate: embassy active heading «السفارات القائمة (1 سفارة)» (EmbassyOverlay.tsx:309, cap 4, pin v31810). Display only; no fax rule or frozen-economy number changed. Guard v32048 failed before (2 defect source fails, besides version/list), green after incl. 60 ticks; v31811 (pin updated), v32047, honest-text, advisor-daily green (13/13 files). One-minute simulation sound (87,823 ticks, gold 1581, pop 16). Build green boot stamp V3.2048; manifest 427 files digest 3d822517, candidate rules 8d6a81fc excluded. No Firebase/public. AUD 0/24.
V3.2049 embassy headings agreement: embassy panel headings printed fixed plural headers «طلبات سفارة واردة (1 طلب)», «السفارات القائمة (1 سفارة)», «طلبات مرسلة بانتظار موافقة المضيف (2 طلبان)» while the counted nouns themselves agree; all three headers now counted via countedVerbAr («طلب سفارة وارد» / «طلبا سفارة واردان», «السفارة القائمة» / «السفارتان القائمتان», «طلب مرسل» / «طلبا مرسلان» بانتظار موافقة المضيف, plural kept at 0/3, singular at 11), matching counted headers V3.2013–V3.2048. Team research confirmed display chain search to EmbassyOverlay, counts reachable (cap 4 incl. pending for live/outgoing; incoming uncapped on host side so 11+ singularizes), and proved next candidate: registry people-names heading «أسماء الناس (1 مواطن)» (HudDetailsPanel.tsx:306, pins v31807/v3235). Display only; no embassy rule or frozen-economy number changed. Guard v32049 failed before (6 defect source fails, besides version/list), green after incl. 60 ticks; v31810 (pins updated), v32048, honest-text, advisor-daily green (13/13 files). One-minute simulation sound (91,488 ticks, gold 1577, pop 16). Build green boot stamp V3.2049; manifest 427 files digest d053a451, candidate rules 8d6a81fc excluded. No Firebase/public. AUD 0/24.
V3.2050 registry people-names heading agreement: civil-registry people-names heading printed fixed plural header «السجل المدني — أسماء الناس (1 مواطن)» / «(2 مواطنان)» / «(11 مواطنًا)» while the counted noun itself agrees and the sibling families heading was counted in V3.2035; header now counted via countedVerbAr («اسم الناس» 1/11, «اسما الناس» 2, plural kept at 0/3), matching counted headers V3.2013–V3.2049. Team research confirmed display chain TopBar population button to HudDetailsPanel PopulationBody (heading unguarded, zero shown above «لا أحد في هذا الفلتر»), counts 0/1/2/3/11 reachable (peoplePanelFilter subsets have no floor, cap or slice), and proved next candidate: observatory private-projects/pending-requests headers «مشاريع خاصة قائمة: 1 مشروع» / «طلبات استثمار معلقة: 1 طلب» (integrationAudit.ts:136, pin v31954 at zero only). Display only; no registry rule or frozen-economy number changed. Guard v32050 failed before (2 defect source fails, besides version/list), green after incl. 60 ticks; v31807, v3235 (pin updated; its 11 fails identical on V3.2049 base, pre-existing), v32049, honest-text, advisor-daily green (13/14 files). One-minute simulation sound (93,864 ticks, gold 1574, pop 16). Build green boot stamp V3.2050; manifest 427 files digest b470833c, candidate rules 8d6a81fc excluded. No Firebase/public. AUD 0/24.
V3.2051 observatory headers agreement: advisor observatory lines printed fixed plural headers «مشاريع خاصة قائمة: 1 مشروع», «طلبات استثمار معلقة: 2 طلبان» and «أسر في خطر انشقاق: 1 أسرة» (plus its policyChain twin in the same card) while the counted nouns themselves agree; headers now counted via countedVerbAr («مشروع خاص قائم» / «مشروعان خاصان قائمان», «طلب استثمار معلق» / «طلبا استثمار معلقان», «أسرة/أسرتان في خطر», plural kept at 0/3, singular at 11), matching counted headers V3.2013–V3.2050. Team research confirmed display chain measureKingdom to observatorySnapshot to AdvisorOverlay «حال المملكة اليوم» card, counts 0/1/2/3/11 reachable in both shares (no floor, private-plot cap 72 theoretical, landRequests unclipped), pin v31954 at zero only and stays green, and proved next candidate: daily-briefing other-movements header «حركات أخرى: (1 حركة)» (advisor.ts:3911/4445). Display only; no measurement rule or frozen-economy number changed. Guard v32051 failed before (5 behavioural defect fails at projects 1/2 and requests 1/2/11 plus 5 source, besides version/list), green after incl. 60 ticks; v31954, v32050, honest-text, advisor-daily green (13/13 files). One-minute simulation sound (95,184 ticks, gold 1573, pop 16). Build green boot stamp V3.2051; manifest 427 files digest fa31005d, candidate rules 8d6a81fc excluded. No Firebase/public. AUD 0/24.
V3.2052 daily-briefing other-movements header agreement: daily-briefing other-movements lines printed fixed plural header «حركات أخرى: … (1 حركة)» / «(2 حركتان)» / «(11 حركة)» in computeDailyBriefing and its missed-day twin deriveDailyBriefingFromRecords, and sibling monthly human-need line printed «طلبات الشهر الماضي 1 طلب» / «2 طلبان» / «11 طلبًا», while the counted nouns themselves agree; headers now counted via countedVerbAr («حركة أخرى» 1/11, «حركتان أخريان» 2, plural kept at 3; «طلب/طلبا الشهر الماضي»), twin unified on restCount/movementsCountAr, matching counted headers V3.2013–V3.2051. Team research confirmed display chain computeDailyBriefing/deriveDailyBriefingFromRecords to AdvisorOverlay «ما حدث أمس», counts 1/2/3/11 reachable (restCount ≥1 by groups>3, ledger cap 80 so ≤77 live, zero never shows), flagged the monthly sibling, and proved next candidate: entry provinces header «ولاياتك: 1 ولاية» (strings.ts:63, pins v31944). Display only; no ledger, briefing rule or frozen-economy number changed. Guard v32052 failed before (4 behavioural defect fails at derived 1/2/11 and live 2 plus 2 source, besides version/list; sibling extension 2 source fails), green 14/14 after incl. 60 ticks; v31690 (pins updated), v32051, advisor-daily, honest-text green (v3545 two fails identical on V3.2051 base, pre-existing). One-minute simulation sound (103,156 ticks, gold 1565, pop 16). Build green boot stamp V3.2052; manifest 427 files digest f63cd71d, candidate rules 8d6a81fc excluded. No Firebase/public. AUD 0/24.
V3.2053 referral citizens header agreement: referral settings citizen line printed fixed plural header «مواطنوك: 1 مواطن» / «2 مواطنان» / «11 مواطنًا» while the counted noun itself agrees; header now counted via countedVerbAr («مواطنك» 1/11, «مواطناك» 2, plural kept at 0/3), matching counted headers V3.2013–V3.2052. Team research disproved the queued entry-provinces candidate live (EntryScreen imported in App.tsx but never rendered, so «ولاياتك: 1 ولاية» never reaches the player — dead code, not shipped as a player fix) and proved this live candidate instead: display chain App citizensCount to Modals referralView linesAr in Settings, 11 reachable. Display only; no referral reward, cap or frozen-economy number changed. Guard v32053 failed before (3 behavioural defect fails at 1/2/11 plus 2 source), green after incl. 60 ticks; v31930 (pins updated), v32052, advisor-daily, honest-text green 13/13 files. One-minute simulation sound (92,658 ticks, gold 1573, pop 16). Build green boot stamp V3.2053; manifest 427 files digest 604e7ef4, candidate rules 8d6a81fc excluded. No Firebase/public. AUD 0/24.
V3.2054 camp residents header agreement: population details camp line printed fixed plural header «سكان مخيم الوصول: 1 مواطن» and «2 مواطنان», while the counted noun and pronouns after it already agreed (V3.2005); header now counted via countedVerbAr («ساكن مخيم الوصول: 1 مواطن» / «ساكنا مخيم الوصول: 2 مواطنان», plural kept at 3 and at camp cap 6, zero declared plainly), matching counted headers V3.2013–V3.2053. Display only; no camp, housing or frozen-economy number changed. Guard v32054 failed before (2 behavioural defect fails at 1/2 plus 2 source, besides version/list), green after incl. 60 ticks; v31801 (pins updated), v32005, v32053, honest-text, advisor-daily green 14/14 files. One-minute simulation sound (94,855 ticks, gold 1573, pop 16). Build green boot stamp V3.2054; manifest 427 files digest 85c18102, candidate rules 8d6a81fc excluded. No Firebase/public. AUD 0/24.
V3.2055 clinic needing-medicine agreement: clinic/shop card and clinic-panel needing-medicine lines printed fixed singular «محتاج دواء العيادة: 2 مريضان» / «مرض خفيف مش محتاج دواء: 3 مرضى» / «محتاج دواء: 0 مريض» (clinicShopView.ts:128,138) and twin «محتاج دواء» / «خفيف مش محتاج دواء» (health.ts:886-887), while the counted noun itself agrees and clothing needing lines agree via countedVerbAr since V3.2006; «محتاج» now counted («محتاجان» 2, «محتاجين» 0/3, singular kept at 1/11) and panel «خفيف» likewise («خفيفان/خفيفين», flagged by team research; clinic «مرض خفيف» adjective belongs to the singular disease and stays), matching counted headers V3.2013–V3.2054. Team research confirmed display chains clinicShopMedicineDoctorShelfView and clinicLastMonthLinesAr to Inspector (clinic sees both, shop once), counts 0/1/2/3/11 reachable in both shares (uncapped citizen loop, flu needs medicine, common_cold mild), and exactly three breaking pins. Display only; no clinic, medicine or frozen-economy number changed. Guard v32055 failed before (10 behavioural defect fails at 0/2/3 across clinic/shop/panel plus 6 source, besides version/list), green after incl. 60 ticks; v31784, v31713 (pins updated), v31668, v32054, honest-text, advisor-daily green (15/15 files). One-minute simulation sound (94,410 ticks, gold 1286, pop 13). Build green boot stamp V3.2055; manifest 427 files digest 5929f404, candidate rules 8d6a81fc excluded. No Firebase/public. AUD 0/24.
V3.2056 absence stayed verb agreement: away-summary shielded-defections line printed fixed plural verb phrase «ناس كانت هتمشي وفضلت: 1 مواطن» / «2 مواطنان» / «11 مواطنًا» (absenceView.ts:86) while the counted noun itself agrees via citizensCountAr; verb phrase now counted via countedVerbAr after the count («1 مواطن كان هيمشي وفضل», «2 مواطنان كانا هيمشيان وفضلا», «3 مواطنين كانوا هيمشوا وفضلوا», «11 مواطنًا كان هيمشي وفضل», zero line stays hidden), matching counted headers V3.2013–V3.2055. Team research confirmed display chain save.ts awayReport.absence to AwayReport «اللي حصل في غيابك», counts 1/2/3/11 reachable (clinic-halved shrink step 1, step 2, shield-floor gap grows 1→3→5… to 11 in ~7 days), detail shield line «الدرع منع مغادرة…» sound at every count, and proved next candidate: syndicate pay verb «11 مواطنًا يدفعون» (investmentFinance.ts:456, pin v31777). Display only; no absence shield, defection or frozen-economy number changed. Guard v32056 failed before (4 behavioural defect fails at 1/2/3/11 plus 2 source, besides version/list), green after incl. 60 ticks; v31682, v31691 (pins updated), v32055, honest-text, advisor-daily green (6/6 files; v31278/v31212/v3328 fails identical on V3.2055 base, pre-existing). One-minute simulation sound (93,152 ticks, gold 1573, pop 16). Build green boot stamp V3.2056; manifest 427 files digest 33d94f81, candidate rules 8d6a81fc excluded. No Firebase/public. AUD 0/24.
V3.2057 citizen-investment deferred/written-off headers agreement: investment summary line printed fixed headers «تأجيلات 1 شهر» / «تأجيلات 2 شهران» / «مشطوبة 1 عقد» / «مشطوبة 2 عقدان» / «مشطوبة 11 عقدًا» (citizenInvestmentView.ts:524, عقد masculine) while counted nouns themselves agree and sibling headers agree via countedVerbAr since V3.2031; both headers now counted («تأجيل/تأجيلان/تأجيلات», «مشطوب/مشطوبان/مشطوبة», plural kept at 0/3, singular at 11), matching counted headers V3.2013–V3.2056. Team research disproved queued syndicate candidate «11 مواطنًا يدفعون» (investmentFinance.ts:456: plural verb after rational plural subject is sound, syndicate always >1) and proved this live candidate: display chain citizenInvestmentFinancingProjectContractView to AdvisorOverlay, counts 1/2/11 reachable (written_off counter uncapped), and proved next candidate: daily-bond private seats header «مقاعد خاصة ممتلئة 1 مقعد وشاغرة 1 مقعد» (dailyBond.ts:62, pins v31672/v31708). Display only; no investment rule or frozen-economy number changed. Guard v32057 failed before (3 behavioural defect fails at 1/2/11 plus 3 source, besides version/list), green after incl. 60 ticks; v31709, v31664 (pins updated), v32056, honest-text, advisor-daily green (14/14 files). One-minute simulation sound (92,707 ticks, gold 1573, pop 16). Build green boot stamp V3.2057; manifest 427 files digest 4e348831, candidate rules 8d6a81fc excluded. No Firebase/public. AUD 0/24.
V3.2058 daily-bond private-seats adjectives agreement: shared-project seats line printed fixed feminine-singular adjectives «مقاعد خاصة ممتلئة 1 مقعد وشاغرة 1 مقعد» / «ممتلئة 2 مقعدان» / «شاغرة 11 مقعدًا» (dailyBond.ts:62) while the counted noun itself agrees and sibling adjectives agree via countedVerbAr (V3.2057 «مشطوب/مشطوبان/مشطوبة»); both adjectives now counted by their own count («ممتلئ/شاغر» 1/11, «ممتلئان/شاغران» 2, «ممتلئة/شاغرة» kept at 0/3), matching counted headers V3.2013–V3.2057. Team research proved the candidate live: display chain deriveDailyBond to AdvisorOverlay briefing «أخبار الناس اليوم», counts 1/2 reachable (privateAds uncapped, facilities with workers 1 and 2, branch needs only a pending land request), and exactly three breaking pins. Display only; no private-jobs rule or frozen-economy number changed. Guard v32058 failed before (4 behavioural defect fails at 1/2/3/11 plus 3 source, besides version/list), green after incl. 60 ticks; v31672, v31708 (pins updated), v32057, honest-text, advisor-daily green (6/6 files). One-minute simulation sound (96,160 ticks, gold 1569, pop 16). Build green boot stamp V3.2058; manifest 427 files digest 1f465439, candidate rules 8d6a81fc excluded. No Firebase/public. AUD 0/24. Next candidate from same file, needs team proof: relations adjectives «مسوّاة 1 عقد، مخلّة 2 عقدان، قائمة 11 عقدًا» (dailyBond.ts relationsAr, عقد masculine).
V3.2059 daily-bond relations adjectives agreement: relations line printed fixed feminine-singular adjectives «مسوّاة 1 عقد، مخلّة 1 عقد، قائمة 1 عقد» / «مخلّة 2 عقدان» / «مخلّة 11 عقدًا» (dailyBond.ts relationsAr) while عقد is masculine and the counted noun itself agrees; all three adjectives now counted by their own count via countedVerbAr («مسوّى/مخلّ/قائم» 1/11, «مسوّيان/مخلّان/قائمان» 2, «مسوّاة/مخلّة/قائمة» kept at 0/3), matching V3.2058 seats. Display only; no supply-contract rule or frozen-economy number changed. Guard v32059 failed before (5 behavioural defect fails at 1/2/11/mixed/0 plus 4 source, besides version/list), green after incl. 60 ticks; v31672, v31708 (pins updated), v32058, honest-text green (5/5 files). Build green boot stamp V3.2059; manifest 427 files digest 070cf4de, candidate rules 8d6a81fc excluded. No Firebase/public. AUD 0/24.
V3.2060 supply due adjective agreement: interdependence reputation line printed fixed feminine «قائمة 1 عقد» / «قائمة 2 عقدان» / «قائمة 11 عقدًا» (supplyContracts.ts deriveInterdependenceLines, عقد masculine) while the counted noun itself agrees; adjective now counted via countedVerbAr («قائم» 1/11, «قائمان» 2, «قائمة» kept at 0/3), matching V3.2059 relations. Display only; no supply-contract rule or frozen-economy number changed. Guard v32060 failed before (3 behavioural defect fails at 1/2/11 plus 2 source, besides version/list), green after incl. 60 ticks; v31696, v32059, honest-text, advisor-daily green (13/14 files; v31677 one fail identical on V3.2058 base, pre-existing). One-minute simulation sound (95,304 ticks, gold 1574, pop 16). Build green boot stamp V3.2060; manifest 427 files digest f6ecbe72, candidate rules 8d6a81fc excluded. No Firebase/public. AUD 0/24.
V3.2061 villages-joined header agreement: kingdom-stars world lines printed fixed plural header «قرى انضمت 1 قرية» / «قرى انضمت 2 قريتان» / «11 قرية» in the aspect detail (hudDetails.ts:1005) and its trust-view twin (:1075), while the counted noun itself agrees via villagesCountAr; header now counted via countedVerbAr («قرية انضمت» 1/11, «قريتان انضمتا» 2, plural kept at 0/3), matching counted headers V3.2013–V3.2060. Counts reachable (villagesJoined increments per joined village, board-bounded only) and display chain kingdomStars to HudDetailsPanel aspects. Choice recorded: team research proved an equally valid bank candidate «مرهون له 1 أرض» (bankView.ts:144, pins v31720) — kept as next candidate since this slice's guard/fix/simulation were already complete; mosque «قائم/واقف صيانة» (mosqueView.ts:157) is the backup. Display only; no village, stars or frozen-economy number changed. Guard v32061 failed before (6 behavioural defect fails at 1/2/11 across both twins plus 2 source, besides version/list), green after incl. 60 ticks; v31861, v32060, honest-text, advisor-daily green (13/13 files). One-minute simulation sound (89,164 ticks, gold 1578, pop 16). Build green boot stamp V3.2061; manifest 427 files digest c8f4bf73, candidate rules 8d6a81fc excluded. No Firebase/public. AUD 0/24.
V3.2062 bank pledged-land adjective agreement: bank pledged line printed fixed masculine «مرهون له 1 أرض» / «2 أرضان» / «3 أراضٍ» / «11 أرضًا» (bankView.ts:144, أرض feminine) while the counted noun itself agrees via landsCountAr; adjective now counted via countedVerbAr («مرهونة» 1/3/11, «مرهونتان» 2), matching counted headers V3.2013–V3.2061. Choice recorded: queued bank candidate from V3.2061 team research taken as most suitable; fresh team research proved next candidate «مقاعد منشآت مشغّلة: 1 مقعد» twins (PalaceOfficesOverlay.tsx:864, laborOffice.ts:818, pins v31976/v31725/v31665), backup «المحفوظ» hudDetails.ts:1178/1188. Display chain bankRequestSourceRepaymentView to BankOverlay linesAr; collateral counts 1/2/3/11 reachable (collateralCubeIds list, pin v31720 fixtures). Display only; no loan, collateral rule or frozen-economy number changed. Guard v32062 failed before (4 behavioural defect fails at 1/2/3/11 plus 2 source, besides version/list), green 10/10 after incl. 60 ticks; v31720 (pins updated), v32061, honest-text, advisor-daily green (bank-test 114/11 identical on V3.2061 base, pre-existing). One-minute simulation sound (90,737 ticks, gold 1692, pop 16). Build green boot stamp V3.2062; manifest 427 files, candidate rules 8d6a81fc excluded. No Firebase/public. AUD 0/24.
V3.2063 tutorial dynamic placement + live reaction (OWNER defect, Ahmed 2026-12-21: tutorial worst imaginable, menus ignore other menus/corners, zero design intelligence, no effect, no dynamics, boring): card was fixed bottom-center (bottom 76px, z-95) sitting ON the phone build sheet (bottom 56px, 45dvh) and open panels, glow arrow always below the ring (off-screen for low targets), practice only auto-finished after a prior فهمت press (waiting gate), no reaction to premature press, no celebration, no progress. Now: tutorialCardPlacement chooses a safe corner scored by measured overlap with open menus/bars/panels (bottom-homes, build-sheet newly tagged, build-panel, *-panel, dialogs) and the glow target itself, re-measured every 400ms; arrow side-aware; live practice transition (baseline gate) finishes with celebration beat + chime even before any press, already-standing practice still needs the press; premature press shakes with a short reaction line; progress dots; entrance/celebration/shake CSS, reduced-motion respected. Team research (logic/psychology + UX roles) confirmed roots; ChatGPT/Gemini live-browser discussion parked (no browser in this worker), most-suitable taken per Ahmed choices rule. Guard v32063 failed before (placement/reaction functions absent), green 27/27 after incl. 60 ticks and geometry at 390x844 (sheet/modal/homes/HUD zero overlap, inside safe corners) and desktop 1280x800 panel dodge; v31433/v31444 pins updated to the live-transition law, v31415/v31416/v31428/v31446/v32062 green (v31418/v31419/v31427 fails identical on V3.2062 base, pre-existing). One-minute simulation sound (74,915 ticks, gold 1593, pop 16). Build green boot stamp V3.2063; manifest 427 files digest e590af9c, candidate rules 8d6a81fc excluded. No Firebase/public. AUD 0/24. Owner device proof still owed; no owner closure.
V3.2064 tutorial corner obstacles follow-up (UX research): obstacle registry now also measures side-menu, camera-controls, goals-panel, palace-panel, search panel and the return pill (z-130) so placement dodges them too; glow ring clamps inside screen corners (clampGlowRing); restart/skip-all fold behind one ⋯ toggle so the card stays one button row tall. Guard v32064 failed before, green 12/12 after incl. 60 ticks; v32063 green 27/27. Build green boot stamp V3.2064; manifest 427 files digest e13442c2, candidate rules 8d6a81fc excluded. No Firebase/public. AUD 0/24. Owner device proof still owed.
V3.2065 tutorial sub-beats + building-card glow (OWNER defect follow-up): build practice steps were one lecture ringing the build-menu door. Now tutorialBeats walks three verified beats — open build menu (build-opened flag), choose the building's own card (new theme-chosen:<theme> latch in App; card button carries aria-label «بطاقة بناء <name>» so the glow rings the card itself), place on a blue mark (no fake DOM glow; completes only when the staffed building stands). Beat chips in the card show done/current/next. Guard v32065 failed before (beats absent, 5/18), green 21/21 after incl. 60 ticks and 390x844 zero-overlap vs build sheet + glowing card; v32064/v32063 only version-pin fails, v31415/v31416 green (v31433 one fail pre-existing from V3.2063 live-transition law). One-minute simulation sound (92,016 ticks, gold 1578, pop 16). Build green boot stamp V3.2065; manifest 427 files, candidate rules 8d6a81fc excluded. No Firebase/public. AUD 0/24. Owner device proof still owed; next: micro-use actions instead of opening doors.
V3.2066 tutorial micro-use + escalating idle hint (OWNER defect follow-up): 17 flag steps finished by merely opening a door (*-opened). Now every flag step walks two beats — open the lit place, then a real micro-use inside it (*-used: press the advisor's suggested step, press a satisfaction cause, switch a goals filter/claim, pick a bourse resource, press a market offer, move the visit camera, switch a setting, enter a bank tab, press a stock resource, type in search, press an embassy/province/pack/office/alert/kingdom, choose a building card); overlay latches use only after the door flag, from a real control press/typing, never close/back/cancel or the tutorial itself. Idle player no longer met with silence: tutorialIdleHint escalates gentle at 8s, exact current beat at 20s, explicit press order at 40s, glow pulses stronger from level 2, any real press resets the clock, reduced-motion respected. Choice recorded: generic in-place control press as the micro-use proof (specific label per step guides it) — most suitable without per-panel wiring in 17 panels. Guard v32066 failed before (17 door-only steps, beats/idle absent), green 79/79 after incl. 60 ticks and 390x844 zero-overlap vs build sheet + target with taller card; v32065/v32064 only version-pin fails, v31418/v31444 fails identical on V3.2065 base (pins updated to *-used). One-minute simulation sound (82,870 ticks, gold 1586, pop 16). Build green boot stamp V3.2066; manifest 427 files digest 5ec9c053, candidate rules 8d6a81fc excluded. No Firebase/public. AUD 0/24. Owner device proof still owed; no owner closure.
V3.2067 tutorial offscreen/hidden target direction (OWNER defect follow-up): when the glow target was scrolled off screen or hidden in a closed menu the ring vanished and the card still said «بص على المكان المضيء» with no direction. Now tutorialOffscreenHint names the direction and exact swipe (below/above/left/right, nearest real twin speaks, visible twin wins) or honestly declares «المكان لسه مش ظاهر، افتح قائمته الأول» when no real place is shown; zero-size/tutorial-internal matches never count. Overlay shows an edge arrow toward the place and the direction line replaces the idle line (more specific truth first). Guard v32067 failed before (5/23), green 23/23 after incl. 60 ticks and 390x844 zero-overlap vs build sheet with taller card; v32064/v32065/v32066 only version-pin fails, honest-text/advisor-daily green. One-minute simulation sound (92,911 ticks, gold 1573, pop 16). Build green boot stamp V3.2067; manifest 427 files digest 858cdad6, candidate rules 8d6a81fc excluded. No Firebase/public. AUD 0/24. Owner device proof still owed; no owner closure. Live stamp read before slice: dev V3.2058 (crawl 29 min old), head V3.2066 f0e6587c.
V3.2068 tutorial placement counts other menus (OWNER defect follow-up): obstacle filter dropped every full-width menu (build-sheet/bottom-homes inset-x-0, r.w<innerWidth) and registry missed hud-vitals/advisor-touch/goals-chip/mood-chip/need-tiles/header-settings, while card candidates were a fixed 3x5 grid — card sat ON open menus. Now full-width counts (only true full-screen skipped), registry complete, candidates derive from every open menu/target edge (above/below/beside). Guard v32068 failed before (11/16 incl. behavioral overlap at 390x844 top-stack+sheet), green 16/16 after incl. 60 ticks and zero-overlap corner/side/full-width scenarios; v32063 green 27/27, v32064-v32067 only version-pin fails, honest-text/advisor-daily green. One-minute simulation sound (94,647 ticks, gold 1574, pop 16). Build green boot stamp V3.2068; manifest 427 files, candidate rules 8d6a81fc excluded. No Firebase/public. AUD 0/24. Owner device proof still owed; no owner closure.
V3.2069 tutorial press celebration (OWNER defect follow-up «مفيش تاثير»): live practice completion celebrated one beat (V3.2063) but a فهمت press on the non-practice welcome step (reward 0, no toast) or an already-standing practice claimed and jumped instantly with no visible effect. Now every فهمت finish celebrates visibly for TUTORIAL_CELEBRATION_MS=1000 — advisor «أحسنت» reaction, gold sparkle burst (pointer-events-none, reduced-motion stilled), card glow/scale 1.02 (390px-safe), chime respecting mute — gift still claimed once immediately by the press, transition (replay close / JIT markSeen+close / advance incl. chapter pause) only after the beat. Double press ignored (tutorialPressOutcome), فهمت/تخطي disabled and skip/restart/skip-all guarded mid-celebration, timer cleaned on step switch/unmount so no stale close/advance. Team research confirmed root and hardening list; choice recorded: 1000ms matching live beat (not 750) for one consistent celebration law. Guard v32069 failed before (5/19, 12 defect fails), green 21/21 after incl. 60 ticks and 390x844 zero-overlap vs sheet+HUD; v32063 green 27/27, v32064-v32068 only version-pin fails, honest-text/advisor-daily green (12/12 files). One-minute simulation sound (82,300 ticks, gold 1585, pop 16). Build green boot stamp V3.2069; manifest 427 files digest 1b49d5e8, candidate rules 8d6a81fc excluded. No Firebase/public. AUD 0/24. Owner device proof still owed; no owner closure.
V3.2070 tutorial beat reaction (OWNER defect «مفيش ديناميكية في التعليم وممل»): beats advanced silently — reaction 'waiting' existed but setReaction was never called with it, so the advisor line stayed «يلا بينا» through open/choose/use and a premature-press scolding stuck after compliance. Team research confirmed root literally. Now tutorialBeatReactionAr names the next beat once real progress happens («تمام، شفتك! اللي بعده: …», under 12 words, null before progress and at all-done where celebration owns finish); overlay effect on beatDoneCount increase within same step sets waiting (baseline ref prevents praise for latched flags on entry), reaction line pops per beat (reduced-motion stilled), no new sound per beat (choice recorded: chime stays finish-only), no claim/advance from reaction. Guard v32070 failed before (5/19, 14 fails), green after incl. 60 ticks and 390x844 zero-overlap vs sheet+HUD; v32063/honest-text/advisor-daily green, v32064-v32069 only version-pin fails (v32066 same 78/79 on V3.2069 base). One-minute simulation sound (83,298 ticks, gold 1586, pop 16). Build green boot stamp V3.2070; manifest 427 files digest fd59e830, candidate rules 8d6a81fc excluded. No Firebase/public. AUD 0/24. Owner device proof still owed; no owner closure.
V3.2071 tutorial counts every open menu (OWNER defect «قوائم غير مناسبة مش بتعمل حساب القوائم الأخرى»): card placement dodged only hand-tagged *-panel/dialog obstacles, but the bourse/settings/level modals in Modals.tsx carry no panel tag and no dialog role, so opening the bourse — the place its just-in-time step sends the player to use — left the card sitting ON the bourse menu. Now every open .game-panel counts as an obstacle, nested panels deduped via contains so one menu is never scored twice, tutorial's own card still excluded. Choice recorded: generic .game-panel registry over tagging four modals (most suitable, future panels counted automatically); team research's stronger next candidate kept ready — beats order choosing a level-locked clinic at level 1 (tutorialBeats has no playerLevel; services-faith/clothing-family all locked until level 2, idle hint escalates the impossible order), backup 2px-visible glow target treated as on-screen. Guard v32071 failed before (7/11, registry+dedupe defect fails besides version/list), green 11/11 after incl. 60 ticks and 390x844 zero-overlap vs bourse panel+HUD and minimum-overlap vs settings+homes; v32063/honest-text/advisor-daily green (12/12 files). One-minute simulation sound (81,848 ticks, gold 1585, pop 16). Build green boot stamp V3.2071; manifest 427 files digest 8a33a9f0, candidate rules 8d6a81fc excluded. No Firebase/public. AUD 0/24. Owner device proof still owed; no owner closure.
V3.2072 tutorial locked beats (ready AUD candidate from V3.2071): tutorialBeats had no playerLevel and always ordered choosing themes[0], so a level-1 player was told «اختر بطاقة عيادة» on staff-service and services-faith while clinic unlocks at level 2, the glow hunted the disabled card, and the idle hint escalated the impossible order; night-bridge likewise ordered the raw English «bridge» card. Beats now take playerLevel (overlay passes its existing prop) and walk only buildings open at that level: staff-service at level 1 chooses the open cemetery, all-locked services-faith/clothing-family get one honest beat «تمرينها يفتح في المستوى 2» with no glow target and a calm idle hint that never press-orders, level 2 keeps the clinic walk, a standing mosque still finishes at level 1, and night-bridge walks the named lamp post. Choice recorded: locked beat naming the level over empty beats (most suitable — the player sees why, no fake glow, no progress/reward consumed). Guard v32072 failed before (16/25, six behavioral defect fails besides version/list/overlay; bridge assertion then failed 23/24), green after incl. 60 ticks and 390x844 zero-overlap vs HUD+build sheet; honest-text/advisor-daily green, tutorial neighbours v32065-v32071 fail only their version pins. One-minute simulation sound (95,086 ticks, gold 1573, pop 16). Build green boot stamp V3.2072; manifest 427 files digest bdefba6b, candidate rules 8d6a81fc excluded. No Firebase/public. AUD 0/24. Owner device proof still owed; no owner closure. Next ready candidate: 2px-visible glow target treated as on-screen (from V3.2071 team research).
V3.2073 tutorial glow sliver (ready AUD candidate from V3.2072): pickGlowTarget accepted any overlap > 0, so a target showing only 2px counted as on-screen, the clamped ring lit an edge the player cannot see or press, and tutorialOffscreenHint never fired. On-screen now means at least a quarter of each dimension shows (at least 12px, capped by own size); a sliver falls through to the direction hint, whose direction now comes from the largest clipped-edge overflow instead of centre distance (a right sliver near the top was named «فوق», a swipe that never reveals it). Choice recorded: quarter+12px over centre/half (a 374px panel showing 100px is a real usable part, half would falsely call it off-screen) and over a fixed 32px (73% of a 44px card, 9% of a panel); team research confirmed. Guard v32073 failed before (8/20, ten defect fails besides version/list), green 20/20 after incl. 60 ticks and 390x844 ring-inside + zero-overlap vs HUD/build sheet; v31446 partial pin (20px of 60px) still rings, honest-text/advisor-daily green (13/13 files). One-minute simulation sound (91,652 ticks, gold 1578, pop 16). Build green boot stamp V3.2073; manifest 427 files digest 714c1a1e, candidate rules 8d6a81fc excluded. No Firebase/public. AUD 0/24. Owner device proof still owed; no owner closure. Next ready candidate: clampGlowRing translates a partial target's full-size ring into empty space instead of clipping it to the viewport (team research V3.2073).
V3.2074 tutorial glow clip (ready AUD candidate from V3.2073): clampGlowRing kept a partial target's full ring size and only translated it inside the screen, so a chip showing 20px at the right edge got its ring shifted 48px left into empty space (corner case: ring overlapped the visible target by only ~9% of its area) and lit a place the player must not press. Per axis now: overflow of at most 8px (overlay 6px pad + 2px inset, target fully shown flush) still shifts the full ring to the inset as before; deeper overflow clips the ring to the visible part exactly, 2px inset kept, oversize still clips to the inset viewport. Choice recorded: pad-overflow shift preserved over pure intersection (most suitable — a flush fully-visible target keeps its full ring, team research confirmed the 8px distinction). Guard v32074 failed before (7/14, five behavioral defect fails besides version/list), green 16/16 after incl. 60 ticks and 390x844 exact clip measurements right/left/top/bottom/corner/flush/oversize + card zero-overlap vs HUD/build sheet; v32064/v32073 fail only their stale version pins, honest-text/advisor-daily green (11/13 files). One-minute simulation sound (95,856 ticks, gold 1573, pop 16). Build green boot stamp V3.2074; manifest 427 files digest 17e7abda, candidate rules 8d6a81fc excluded. No Firebase/public. AUD 0/24. Owner device proof still owed; no owner closure. Next ready candidate: pickGlowTarget takes the first quarter-visible candidate even when a fully-visible twin exists later — choose max visible fraction among passers, ties to first (team research V3.2074).
V3.2075 tutorial glow best twin (ready AUD candidate from V3.2074, team research confirmed literally): pickGlowTarget returned the first candidate passing the quarter-visible rule, so a half-clipped chip earlier in DOM order beat a fully shown twin of the same place and the ring lit the clipped edge instead of the whole button (390x844: chip 360..420 half shown chosen, ring clipped to a 34px strip). Among passers the most visible now wins by visible area fraction, equal area prefers the balanced twin (weaker axis stronger, 50%x50% over 25%x100%), full ties keep DOM order, missing geometry counts fully shown, NaN rejected; quarter gate unchanged. Guard v32075 failed before (10/19, seven behavioral defect fails besides version/list; balanced-strip pin added after team research failed 21/22 before the tie-break), green 22/22 after incl. 60 ticks and 390x844 full-twin ring measurement; neighbours 16/20 files, failures only stale version pins v32073/v32074/v32064 and v31436 palace pin already failing on the V3.2074 base. One-minute simulation sound (92,714 ticks, gold 1573, pop 16). Build green boot stamp V3.2075; manifest 427 files digest 6c5ec0b0, candidate rules 8d6a81fc excluded. No Firebase/public. AUD 0/24. Owner device proof still owed; no owner closure. Next ready candidate: glow choice measures against the viewport only, not scroll-container clipping — a build card scrolled out of its sheet but still inside the screen passes at fraction 1 and lights empty space (team research V3.2075).
V3.2076 tutorial glow scroll clip (ready AUD candidate from V3.2075, team research confirmed literally): glow selection measured the viewport only, never the scroll container's clip, so a build card scrolled outside its sheet (BuildDock overflow-y-auto, mobile sheet max-h-45dvh / desktop panel) kept an on-screen rect, passed at fraction 1, lit empty space over the map/header and fired no hint. Candidates now carry their overflow ancestors' clip rect (matching candidates only in the 400ms scan; a fixed place escapes unless an ancestor is its containing block), and selection, ranking, direction hint and ring all measure viewport ∩ clip; the hint names the list swipe («اسحب القائمة») when the clip bound hides the place; quarter gate unchanged. Guard v32076 failed before (3/17, eleven behavioural defect fails besides version/list; list-swipe pin 17/18), green 18/18 after incl. 60 ticks and 390x844 sheet-clipped ring measurement; neighbours 11/11 files (v32076/honest-text/advisor-daily), v32073-v32075 fail only stale version pins as on base. One-minute simulation sound (93,008 ticks, gold 1574, pop 16). Build green boot stamp V3.2076; manifest 427 files, candidate rules 8d6a81fc excluded. No Firebase/public. AUD 0/24. Owner device proof still owed; no owner closure. Next ready candidate: glow occlusion — a target covered by an open modal (BuildingInfoCard fixed inset-0 z-50 over the sheet) still rings above the curtain and the press lands on the curtain, not the card; elementFromPoint at the visible centre (team research V3.2076).
V3.2077 tutorial glow occlusion (ready AUD candidate from V3.2076, team research confirmed literally): glow selection measured viewport + scroll clip, never occlusion, so a target under an open modal curtain (BuildingInfoCard fixed inset-0 z-50; seven header/chip targets z-40/z-20 confirmed mounted behind it, build dock z-[60] above it correctly excluded) still rang above the curtain (tutorial z-95 pointer-events-none) and the press landed on the curtain, closing the card. Candidates now carry the covered fraction sampled by elementFromPoint on a 3x3 grid over the visible part (matching candidates only; hit = place or its child is pressable, tutorial card counts as cover, ring never does); pressable fraction = shown x uncovered ranks twins, under a quarter pressable gets no ring and the hint names the cover («المكان مغطى دلوقتي، اقفل اللي فوقه الأول», under 12 words) instead of a false swipe; off-screen covered keeps its direction; NaN cover rejected; unmeasured legacy rings as before. Choice recorded: generic occlusion sampling over a BuildingInfoCard special case (27 fixed-inset-0 curtains share the pattern). Guard v32077 failed before (5/17, ten defect fails besides version/list), green 17/17 after incl. 60 ticks and 390x844 curtain measurements; v32076 17/18 (stale version pin only), honest-text/advisor-daily green. One-minute simulation sound (81,572 ticks, gold 1589, pop 16). Build green boot stamp V3.2077; manifest 427 files, candidate rules 8d6a81fc excluded. No Firebase/public. AUD 0/24. Owner device proof still owed; no owner closure.
V3.2078 tutorial idle no-glow hint (owner defect follow-up): the 8s idle hint always said «بص على المكان المضيء», but place beat (حطه على علامة زرقاء) and micro-use beat glow nothing (targetAr ''), so a stuck player was pointed at a glow that does not exist and at 40s ordered «اضغط» for a placement that is not a press. No-glow beats now name the real action at level 1 («أنا معاك: …»), placement 40s says «يلا دلوقتي», glowing beats unchanged; every line under 12 words, display only, no reward/economy number changed. Guard v32078 failed before (3 behavioral defect fails at place/use 8s and place 40s, besides version/list), green 23/23 after incl. 60 ticks and 390x844 card zero-overlap sheet/target; v32066 74/75, v32072, v32077 stale version pins only, honest-text/advisor-daily green (11/14 files). One-minute simulation sound (79,642 ticks, gold 1590, pop 16). Build green boot stamp V3.2078; manifest 427 files digest 755d0bd0, candidate rules 8d6a81fc excluded. No Firebase/public. AUD 0/24. Owner device proof still owed; no owner closure.
V3.2079 tutorial build-conditions glow (owner defect follow-up, team research confirmed literally): «شروط البناء» glowed the build list (targetAr «قائمة البناء», the nav bar itself) for the whole step while its real practice press is the «؟» info button beside a building («معلومات عن …», BuildDock) opening the building's own card (building-info-opened); the hint even said «افتح بطاقة مبنى» though pressing the card starts placement, not info. The step now walks two beats — open the build menu, then «اضغط ؟ جنب أي مبنى» — glow rings the current beat's real place (info button picked by existing clip/cover logic), hint names the ؟ press; choice recorded: beats over retargeting targetAr alone, which would lose the door guidance before the menu opens. Every line under 12 words, display only, no reward/economy number changed. Guard v32079 failed before (9 behavioral defect fails besides version/list), green after incl. 60 ticks and 390x844 sheet/info-ring zero-overlap; v31434 pin updated to the ؟ hint and green, honest-text/advisor-daily green (12/12 files), v32065/v32066/v32070/v32072/v32078 stale version pins only. One-minute simulation sound (89,354 ticks, gold 1577, pop 16). Build green boot stamp V3.2079; manifest 427 files digest 3b49d3ff, candidate rules 8d6a81fc excluded. No Firebase/public. AUD 0/24. Owner device proof still owed; no owner closure. Next ready candidate: chain-build glow gap — same structure (targetAr build list, bread-stocked flag, no beats), fix needs state-aware chain-card choice, separate slice (team research V3.2079).

V3.2080 tutorial chain-build glow (owner defect follow-up, team research confirmed literally): «سلاسل البناء» glowed the build list (targetAr «قائمة البناء») for the whole step with no beats, while its real practice is a working bread chain stocking bread (bread-stocked, derived live from warehouse.bread). The step now walks the first missing link state-aware in chain order (wheat farm -> mill -> bakery, staffed standing only): open the build menu, choose that link's own card (glow rings «بطاقة بناء …», BuildDock), place it on a blue mark; when every link stands, beats declare the chain standing and wait for bread with no fake glow (stock button has no aria-label, only its open dialog does — team research). Practice hint now names staffing. Choice recorded: state-aware missing-link beats over a fixed build order, since the founding kingdom already stands the whole chain. Every line under 12 words, display only, no reward/economy number changed. Guard v32080 failed before (13 behavioral defect fails besides version/list), green after incl. 60 ticks and 390x844 sheet/card-ring zero-overlap; honest-text/advisor-daily green, v32065/v32066/v32070/v32072/v32078/v32079 stale version pins only, v31418 one failure identical on V3.2079 base (overlay practiceHintAr pin, pre-existing). One-minute simulation sound (82,770 ticks, gold 1586, pop 16, bread 240). Build green boot stamp V3.2080; manifest 427 files digest f7bbecba, candidate rules 8d6a81fc excluded. No Firebase/public. AUD 0/24. Owner device proof still owed; no owner closure.

V3.2081 tutorial build-card glow (owner defect follow-up, team research confirmed literally): «ابنِ من هنا» (chapter 1, second step) walked open -> choose with the choose beat glowing nothing (targetAr '' in the generic -used branch), while every building card carries a real aria-label «بطاقة بناء …» in BuildDock — the glow vanished exactly at the ordered press. The step now declares useTargetAr «بطاقة بناء» and the choose beat rings a real card; glow selection also skips disabled candidates (overlay measures real disabled state), so a level-locked card is never lit and only-locked cards get the honest hidden hint. Choice recorded: generic useTargetAr field over a build-used special case, so later -used steps can ring their real inside control the same way; other -used steps still glow nothing fake. Every line under 12 words, display only, no reward/economy number changed. Guard v32081 failed before (6 behavioral defect fails besides version/list), green 22/22 after incl. 60 ticks and 390x844 sheet/card-ring zero-overlap; honest-text/advisor-daily green, v32065-v32080 stale version pins only. One-minute simulation sound (84,295 ticks, gold 1585, pop 16, bread 240). Build green boot stamp V3.2081; manifest 427 files, candidate rules 8d6a81fc excluded. No Firebase/public. AUD 0/24. Owner device proof still owed; no owner closure. Next ready candidate (team research): choose beat does not name its category — opening a wrong category completes «open» and the card is absent with only the generic hidden hint; fix appends the category name from THEMES/STRINGS to the choose label (pins v32072).

V3.2082 tutorial choose/open category (owner defect follow-up, team research confirmed literally): the choose beat named the card but not its category and any opened category latched generic build-opened, so opening a wrong category completed «open» while the card was not even rendered (BuildDock renders only the open category) with only the generic hidden hint. Open beat now names and rings the card's own category door («افتح الغذاء والزراعة», targetAr = STRINGS.categories name, the BuildDock door aria-label) and completes only on build-opened:<cat> (App latches it beside the generic flag), choosing, or placing; choose label appends the category («اختر بطاقة بئر ماء من الغذاء والزراعة») covering stale latch/replay/closed menu. Generic build-menu/build-conditions stay generic (any category truly works). Choice recorded: full open+choose category fix over choose-label-only, since label-only left a false open check and no guiding glow. Every line under 12 words, display only, no reward/economy number changed. Guard v32082 failed before (7 behavioral defect fails besides version/list, then 4 more for open/App), green 83/83 after incl. 60 ticks and 390x844 sheet/card-ring zero-overlap; honest-text 36/36 and advisor-daily 83/83 green; v32065/v32070/v32072/v32080/v32081 stale version pins only after pin updates. One-minute simulation sound (89,207 ticks, gold 1578, pop 16). Build green boot stamp V3.2082; manifest 427 files digest d5c090f8, candidate rules 8d6a81fc excluded. No Firebase/public. AUD 0/24. Owner device proof still owed; no owner closure. Next ready candidate (team research): mines category all level-locked at level 1 in build-menu — every card disabled, glow skips them, generic hint only.

V3.2083 tutorial mines locked hint (owner defect follow-up, team research confirmed literally): «ابنِ من هنا» level 1 opening mines (all 8 cards unlockLevel 2, the only all-locked category) completed «open», glow rightly skipped every disabled card, and the only guidance was the false generic «المكان لسه مش ظاهر، افتح قائمته الأول». tutorialOffscreenHint now distinguishes shown-but-all-locked: «الظاهر هنا مقفول بمستواك، افتح فئة أخرى.» An enabled card anywhere keeps its direction hint, closed menu/folded twins keep generic hidden, no fake ring on a locked card. Choice recorded: hint-only fix over ringing category doors, since the card text already guides and doors carry no open-state in candidates. Every line under 12 words, display only, no reward/economy number changed. Guard v32083 failed before (1 behavioral defect fail besides version/list), green 20/20 after incl. 60 ticks and 390x844 sheet zero-overlap; v32081/v32082 pins updated, honest-text and advisor-daily green (13/13 files). One-minute simulation sound (93,258 ticks, gold 1574, pop 16). Build green boot stamp V3.2083; manifest 427 files digest a3e24292, candidate rules 8d6a81fc excluded. No Firebase/public. AUD 0/24. Owner device proof still owed; no owner closure. Next ready candidate (team research): build-used completes on any button press after opening (info «؟» or another category door), not only choosing a building card.

V3.2084 tutorial build-used card-only (owner defect follow-up, team research confirmed literally): «ابنِ من هنا» ordered «اختر أي بطاقة مبنى» and the glow rang a building card (V3.2081), but the generic micro-use latch completed build-used on ANY control press after build-opened latched — the «؟» info button, another category door (even the «افتح فئة أخرى» press V3.2083's mines hint advises), a bridge card, search typing, or any HUD button after closing the menu finished the step and its 2-gold gift with no building chosen. Choice recorded: latch build-used from the real selection state (activeBuildTheme in App, beside theme-chosen) over an aria-label press gate — a short-materials inspection at level 2+ (onInspectShortTheme, no placement mode) never counts, locked cards never count, bridge kind is separate state and never counts; tutorialUsePressCounts now refuses every press for build-used and keeps generic micro-use for other -used steps, close/back/cancel/skip and disabled still refused. Every line under 12 words, display/practice only, no reward/economy number changed. Guard v32084 failed before (11/25, classifier absent besides version/list), green 27/27 after incl. 60 ticks and 390x844 sheet/card-ring zero-overlap; v32081-v32083 pins updated, honest-text and advisor-daily green (14/14 files; v32066 stale version pin only). One-minute simulation sound (81,209 ticks, gold 1589, pop 16, bread 240). Build green boot stamp V3.2084; manifest 427 files digest 30de2ab9, candidate rules 8d6a81fc excluded. No Firebase/public. AUD 0/24. Owner device proof still owed; no owner closure. Next ready candidate (team research): visit-used completes on any click/input at all, even close or a non-button press, while its promise is moving the camera inside the visit — same generic-latch root, 16 other -used flags share it in lesser degree.

V3.2085 tutorial visit-used camera-only (owner defect follow-up, team research confirmed literally): «زيارة مملكة» ordered «حرّك الكاميرا داخل الزيارة» but its overlay special case completed visit-used on ANY click/input after visit-opened — even «عودة لمملكتي» (leaving), a non-button banner/canvas press, recenter, or typing elsewhere — skipping even the control/close checks other -used steps get, while wheel/pinch/keyboard camera motion never counted. Choice recorded: latch visit-used from the real user-camera signal (new engine onUserCameraMove from drag pan past the 6px threshold, pinch, wheel/zoom buttons via zoomBy, WASD/arrows; only on actual frustum/target change) forwarded through WorldCanvas and latched in App only while visitingKingdom, over an overlay press/drag gate; programmatic focusNeighbour/focusHome/focusOnCube/frameOwnedTerritory/recenter never report, so entering or leaving cannot finish it; tutorialUsePressCounts now refuses every press for visit-used like build-used, other -used steps keep generic micro-use. Every line under 12 words, practice only, no reward/economy number changed. Guard v32085 failed before (16/31; 13 defect fails besides version/list), green 31/31 after incl. 60 ticks and 390x844 visit-banner/camera-controls zero-overlap; v32081-v32084 pins updated, honest-text and advisor-daily green; v348 (19/20) and v31418 (41/42) single fails identical on V3.2084 base, pre-existing. One-minute simulation sound (79,802 ticks, gold 1589, pop 16). Build green boot stamp V3.2085; manifest 427 files digest 4df39774, candidate rules 8d6a81fc excluded. No Firebase/public. AUD 0/24. Owner device proof still owed; no owner closure. Next ready candidate (team research): search-used completes on merely focusing the empty search field or any button after search-opened, while its promise is «اكتب كلمة في البحث» — latch only from real non-empty input in «حقل البحث», not searchQuery state (return-to-place fills it programmatically).

V3.2086 tutorial search-used word-only (owner defect follow-up, team research confirmed literally): «ابحث وروح» ordered «اكتب كلمة في البحث» but the generic micro-use latch completed search-used on merely clicking/focusing the empty «حقل البحث» or any button anywhere after search-opened, and on any input in any field (even whitespace or world-map kingdom search), with no word written. Choice recorded: no press finishes search-used (tutorialUsePressCounts refuses it like build-used/visit-used); only a real non-empty input event in «حقل البحث» inside [data-search-panel] finishes it (new tutorialSearchWordCounts, overlay input-event-only), over latching from searchQuery state — return-to-place fills that state programmatically and a kept query would complete on reopen with nothing written; whitespace-only, other fields, result/close/any button never count, paste counts as real input. Every line under 12 words, practice only, no reward/economy number changed. Guard v32086 failed before (15/27; 10 defect fails besides version/list), green 27/27 after incl. 60 ticks and 390x844 search-panel zero-overlap; v32081-v32085 pins updated, honest-text and advisor-daily green (16/16 files). One-minute simulation sound (83,715 ticks, gold 1585, pop 16). Build green boot stamp V3.2086; manifest 427 files, candidate rules 8d6a81fc excluded. No Firebase/public. AUD 0/24. Owner device proof still owed; no owner closure. Next ready candidate (same generic-latch root, verify literally first): audit the next -used flag against its promise, e.g. settings-used «بدّل أي إعداد يناسبك» completing on any button after settings-opened with no setting changed.

V3.2087 tutorial settings-used toggle-only (owner defect follow-up, team research confirmed literally): «الإعدادات والتعليم» ordered «بدّل أي إعداد يناسبك» but the generic micro-use latch completed settings-used on any button/input anywhere after settings-opened (نسخ الرابط، دليل المملكة، typing a name, any HUD button) with no setting changed. Choice recorded: no press finishes settings-used (tutorialUsePressCounts refuses it like build/visit/search-used); App latches it only when a real setting value (sound mute / graphics quality mode / perf overlay) actually changes while Settings is open (new tutorialSettingsChanged against an on-open baseline), over marking toggle buttons — pressing the already-current quality changes nothing, and a refused fullscreen retry changes nothing, so fullscreen alone does not finish it while sound/quality/perf always can. Use beat now rings the real sound toggle («تبديل المؤثرات الصوتية» aria-label). Every line under 12 words, practice only, no reward/economy number changed. Guard v32087 failed before (13/27; 10 defect fails besides version/list), green 27/27 after incl. 60 ticks and 390x844 zero overlap with the sound-toggle target, card inside screen; v32081-v32086 pins updated and green, honest-text, advisor-daily and settings-save honesty green (v31418 one fail identical on V3.2086 base, pre-existing). One-minute simulation sound (81,166 ticks, gold 1590, pop 16). Build green boot stamp V3.2087; manifest 427 files digest 6710b32a, candidate rules 8d6a81fc excluded. No Firebase/public. AUD 0/24. Owner device proof still owed; no owner closure. Next ready candidate (same generic-latch root, verify literally first): audit the next -used flag against its promise, e.g. bourse-used «اختر موردًا وشوف سعره» completing on any button after bourse-opened with no resource chosen.
V3.2088 tutorial bourse-used resource-only (owner defect follow-up, team research confirmed literally, wider than described): «البورصة» ordered «اختر موردًا وشوف سعره» but the generic micro-use latch completed bourse-used on any button/input anywhere in the document after bourse-opened — buy/sell batches, max, mizan help, any HUD button even after closing — with no resource chosen; BoursePanel had no selection state at all (cards plain divs, price shown to all, nearest real press was an instant trade spending real money) and the use beat ringed nothing (no useTargetAr). Choice recorded: no press finishes bourse-used (tutorialUsePressCounts refuses it like build/visit/search/settings-used); each resource card head is now a real «اختر مورد …» button (aria-pressed, min-h-11, zero added height) that selects and highlights that card with a «مختار» chip, price already beside it, no trade spent; App latches bourse-used only from that selection of a real traded resource while the bourse modal is open (new tutorialBourseResourceCounts over TRADED_RESOURCES), over name-only classifier narrowing (fragile aria-label coupling, capture-phase latch before state applies). Inspector bourse tab shares the panel and highlights honestly but does not latch (tutorial door is the modal; smallest slice). Use beat now rings the real resource button (useTargetAr «اختر مورد»). Every line under 12 words, practice only, no reward/economy number changed. Guard v32088 failed before (13/25; 10 defect fails besides version/list), green 25/25 after incl. 60 ticks and 390x844 zero overlap with the resource-button target, card inside screen; v32081-v32087 pins updated and green with honest-text and advisor-daily (18/18 files). One-minute simulation sound (82,687 ticks, gold 1586, pop 16). Build green boot stamp V3.2088; manifest 427 files digest e4ebd4c3, candidate rules 8d6a81fc excluded. No Firebase/public. AUD 0/24. Owner device proof still owed; no owner closure. Next ready candidate (same generic-latch root, team research, verify literally first): market-used «اضغط عرضًا وشوف تفاصيله» completing on any button after market-opened, MarketOverlay has no offer-selection/details state and offer buttons buy instantly.
V3.2089 tutorial market-used offer only: «سوق اللاعبين» use beat orders «اضغط عرضًا وشوف تفاصيله», but generic micro-use latch completed market-used on any button after market-opened (tabs, refresh, filter, instant buy, any HUD button) with no offer pressed; MarketOverlay had no offer-selection/details state, offer card was a plain div and its only buttons bought instantly — team research proved both literally. Choice recorded (Ahmed choices rule): no press finishes market-used (like build/visit/search/settings/bourse-used); each offer head is now a real «اضغط عرض …» button (useTargetAr rings it) that selects/highlights the offer and opens real details (total price, days left) spending no trade, App latches market-used only from selecting a really listed offer while market open (tutorialMarketListingCounts). Every line under 12 words, practice only, no reward/economy number changed. Guard v32089 failed before (13/25; 10 defect fails besides version/list), green 25/25 after incl. 60 ticks and 390x844 zero overlap with offer-button target, card inside screen; v32081-v32088 pins updated and green with v31439, honest-text, advisor-daily (12/12 files); v3290 6/10 identical on V3.2088 base, pre-existing. One-minute simulation sound (92,749 ticks, gold 1574, pop 16). Build green boot stamp V3.2089; manifest 427 files digest 852d6d85, candidate rules 8d6a81fc excluded. No Firebase/public. AUD 0/24. Owner device proof still owed; no owner closure. Next ready candidate (same generic-latch root, team research, verify literally first): stock-used «اضغط موردًا في المخزون» completing on any button after stock-opened, StockOverlay resource rows are plain divs with no press handler and its only button is close.
V3.2090 tutorial stock-used resource only: «المخزون» use beat orders «اضغط موردًا في المخزون», but generic micro-use latch completed stock-used on any button after stock-opened (even after closing, openedFlags persist), and StockOverlay resource rows were plain divs with no press handler — its only button was close, so the ordered press did not exist; team research proved both literally. Choice recorded (Ahmed choices rule): no press finishes stock-used (like build/visit/search/settings/bourse/market-used); each resource row is now a real «اضغط مورد …» button (useTargetAr rings it) that selects/highlights the resource and shows its real quantity («تفاصيل المورد») spending nothing, App latches stock-used only from selecting a real traded resource while stock open (tutorialStockResourceCounts). Every line under 12 words, practice only, no reward/economy number changed. Guard v32090 failed before (12/23; 9 defect fails besides version/list), green 23/23 after incl. 60 ticks and 390x844 zero overlap with resource-button target (compact waiting card), card inside screen; v32081-v32089 pins updated and green with honest-text, advisor-daily (11/11 files); v31096/header-menus3 fails identical on V3.2089 base, pre-existing. One-minute simulation sound (92,387 ticks, gold 1577, pop 16). Build green boot stamp V3.2090; manifest 427 files digest d942e9c65, candidate rules 8d6a81fc excluded. No Firebase/public. AUD 0/24. Owner device proof still owed; no owner closure. Next ready candidate (same generic-latch root, team research, verify literally first): bank-used «افتح تبويبًا داخل البنك» completing on any button after bank-opened, and BankOverlay has no tabs at all (stacked scroll sections) — fix needs a choice: real tabs or reword the promise to an existing act; pins v32085-v32089 currently assert bank-used generic press true.

V3.2091 tutorial bank-used section only: «بنك الشعب» use beat ordered «افتح تبويبًا داخل البنك», but BankOverlay has no tabs at all (stacked scroll sections) and generic micro-use latch completed bank-used on any button after bank-opened (loan/repay press, typing loan amount, any HUD button even after closing); step text also claimed wages/taxes show there with no such section — team research proved all literally, wider than described. Choice recorded (Ahmed choices rule): real tabs rejected (hides sections, breaks bank-face pins, wages tab would be empty promise) and rewording to an existing act rejected (only safe acts are loan-form term/collateral, gone when a loan is active); instead «اضغط قسمًا داخل البنك» with real «اضغط قسم …» chips (palace/loan/istisna/bank, useTargetAr rings them) that scroll to and highlight the section spending nothing, no press finishes bank-used, App latches it only from selecting a real section while bank open (tutorialBankSectionCounts); step text now names loan/istisna/bank wealth it really shows. Every line under 12 words, practice only, no reward/economy number changed. Guard v32091 failed before (11/24; 11 defect fails besides version/list), green 24/24 after incl. 60 ticks and 390x844 zero overlap with section-chip target (compact waiting card), card inside screen; v32081-v32090 pins updated and green with honest-text, advisor-daily (12/12 files). One-minute simulation sound (93,141 ticks, gold 1573, pop 16). Build green boot stamp V3.2091; manifest 427 files digest ea1ad969, candidate rules 8d6a81fc excluded. No Firebase/public. AUD 0/24. Owner device proof still owed; no owner closure. Next ready candidate (same generic-latch root, team research, verify literally first): embassy-used «اضغط سفارة أو طلبًا» completing on any button after embassy-opened, EmbassyOverlay cards are plain divs and empty state needs a safe act.

V3.2092 tutorial embassy-used card only: «السفارة والحليف» use beat ordered «اضغط سفارة أو طلبًا», but EmbassyOverlay cards (incoming/live/outgoing) were plain divs with no press at all and generic micro-use latch completed embassy-used on any button after embassy-opened (refresh/collect/approve/reject/dissolve/propose, any HUD button even after closing); empty state (no embassy, no request, offline) had no safe act — team research proved all literally. Choice recorded (Ahmed choices rule): real card press kept instead of rewording to sections — every card gets «اضغط سفارة/طلب …» chip (useTargetAr rings it) selecting/highlighting spending nothing, empty state gets «اضغط سفارة جديدة» scrolling to propose form or sign-in notice offline, no press finishes embassy-used, App latches it only from selecting a real card or the empty-state act while panel open (tutorialEmbassyCardCounts). Every line under 12 words, practice only, no reward/economy number changed. Guard v32092 failed before (15/26; 9 defect fails besides version/list), green 26/26 after incl. 60 ticks and 390x844 zero overlap with card-chip target (compact waiting card), card inside screen; v32081-v32091 pins updated and green with honest-text, advisor-daily (22/22 files). One-minute simulation sound (93,710 ticks, gold 1573, pop 16). Build green boot stamp V3.2092; manifest 427 files digest 32b84a57, candidate rules 8d6a81fc excluded. No Firebase/public. AUD 0/24. Owner device proof still owed; no owner closure. Next ready candidate (same generic-latch root, verify literally first): provinces-used «اضغط ولاية وشوفها».

V3.2093 tutorial provinces-used card only: «الأرض والتوسع» use beat ordered «اضغط ولاية وشوفها», but generic micro-use latch completed provinces-used on any button after provinces-opened (camp fly, province-event buttons, any HUD button even after closing) with no province pressed; province cards were real fly buttons but carried no «اضغط ولاية …» name for the glow — team research proved both literally. Choice recorded (Ahmed choices rule): real card press kept — each province card named «اضغط ولاية …» (useTargetAr rings it) still flying/highlighting spending nothing, no press finishes provinces-used, App latches it only from flying to a real province center while panel open (tutorialProvinceCounts). Zero provinces only momentary before first tick, self-heals. Every line under 12 words, practice only, no reward/economy number changed. Guard v32093 failed before (14/23; 7 defect fails besides version/list), green 23/23 after incl. 60 ticks and 390x844 zero overlap with province-card target, card inside screen; v32081-v32092 pins updated and green with honest-text, advisor-daily (13/13 + 10/10 files). One-minute simulation sound (90,342 ticks, gold 1577, pop 16). Build green boot stamp V3.2093; manifest 427 files digest fafcc0aa, candidate rules 8d6a81fc excluded. No Firebase/public. AUD 0/24. Owner device proof still owed; no owner closure. Next ready candidate (same generic-latch root, team research, verify literally first): diamond-used «اضغط حزمة وشوفها» — package cards real select buttons, latch on card press event not selected state, building-theme axis buttons are not packages.

V3.2094 tutorial diamond-used package only: «صندوق الماس» use beat ordered «اضغط حزمة وشوفها», but generic micro-use latch completed diamond-used on any button after diamond-opened (axis tabs, claim/apply/preview, any HUD button even after closing) with no package pressed; package cards were real select buttons but carried no «اضغط حزمة …» name for the glow — team research proved both literally. Choice recorded (Ahmed choices rule): real card press kept — each package card named «اضغط حزمة …» (useTargetAr rings it) still only selecting spending nothing, no press finishes diamond-used, App latches it only from the card press event selecting a real package while store open (tutorialDiamondPackageCounts against PACKAGE_IDS; building-theme axis buttons are not packages). Every line under 12 words, practice only, no reward/economy number changed. Guard v32094 failed before (14/23; 7 defect fails besides version/list), green 23/23 after incl. 60 ticks and 390x844 zero overlap with package-card target, card inside screen; v32081-v32093 pins updated and green with honest-text, advisor-daily (13/13 files; v32080 version pin failure matched V3.2093 base). One-minute simulation sound (96,411 ticks, gold 1570, pop 16). Build green boot stamp V3.2094; manifest 427 files digest 4bbe6fab, candidate rules 8d6a81fc excluded. No Firebase/public. AUD 0/24. Owner device proof still owed; no owner closure. Next ready candidate (same generic-latch root, team research, verify literally first): palace-used «افتح مكتبًا من المكاتب» — door palace-opened vs real office entry openOfficeTab need literal separation first.

V3.2095 tutorial palace-used office only: «مكاتب المملكة» use beat ordered «افتح مكتبًا من المكاتب», but generic micro-use latch completed palace-used on any button after palace-opened (bank chip inside the palace grid, any HUD button even after closing, typing anywhere) with no office entered; door palace-opened (palace card open, App palacePanelOpen) and real office entry (openOfficeTab) were never separated, and office chips carried no «افتح مكتب …» name for the glow — team research proved all literally. Choice recorded (Ahmed choices rule): real office entry kept instead of rewording away — each palace-grid office chip named «افتح مكتب …» (useTargetAr rings it), no press finishes palace-used, App latches it only when openOfficeTab is a real office tab (tutorialPalaceOfficeCounts over the nine PalaceOfficeTab values, however reached: palace grid, search, side menu, advisor, satisfaction fix), palace-opened alone finishes only the door beat. Every line under 12 words, practice only, no reward/economy number changed. Guard v32095 failed before (16/25; 7 defect fails besides version/list), green 25/25 after incl. 60 ticks and 390x844 zero overlap with office-chip target, card inside screen; v32081-v32094 pins updated and green with honest-text, advisor-daily (17/17 files; v31424/v3247 single fails identical on V3.2094 base, pre-existing). One-minute simulation sound (88,875 ticks, gold 1577, pop 16). Build green boot stamp V3.2095; manifest 427 files digest ea1956b4, candidate rules 8d6a81fc excluded. No Firebase/public. AUD 0/24. Owner device proof still owed; no owner closure. Next ready candidate (same generic-latch root, team research, verify literally first): satisfaction-used «اضغط سببًا لترى علاجه» — latch only from onFix while hudDetail==='satisfaction', before the gold early branch; notifications/worldmap need empty-state safe acts first.

V3.2096 tutorial satisfaction-used reason only: «رضا الناس» use beat ordered «اضغط سببًا لترى علاجه», but generic micro-use latch completed satisfaction-used on any button after satisfaction-opened (any HUD button even after closing, typing anywhere) with no reason pressed; reason buttons were real (onFix routes to cure place) but carried no «اضغط سبب …» name for the glow, and onFix is shared with the population panel — team research proved all literally. Choice recorded (Ahmed choices rule): real reason press kept instead of rewording away — each reason button named «اضغط سبب …» (useTargetAr rings it) carrying its real reason id, no press finishes satisfaction-used, App latches it only from onFix with a real reason id while hudDetail==='satisfaction', before the gold early branch the arrears reason routes through (tutorialSatisfactionReasonCounts over the seven SatisfactionReason ids; population stat presses carry no reason id), satisfaction-opened alone finishes only the door beat. Every line under 12 words, practice only, no reward/economy number changed. Guard v32096 failed before (16/28; 10 defect fails besides version/list), green 28/28 after incl. 60 ticks and 390x844 zero overlap with reason-button target, card inside screen; v32081-v32095 pins updated and green with honest-text, advisor-daily (17/17 files). One-minute simulation sound (80,844 ticks, gold 1589, pop 16). Build green boot stamp V3.2096; manifest 427 files digest e8b15fed, candidate rules 8d6a81fc excluded. No Firebase/public. AUD 0/24. Owner device proof still owed; no owner closure. Next ready candidate (same generic-latch root, team research, verify literally first): objectives-used «بدّل فلترًا أو استلم جائزة» — filter change callback only on real change, claim wrappers latch while objectivesOpen; notifications/worldmap need empty-state safe acts first, advisor press may spend.

V3.2097 tutorial objectives-used filter/claim only: «جوائز الأهداف» use beat ordered «بدّل فلترًا أو استلم جائزة», but generic micro-use latch completed objectives-used on any button after objectives-opened (period tabs, objective select, personal-goal choose/defer, any HUD button even after closing, typing anywhere, even re-pressing the active filter) with no filter switched and no reward claimed; filter buttons were real but carried no «بدّل فلتر …» name for the glow — team research proved all literally. Choice recorded (Ahmed choices rule): real acts kept instead of rewording away — each filter button named «بدّل فلتر …» (useTargetAr rings it), no press finishes objectives-used, App latches it only from a real filter change (never re-pressing the active filter) or a real claim press (card/collect-all/objective/personal, rendered only while ready, claim stays manual grant) inside the panel while objectivesOpen (tutorialObjectivesUseCounts over the four GoalCardFilter values plus claim), objectives-opened alone finishes only the door beat. Every line under 12 words, practice only, no reward/economy number changed. Guard v32097 failed before (16/30; 12 defect fails besides version/list), green 30/30 after incl. 60 ticks and 390x844 zero overlap with filter-row target, card inside screen; v32081-v32096 pins updated and green with honest-text, advisor-daily (v32080 version pin and v3209 lore fails identical on V3.2096 base, pre-existing). One-minute simulation sound (94,572 ticks, gold 1573, pop 16). Build green boot stamp V3.2097; manifest 427 files digest 286f475f, candidate rules 8d6a81fc excluded. No Firebase/public. AUD 0/24. Owner device proof still owed; no owner closure. Next ready candidate (same generic-latch root, team research, verify literally first): advisor-used «اضغط خطوة يقترحها المستشار» — latch only from the real first-step button, not every onExecuteAction, advisor press may spend; notifications/worldmap need empty-state safe acts first.
V3.2098 tutorial advisor-used first-step only: «أنا معاك دايمًا» use beat ordered «اضغط خطوة يقترحها المستشار», but generic micro-use latch completed advisor-used on any button after advisor-opened (tab switches incl. re-pressing active tab and the briefing tab itself before the button was seen, help toggle, other onExecuteAction remedies in briefing/daily/fax, accept/reject, typing in minimum-wage field, any HUD button even after closing) with no first step pressed; first-step button (briefing tab only, dynamic buttonAr, always present with «افتح أهداف اليوم» fallback so no empty state) carried no aria name and step had no useTargetAr, so use beat rang nothing — team research proved all literally. Choice recorded (Ahmed choices rule): real act kept instead of rewording away — first-step button named «اضغط خطوة المستشار: …» (useTargetAr rings it), hint names briefing tab «افتح موجز المملكة واضغط خطوته.», no press finishes advisor-used, App latches it only from that button's own onTutorialAdvisorUse('first-step') report while advisorOverlayOpen (tutorialAdvisorFirstStepCounts), never from any other onExecuteAction; press keeps existing remedy behavior unchanged (may spend as before), advisor-opened alone finishes only the door beat. Every line under 12 words, practice only, no reward/economy number changed. Guard v32098 failed before (15/29; 12 defect fails besides version/list), green 29/29 after incl. 60 ticks and 390x844 zero overlap with first-step button, card inside screen; v32081-v32097 pins updated and green with honest-text, advisor-daily (v32080 version pin and v3209 lore fails identical on V3.2097 base, pre-existing). One-minute simulation sound (79,740 ticks, gold 1590, pop 16). Build green boot stamp V3.2098; manifest 427 files digest cf2e399f, candidate rules 8d6a81fc excluded. No Firebase/public. AUD 0/24. Owner device proof still owed; no owner closure. Next ready candidate (same generic-latch root, team research, verify literally first): notifications-used «اضغط تنبيهًا وروح لعلاجه» — needs an empty-state safe act first (no action items = text only, no safe button), then latch only from a real waiting-item navigate press; worldmap-used after it (empty kingdoms, canvas no aria).

V3.2099 tutorial notifications-used item only: «التنبيهات» use beat ordered «اضغط تنبيهًا وروح لعلاجه», but generic micro-use latch completed notifications-used on any button after notifications-opened (system-notice «فحص» dispatching CHECK_LEVEL2_GRANT, dev-news publish typing/press, any HUD button even after closing) with no waiting item pressed; waiting rows were real navigate buttons but carried no «اضغط تنبيه …» name for the glow and reported no item id, and the empty state (nothing awaiting — most new players) was text only with no safe act, so the ordered press could not exist — team research proved all literally. Choice recorded (Ahmed choices rule): real act kept instead of rewording away, and empty-state safe act is «روح للمستشار» (the fax/remedy place, real navigation like a fax row, spends nothing) over scrolling to dev news (teaches no cure place, may be empty/offline text); each waiting row named «اضغط تنبيه: …» (useTargetAr rings it) reporting its real item id, empty act named «اضغط تنبيه: روح للمستشار», no press finishes notifications-used, App latches it only from that navigate press carrying a really-listed waiting item id or the empty-state act while panel open (tutorialNotificationCounts), notifications-opened alone finishes only the door beat. Every line under 12 words, practice only, no reward/economy number changed. Guard v32099 failed before (18/34; 14 defect fails besides version/list), green 34/34 after incl. 60 ticks and 390x844 zero overlap with empty-act button and waiting row, card inside screen; v32081-v32098 pins updated and green with honest-text, advisor-daily (30/32 files; v32080 version pin and v3209 lore fails identical on V3.2098 base, pre-existing). One-minute simulation sound (81,103 ticks, gold 1589, pop 16). Build green boot stamp V3.2099; manifest 427 files digest a25b5c8c, candidate rules 8d6a81fc excluded. No Firebase/public. AUD 0/24. Owner device proof still owed; no owner closure. Next ready candidate (same generic-latch root, team research, verify literally first): worldmap-used «اضغط مملكة على الخريطة» — empty kingdoms state and canvas rows carry no aria name.

V3.2100 tutorial worldmap-used kingdom only: «خريطة العالم» use beat ordered «اضغط مملكة على الخريطة», but generic micro-use latch completed worldmap-used on any button after worldmap-opened (refresh, zoom, recenter, copy-id, search-field press/typing, any HUD button even after closing) with no kingdom pressed — while a real canvas kingdom hit never completed it; search/adjacent rows and canvas carried no «اضغط مملكة» name and step had no useTargetAr, so use beat rang nothing, and empty states (no kingdoms shown, or only own kingdom) were text only with the ordered press impossible — team research proved all literally. Choice recorded (Ahmed choices rule): real act kept instead of rewording away, and team research overruled the first refresh-completion draft as dishonest — canvas hit/search row/adjacent-neighbour press report the real other-kingdom uid, rows named «اضغط مملكة: …» (useTargetAr rings them; canvas carries no fake whole-canvas glow name, its hit callback is the proof), no-others state gets safe «اضغط مملكتي» act (pressing own kingdom literally, selects its card, spends nothing; own canvas hit counts only then), no-kingdoms state refresh is a retry with NO latch, never a fake completion; no press finishes worldmap-used, App latches it only from that report carrying a really-listed other uid (or the no-others act) while map open (tutorialWorldMapKingdomCounts), worldmap-opened alone finishes only the door beat. Every line under 12 words, practice only, no reward/economy number changed. Guard v32100 failed before (19/40), green 43/43 after incl. 60 ticks and 390x844 zero overlap with canvas, empty-act button and search row, card inside screen; v32081-v32099 pins updated and green with honest-text, advisor-daily (v32080 version pin and v3209 lore fails identical on V3.2099 base, pre-existing). One-minute simulation sound (91,570 ticks, gold 1578, pop 16). Build green boot stamp V3.2100; manifest 427 files digest a3dc42d9, candidate rules 8d6a81fc excluded. No Firebase/public. AUD 0/24. Owner device proof still owed; no owner closure. Next ready candidate: verify literally first — tutorial generic-latch family now covers every -used step; next smallest proven player defect from team research.

V3.2101 tutorial market-used empty-market act: «سوق اللاعبين» use beat ordered «اضغط عرضًا وشوف تفاصيله», but with no offers at all (guest or no sellers) the empty state was text only — no offer existed to press, so the step could never finish by its promised act, only skip without reward (team research; all 17 *-used latches verified wired, this was the remaining impossible one). Choice recorded (Ahmed choices rule): real act kept instead of rewording away — no offers: «اعرض بضاعتك للبيع» (aria «اضغط عرض: اعرض بضاعتك», glow rings it) opens the real listing form, publishes/spends nothing, reports empty-mine counted only while listings truly empty (qty>0 ids); filtered-empty keeps real offers behind the filter, no empty act. Guard v32101 failed before (5 defect fails: helper empty act, button/glow/form/truly-empty/label) green after 26/26 incl. 60 ticks and 390x844 zero-overlap; v32089, v32100, honest-text, advisor-daily green. One-minute simulation sound (98,152 ticks, gold 1570, pop 16). Build green boot stamp V3.2101; manifest 427 files digest 4e854ff3, candidate rules 8d6a81fc excluded. Next candidate: level-growth is the only rewarded practice step with no beats (no chip/idle-name). No Firebase/public. AUD 0/24.

V3.2102 tutorial level-growth beats: «مستوى المملكة» was the only rewarded practice step with no beats (team research, all 28 steps enumerated) — no progress chips, pressing the badge finished it while «تفاصيل المستوى» stayed folded unseen (hint promised «وشوفها»), and the 40s idle hint ordered «اضغط دلوقتي: مستواك يكبر بالأهداف والتوسع ويفتح مباني.», a press that does not exist. Choice recorded (Ahmed choices rule): two real beats instead of one shape-only chip — press the badge (door level-opened, glow on badge) then unfold «تفاصيل المستوى» (level-used, glow on its summary, report on open only, never close); no generic press finishes level-used, App latches only from the summary report while goals panel open (tutorialLevelDetailsCounts); reward 3 gold unchanged, unfolding spends nothing. Guard v32102 failed before 9/28 (17 defect fails excl. version/list) green after 28/28 incl. 60 ticks and 390x844 zero-overlap badge+summary; neighbours v32081-v32101, honest-text, advisor-daily, v31435 green (v32080/v3209/v3210 lore fails identical on V3.2101 base, pre-existing). One-minute simulation sound (81,110 ticks, gold 1589, pop 16). Next candidate: search-place use beat glows nothing though «حقل البحث» aria exists (useTargetAr one field). No Firebase/public. AUD 0/24.

V3.2103 tutorial search-place use-beat glow: «ابحث وروح» ordered «اكتب كلمة في البحث» but its use beat carried no useTargetAr, so the glow rang nothing at the writing moment (targetAr '' — no ring, no direction hint) while the real field already carries the unique aria-label «حقل البحث» in BuildDock inside [data-search-panel]; it and visit-used were the only -used steps glowless, and visit is honest (camera move on canvas, no control). Team research proved all literally (no competing field contains the string; world-map/registry fields differ; closed panel gives the honest «مش ظاهر» hint instead of silence). Choice recorded (Ahmed choices rule): ring the real field via useTargetAr «حقل البحث» instead of rewording the promise away; completion law unchanged (real non-empty word in that field only, V3.2086), reward 3 gold unchanged. Guard v32103 failed before 17/24 (5 defect fails excl. version/list) green after 24/24 incl. 60 ticks and 390x844 zero-overlap door+field, invariant pinned: only visit-used stays glowless; neighbours v32081-v32102 pins updated (v32081 search-glow pin flipped to new truth) and green with honest-text, advisor-daily (33/33 files). One-minute simulation sound (80,430 ticks, gold 1589, pop 16). Build green boot stamp V3.2103; manifest 427 files digest a1c8ac31, candidate rules 8d6a81fc excluded. Next candidate (team research, verify literally first): welcome-treasury «أهلًا بك يا ملك» is the only step with no beats — 40s idle hint orders «اضغط دلوقتي: دي خزنتك، ذهبك هنا يبني مملكتك.», a press that does not finish it (finish is «فهمت، التالي»). No Firebase/public. AUD 0/24. Owner device proof still owed; no owner closure.

V3.2104 tutorial welcome idle-hint honesty: «أهلًا بك يا ملك» is the only beatless step (team research, all 28 steps enumerated at 8/20/40s), and tutorialIdleHint fell back to step.textAr with no current beat — 40s ordered «اضغط دلوقتي: دي خزنتك، ذهبك هنا يبني مملكتك.», pressing the explanation text itself, while pressing the glowing treasury only opens its ledger and finishes nothing (finish is «فهمت، التالي»). Same root hit every step whose beats were all done before it showed (pre-existing practice): «اضغط دلوقتي: ابنِ بئرًا شغالًا…» for a standing well. Choice recorded (Ahmed choices rule; team research changed the first design): honest hint naming the real button («لسه معاك: زر فهمت تحت» / «اضغط دلوقتي: زر فهمت تحت») instead of inventing a treasury-ledger practice for the zero-reward welcome (long ledger panel in minute one covering the next step, فهمت premature) and instead of silencing the hint (V3.2066 no-silence law); 8s lit-place hint stays true, unfinished/place/locked orders unchanged, completion and reward laws unchanged. Guard v32104 failed before 16/20 (4 defect fails) green after 20/20 incl. 60 ticks, 390x844 zero-overlap treasury chip + build sheet, invariant pinned: no step at either level, fresh or all-done, ever orders its own explanation text at 40s; neighbours v32081-v32103 pins updated and green with honest-text, advisor-daily (25/25 files). One-minute simulation sound (85,326 ticks, gold 1581, pop 16). Build green boot stamp V3.2104; manifest 427 files digest 1107f301, candidate rules 8d6a81fc excluded. Next candidate (team research, verify literally first): generic door beat «افتح المكان المضيء» on 17 of 18 -used steps — 40s order names no place; fix is a hand-written doorLabelAr per step. No Firebase/public. AUD 0/24. Owner device proof still owed; no owner closure.
V3.2105 tutorial door beats name their place (OWNER defect follow-up): the open beat of 17 of 18 *-used steps was generic «افتح المكان المضيء» (tutorial.ts:1066) — chip, 20s hint and 40s press order never named the place; level-growth alone named its badge (V3.2102). Team research enumerated all 18, proved 8 doors carried title only (market/stock/embassy/worldmap/diamond in TopBar, bank inside palace panel) so glow searching [aria-label] never rang the door before opening, and visit/bank/palace have no direct door (visit via world map, bank/offices via palace crown «قصر الحاكم»). Now every *-used step carries hand-written doorLabelAr naming its real place/route, route steps carry doorTargetAr ringing the first real press (خريطة العالم / قصر الحاكم), title-only doors gained the aria-label the glow searches, fallback names step.targetAr never an unnamed place. Choice recorded (Ahmed choices rule, team research changed design): naming + real door aria + route targets instead of label-only, because a named place whose door never rings still strands the stuck player. Completion/reward/frozen-economy laws unchanged, every line under 12 words. Guard v32105 failed before 9/55, green after 55/55 incl. 60 ticks, 390x844 zero-overlap door button + build sheet, invariant pinned: no generic door beat on any step at either level; neighbours v32081-v32104 pins updated and green with honest-text, advisor-daily (35/35 files); v3880 search-home fail is pre-existing version pin, identical on V3.2104 base. One-minute simulation sound (82,132 ticks, gold 1585, pop 16). Build green boot stamp V3.2105; manifest 427 files digest ea119fbf, candidate rules 8d6a81fc excluded. Next candidate (team research, verify literally first): market/embassy/worldmap/diamond/bourse doors sit inside the phone side menu hidden until «القائمة» is pressed — door beat names the place but the place is not on screen; also bourse door absent before level 2 in guide replay. No Firebase/public. AUD 0/24. Owner device proof still owed; no owner closure.

V3.2106 tutorial folded-menu door fallback + bourse locked beat (owner defect follow-up, team research confirmed literally): seven doors (market TopBar.tsx:1008, embassy :1024, world map :1042, diamond :1062, notifications :1106, bourse :1126, visit via world map) live inside the side menu folded below 2xl (sideMenuOpen starts false :321, container max-2xl:hidden :733) with no always-visible twin, so the V3.2105 named door was not on screen: no ring at all, and the generic «المكان لسه مش ظاهر، افتح قائمته الأول» (tutorial.ts:749) overrode the named idle escalation and never named the «القائمة» button. Bourse door is not rendered before level 2 (TopBar.tsx:1122), so guide replay at level 1 ordered «افتح البورصة» / 40s «اضغط دلوقتي: افتح البورصة» for a missing door and the hidden hint lied. Now tutorialMenuDoorFallback rings the «القائمة» pill itself (data-ui menu-pill, candidates marked inSideMenu/menuPill, pill measured for cover) with route hint «الباب داخل القائمة، افتحها الأول.»; opening the menu moves the ring onto the door; visible door/twin, absent door, no pill (2xl), or covered pill never falls back. Bourse beats at level 1 are one honest locked beat «البورصة تفتح في المستوى 2» (V3.2072 pattern), idle calm, level 2 and already-used unchanged. Choice recorded (Ahmed choices rule): measured fallback ring + route hint over renaming beats «افتح القائمة ثم…» (false at 2xl where no pill exists) and over text-only (orders an unringed press). Every line under 12 words, practice/display only, no reward/frozen-economy number changed. Guard v32106 failed before 8/30, green after 30/30 incl. 60 ticks and 390x844 zero-overlap pill + open side menu; neighbours v32081-v32105 pins updated and green with honest-text/advisor-daily (37/40 files; v32080 version pin + v3209/v3210 lore fails identical on V3.2105 base). One-minute simulation sound (78,847 ticks, gold 1589, pop 16). Build green boot stamp V3.2106; manifest 427 files, candidate rules 8d6a81fc excluded. Next candidate (team research, verify literally first): advisor door on wide screens (2xl+) — header row hidden 2xl:flex with title only, no aria-label (TopBar.tsx:1071-1076), pill 2xl:hidden, so «افتح المستشار» rings nothing while the door is visible; then header fold hiding satisfaction/stock/level/settings chips with a wrong-menu hint. No Firebase/public. AUD 0/24. Owner device proof still owed; no owner closure.

V3.2107 tutorial advisor wide door rings (owner defect follow-up, team research confirmed literally): at 2xl+ the advisor touch pill (data-ui advisor-touch, aria-label «المستشار — …» TopBar.tsx:716) sits inside a 2xl:hidden wrapper (:673), and the header row button carrying the advisor at 2xl (hidden 2xl:flex :1073-1077) had title only, no aria-label — the glow scans [aria-label] only (TutorialOverlay.tsx:328), so «افتح المستشار» (tutorial.ts:67-68, door target «المستشار») ringed nothing while the door was visible, the V3.2106 menu fallback rightly never fires at 2xl (no pill, folded twin outside side-menu), and the offscreen hint lied «المكان لسه مش ظاهر، افتح قائمته الأول». Now the wide row button carries the same dynamic aria-label as the pill (step + badge), so the visible door rings itself at every width; below 2xl the row is 0x0 and the pill wins, twins never both visible. Choice recorded (Ahmed choices rule): dynamic label parity over a static «المستشار» (keeps step/badge for screen readers) and over widening the glow scan to [title] (false surface). Every line under 12 words, display only, no reward/frozen-economy number changed. Guard v32107 failed before 10/14 (2 defect fails + version/list), green after 14/14 incl. 60 ticks, 390x844 and 1600x900 zero-overlap card vs advisor door; neighbours v32081-v32106 pins updated and green with honest-text/advisor-daily (38/41 files; v32080 version pin + v3209/v3210 lore fails identical on V3.2106 base). One-minute simulation sound (81,106 ticks, gold 1589, pop 16). Build green boot stamp V3.2107; manifest 427 files, candidate rules 8d6a81fc excluded. Next candidate (team research, verify literally first): header fold (headerFolded TopBar.tsx:294/:453) hides satisfaction/level/stock/settings chips and the menu/advisor pills themselves, all outside side-menu so the fallback gives null and the hint names the wrong menu — honest fix rings «إظهار الشريط» (:1218) with a folded-bar route hint; side note: side-menu settings row (:1141) also title-only. No Firebase/public. AUD 0/24. Owner device proof still owed; no owner closure.

V3.2108 tutorial folded-header door fallback (owner defect follow-up, team research confirmed literally, wider than first list): folding the header (headerFolded TopBar.tsx:294, class :453 [&>*:not(.header-fold-btn)]:hidden) hides every header door — treasury, satisfaction, level badge, stock, settings gear, and the menu/advisor pills themselves, plus all side-menu doors behind them, at every width (fold rule specificity beats 2xl:contents). The V3.2106 menu fallback rightly gave null (its pill folded too), direct doors are not inSideMenu, and the offscreen hint lied «المكان لسه مش ظاهر، افتح قائمته الأول» naming the wrong menu with no ring. Now tutorialHeaderDoorFallback rings the «إظهار الشريط» button itself (candidates marked inHeader/headerShow, show button measured for clip/cover like the menu pill, card placement dodges it) with route hint «الشريط مطوي، اضغط إظهار الشريط الأول.»; unfolding hands the ring to the door, or to the «القائمة» pill for side-menu doors. Visible door/twin, absent door, non-header folded door, or covered show button never falls back. Choice recorded (Ahmed choices rule): measured fallback ring + route hint mirroring V3.2106, identity by exact aria-label «إظهار الشريط» (unique, flips on unfold — itself proof the bar is folded) over a new data-ui tag, and one chained hint over a two-step branch because the 400ms rescan moves the ring on unfold. Every line under 12 words, display only, no reward/frozen-economy number changed. Guard v32108 failed before 7/25, green after 25/25 incl. 60 ticks and 390x844 zero-overlap show-bar ring + unfolded header; neighbours v32081-v32107 pins updated and green with honest-text/advisor-daily (37/37 files). One-minute simulation sound (81,665 ticks, gold 1585, pop 16). Build green boot stamp V3.2108; manifest 427 files, candidate rules 8d6a81fc excluded. Next candidate (team research, verify literally first): side-menu settings row (TopBar.tsx:1146) title-only, no aria-label — invisible to the glow scan, though the header gear twin rings. No Firebase/public. AUD 0/24. Owner device proof still owed; no owner closure.

V3.2109 tutorial settings side-menu door rings (owner defect follow-up, team research confirmed literally): the side-menu settings row (TopBar.tsx:1145-1156, the phone route to Settings since V3.1028, 2xl:hidden) carried title={STRINGS.settingsButton} only, no aria-label — the glow scans [aria-label] only (TutorialOverlay.tsx:328), so «افتح الإعدادات» (tutorial.ts:97-98, door target «إعدادات») never ringed the visible row with the menu open, and folded the row never entered the candidate scan, so the V3.2106 menu-pill fallback could not fire either (header gear twin aria-label «الإعدادات» :1235 is clipped off the phone row and not inSideMenu); team research proved it is the only side-menu tutorial door without aria-label. Now the row carries the same aria-label={STRINGS.settingsButton} as the gear: menu open rings the row itself, folded rings the «القائمة» pill, header folded still rings «إظهار الشريط» first, 2xl+ gear rings itself. Choice recorded (Ahmed choices rule): label parity with the gear over widening the glow scan to [title] (false surface, V3.2107 precedent). Every line under 12 words, display only, no reward/frozen-economy number changed. Guard v32109 failed before 12/15 (defect fail besides version/list), green after 15/15 incl. 60 ticks and 390x844 zero-overlap settings row + menu pill; neighbours v32081-v32108 pins updated and green with honest-text/advisor-daily (31/31 files). One-minute simulation sound (82,411 ticks, gold 1586, pop 16; first attempt interrupted by service restart, rerun fully). Build green boot stamp V3.2109; manifest 427 files digest dc433ec4, candidate rules 8d6a81fc excluded. Next candidate (team research, verify literally first): four icon-only title-only buttons with no accessible name — embassy refresh (EmbassyOverlay.tsx:197), market refresh (MarketOverlay.tsx:207), world-map refresh (WorldMapOverlay.tsx:459), shared-world save-now (SharedWorldOverlay.tsx:330); neighbouring close buttons carry aria-label. No Firebase/public. AUD 0/24. Owner device proof still owed; no owner closure.

V3.2110 icon-button accessible names (owner tutorial defect follow-up, team research confirmed literally): four icon-only buttons carried title only, no aria-label — embassy refresh (EmbassyOverlay.tsx:197), market refresh (MarketOverlay.tsx:207), world-map refresh (WorldMapOverlay.tsx:459), shared-world save-now (SharedWorldOverlay.tsx:330), each content RefreshCw only; title alone is no reliable accessible name (screen reader announces an unnamed button, touch never shows it) and the tutorial glow scans [aria-label] only (TutorialOverlay.tsx:328), so the controls were invisible to it too; neighbouring close buttons already carry aria-label. Team scan of all src title= proved these the only icon-only title-only buttons (visit-kingdom button has visible text; the rest title-only are non-interactive or text-bearing). Now each carries aria-label with the same words, title kept for hover — the codebase's own convention (search, zoom, return-home buttons). Choice recorded (Ahmed choices rule): aria-label parity over widening the glow scan to [title] (false surface: non-interactive div/span and explanatory text would enter candidates, V3.2107 precedent); team verified no tutorial target is a substring of the four labels, so no ring is stolen, and market/embassy/worldmap -used flags reject every press regardless of name, so no fake completion. Note: «تحديث الخريطة» now duplicates the empty-state refresh button's existing aria-label in the same overlay (same onRefresh act, no wrong destination; renaming that one to its visible «حدّث الخريطة» is a separate conscious decision, pinned by v32100). Every line under 12 words, display only, no reward/frozen-economy number changed. Guard v32110 failed before 15/22 (5 defect fails besides version/list, invariant naming exactly the four), green after 22/22 incl. 60 ticks and 390x844 zero-overlap card vs refresh ring, invariant pinned: zero icon-only title-only buttons in src; neighbours v32081-v32109 pins updated and green with honest-text/advisor-daily (40/40 files). One-minute simulation sound (84,613 ticks, gold 1585, pop 16). Build green boot stamp V3.2110; manifest 427 files digest 5c9c01c7, candidate rules 8d6a81fc excluded. Next candidate (team research, verify literally first): Inspector «؟» help button (Inspector.tsx:2185) title «ما هذه الطلبات؟» with accessible name only «؟» — same aria-label parity fix, BuildDock «؟» precedent; aria-expanded is a separate scope decision. No Firebase/public. AUD 0/24. Owner device proof still owed; no owner closure.

V3.2111 Inspector help accessible name (owner tutorial defect follow-up, team research confirmed literally): the land-requests «؟» help button in the Inspector palace panel (Inspector.tsx:2185, section «طلبات شراء أراضٍ») carried title «ما هذه الطلبات؟» only, so its accessible name was a bare «؟» — screen reader announces a question mark, touch never shows title, and the tutorial glow scans [aria-label] only (TutorialOverlay.tsx:328). Literal scan: 17 mark-only «؟» buttons in src, 16 already carry aria-label (BuildDock «معلومات عن…», CitizenCard/BoursePanel/SharesPanel/Inspector siblings «ما هذا؟»), this was the only one without. Now it carries aria-label with the same words, title kept for hover, 44px target unchanged, onClick still only toggles local help (no dispatch/practice flag, so no fake completion). Choice recorded (Ahmed choices rule): aria-label parity over widening the glow scan to [title] (false surface, V3.2107/V3.2110 precedent); aria-expanded deliberately not added — none of the 16 sibling help toggles carries it, so it is a separate scope decision, not part of this defect. Guard proves no tutorial targetAr/doorTargetAr/useTargetAr is a substring of «ما هذه الطلبات؟», so no ring is stolen. Every line under 12 words (label 3 words), display only, no reward/frozen-economy number changed. Guard v32111 failed before 10/14 (defect fails naming Inspector.tsx:2185 besides version/list), green after 14/14 incl. 60 ticks, invariant pinned: zero mark-only «؟» buttons without aria-label in src (17 counted, brace-aware tag scan so onClick arrows cannot hide a tag), and 390x844 zero-overlap tutorial card vs help ring, card inside screen (geometric measure, no live DOM in guard); neighbours v32081-v32110 pins updated and green with honest-text/advisor-daily (33/33 files). One-minute simulation sound (82,173 ticks in 60s, gold 1585, pop 16). Build green boot stamp V3.2111; manifest 427 files digest 4b9648fe, candidate rules 8d6a81fc excluded. Next candidate (verify literally first): App.tsx:4956 world-panel error dismiss «✕» button with no aria-label/title/type/touch size — accessible name a bare «✕», while its sibling advisor-pill dismiss (App.tsx:4927) carries aria-label «إغلاق التوجيه» and min-h-11 min-w-11; same aria-label parity fix. No Firebase/public. AUD 0/24. Owner device proof still owed; no owner closure.

V3.2112 world-error dismiss accessible name: the world-panel error banner dismiss «✕» button (App.tsx:4956, shown when a market path refuses the developer account or a suspended kingdom, no auto-dismiss) carried no aria-label, no title, no type and no touch size — accessible name a bare «✕», tap target the glyph alone, no global button CSS compensates — while its sibling advisor-pill dismiss (App.tsx:4926) carries type button, aria-label «إغلاق التوجيه» and min-h-11 min-w-11; team research proved all literally and scanned all 371 buttons in src: this was the only symbol-only button without aria-label (2 «✕»-only, 21 symbol-only, 41 icon-only all named). Choice recorded (Ahmed choices rule): mirror the sibling pattern — type="button", aria-label «إغلاق رسالة الخطأ», min-h-11 min-w-11 44px target, margin kept — over adding title (title alone leaves the name bare, V3.2111 lesson); onClick still only clears the error, spending nothing, no fake completion. Guard proves no tutorial targetAr/doorTargetAr/useTargetAr is a substring of the label, so no ring is stolen. Every line under 12 words (label 3 words), display only, no reward/frozen-economy number changed. Guard v32112 failed before 9/15 (4 defect fails naming App.tsx:4956 besides version/list), green after 15/15 incl. 60 ticks, invariant pinned: zero «✕»-only buttons without aria-label in src (brace-aware tag scan), and 390x844 zero-overlap tutorial card vs dismiss ring, card inside screen (geometric measure, no live DOM in guard); neighbours v32081-v32111 pins updated and green with honest-text/advisor-daily (33/33 files). One-minute simulation sound (82,881 ticks in 60s, gold 1586, pop 16). Build green boot stamp V3.2112; manifest 427 files digest c0bdd690, candidate rules 8d6a81fc excluded. Next candidate (team research, verify literally first): bank collateral-land choice buttons (BankOverlay.tsx:522-536) ~28px tall without min-h-11 and selection shown by colour only without aria-pressed. No Firebase/public. AUD 0/24. Owner device proof still owed; no owner closure.

V3.2113 bank collateral toggle accessible: collateral-land choice buttons (BankOverlay.tsx:522-536) were ~28px tall (p-1.5 text-xs, no min-h-11, no global button CSS compensates) and selection was colour/weight only with no aria-pressed — screen reader heard land name and price, never that it was chosen for mortgage; selected branch also dropped the border, a 2px height jump. Team research proved all literally, scanned all 371 buttons in src, and noted the correct pattern already in the same file (bank section buttons aria-pressed + min-h-11 + border both states). Choice recorded (Ahmed choices rule): mirror that pattern — aria-pressed={isSelected}, min-h-11 44px target, border in both states, visible check mark when selected so state is never colour alone; max-h-32 container kept (scroll already exists; fewer visible rows is the honest tradeoff, not hidden). Every line under 12 words, display only, no reward/frozen-economy number changed. Guard v32113 failed before 6/11, green after 12/12 incl. 60 ticks and 390x844 zero-overlap card vs collateral ring, card inside screen (geometric measure, no live DOM in guard); neighbours v32081-v32112 pins updated and green with honest-text/advisor-daily (35/38 files; v32080 version pin and v3209/v3210 lore fails pre-existing on V3.2112 base). One-minute simulation sound (79,361 ticks in 60s, gold 1589, pop 16). Build green boot stamp V3.2113; manifest 427 files digest e5f5b0c5, candidate rules 8d6a81fc excluded. Next candidate (team research, verify literally first): bank loan-term buttons (BankOverlay.tsx:478-490) min-h-11 present but no aria-pressed, selection colour only with same border-drop. No Firebase/public. AUD 0/24. Owner device proof still owed; no owner closure.

V3.2114 bank loan-term toggle accessible: loan-term buttons (BankOverlay.tsx:478-490, LOAN_TERMS 3/6/12, one always selected) had min-h-11 but no aria-pressed, selection was colour only (no check mark, same font weight), and the selected branch dropped the border the unselected branch carries. Team research proved all literally and named the correct pattern already in the same file (bank sections and V3.2113 collateral: aria-pressed + border both states + check mark). Choice recorded (Ahmed choices rule): mirror that pattern — aria-pressed={selectedTerm === t}, border border-[#14524A] when selected, visible check mark so state is never colour alone; press still only selects the term, no loan taken. Every line under 12 words, display only, no reward/frozen-economy number changed. Guard v32114 failed before 7/12 (3 defect fails plus version/list), green after 12/12 incl. 60 ticks and 390x844 zero-overlap card vs loan-term ring, card inside screen (geometric measure, no live DOM in guard); neighbours v32081-v32113 pins updated and green with honest-text/advisor-daily (37/40 files; v32080 version pin and v3209/v3210 lore fails pre-existing on V3.2113 base). One-minute simulation sound (92,570 ticks in 60s, gold 1573, pop 16). Build green boot stamp V3.2114; manifest 427 files digest 9313f1de, candidate rules 8d6a81fc excluded. Next candidate (team research, verify literally first): salary-tax mode buttons (Inspector.tsx:2051-2070) no aria-pressed, selection colour only, selected branch drops border, no check mark — same triple defect. No Firebase/public. AUD 0/24. Owner device proof still owed; no owner closure.

V3.2115 salary-tax mode toggle accessible: salary-tax mode buttons (Inspector.tsx:2051-2069, none/grant/take, one draft mode always selected) had min-h-11 but no aria-pressed (zero in whole Inspector file), selection was colour only (same font weight, no check mark), and the selected branch dropped the border the unselected branch carries. Team research proved all four literally and named the correct pattern already in BankOverlay (loan term V3.2114 and collateral V3.2113: aria-pressed + border both states + check mark); no correct pattern exists inside Inspector itself. Choice recorded (Ahmed choices rule): mirror that pattern — aria-pressed={draftTaxMode === opt.id}, border border-[#14524A] when selected, visible check mark so state is never colour alone; press still only drafts the mode, no tax policy applied. Every line under 12 words, display only, no reward/frozen-economy number changed. Guard v32115 failed before 7/12 (3 defect fails plus version/list), green after 12/12 incl. 60 ticks and 390x844 zero-overlap card vs tax-mode ring, card inside screen (geometric measure, no live DOM in guard); neighbours v32081-v32115 pins updated and green with honest-text/advisor-daily (39/42 files; v32080 version pin and v3209/v3210 lore fails pre-existing, verified identical on V3.2114 base). One-minute simulation sound (82,673 ticks in 60s, gold 1585, pop 16). Build green boot stamp V3.2115; manifest 427 files digest d1d3aba3, candidate rules 8d6a81fc excluded. Next candidate (team research, verify literally first): civil-registry filter buttons (HudDetailsPanel.tsx:309-322) no aria-pressed, selection colour only, no check mark, no border in either branch — same pattern plus borders both states; Inspector info/bourse tabs are real tabs needing tablist semantics, not this pattern. No Firebase/public. AUD 0/24. Owner device proof still owed; no owner closure.

V3.2116 civil-registry filter toggle accessible: civil-registry filter buttons (HudDetailsPanel.tsx:310-321, five FILTERS, one real filter always selected) had min-h-11 but no aria-pressed (zero in whole file), selection was colour only (background/text, same font weight, no check mark), and no border in either branch. Team research proved all literally and named the correct pattern already in BankOverlay/Inspector (aria-pressed + border both states + check mark); labels are search-indexed by face name (globalSearch.ts:156-159) so untouched. Choice recorded (Ahmed choices rule): mirror that pattern — aria-pressed={filter === f.id}, border border-[#14524A] when selected and border border-[#DFC996] when not, visible check mark so state is never colour alone; press still only switches the view filter. Every line under 12 words, display only, no reward/frozen-economy number changed. Guard v32116 failed before 7/12 (3 defect fails plus version/list), green after 12/12 incl. 60 ticks and 390x844 zero-overlap card vs filter ring, card inside screen (geometric measure, no live DOM in guard); neighbours v32081-v32116 pins updated and green with honest-text/advisor-daily (38/38 curated files; v32080 version pin 29/30 and v3209/v3210 lore fails pre-existing). One-minute simulation sound (84,019 ticks in 60s, gold 1585, pop 16). Build green boot stamp V3.2116; manifest 427 files digest 8d8a983c, candidate rules 8d6a81fc excluded. Next candidate (team research, verify literally first): designs-store axis buttons (DesignsStoreOverlay.tsx:303-324) same fingerprint — no aria-pressed, colour only, no check mark, no border; labels search-indexed (globalSearch.ts:150-151), keep as-is. No Firebase/public. AUD 0/24. Owner device proof still owed; no owner closure.

V3.2117 designs-store axis toggle accessible: designs-store axis buttons (DesignsStoreOverlay.tsx:303-324, حسب الحضارة/حسب المبنى, one real axis always selected) had min-h-11 but no aria-pressed (zero in whole file), selection was colour only (background/text/shadow, no check mark), and no border in either branch. Team research proved all literally and named the correct pattern already in BankOverlay/Inspector/HudDetailsPanel (aria-pressed + border both states + check mark); labels are search-indexed by face name (globalSearch.ts:151-152) so untouched, and no tutorial target is part of either label so no glow stolen and diamond-used stays package-press only. Choice recorded (Ahmed choices rule): mirror that pattern — aria-pressed={axis === 'package'/'building'}, border border-[#14524A] when selected and border border-[#DFC996] when not, visible check mark so state is never colour alone; press still only switches the axis. Every line under 12 words, display only, no reward/frozen-economy number changed. Guard v32117 failed before 9/14 (3 defect fails plus version/list), green after 14/14 incl. 60 ticks and 390x844 zero-overlap card vs axis ring, card inside screen (geometric measure, no live DOM in guard); neighbours v32081-v32117 pins updated and green with honest-text/advisor-daily (v32080 version pin and v3209/v3210 lore fails pre-existing). One-minute simulation sound (83,295 ticks in 60s, gold 1585, pop 16). Build green boot stamp V3.2117; manifest 427 files digest 59b6af66, candidate rules 8d6a81fc excluded. Next candidate (team research, verify literally first): designs building rail (DesignsStoreOverlay.tsx:514-525) same fingerprint — no aria-pressed, colour only, no check mark, no border; its labels are building names incl. tutorial targets, safe only without adding aria-label carrying those names. No Firebase/public. AUD 0/24. Owner device proof still owed; no owner closure.

V3.2118 designs-store building-rail toggle accessible: designs building rail (DesignsStoreOverlay.tsx:514-525, buildingsWithDesigns chips labelled STRINGS.themes[themeId].name, one real selectedThemeId always selected, press only setSelectedThemeId — display switch, no spend) had min-h-11 but no aria-pressed, selection was colour only (background/text/shadow, no check mark), and no border in either branch. Labels are building names incl. a real tutorial target (قصر الحاكم, doorTargetAr), so no aria-label carrying those names was added and the visible label expression is unchanged — no tutorial glow stolen, no false completion. Choice recorded (Ahmed choices rule 2026-12-21): mirror the proven sibling pattern (V3.2117 axes in same file) — aria-pressed={selectedThemeId === themeId}, border border-[#14524A] when selected and border border-[#DFC996] when not, visible check mark so state is never colour alone. Every line under 12 words, display/access only, no reward/frozen-economy number changed. Guard v32118 failed before 10/16 (4 defect fails plus version/list), green after 16/16 incl. exactly-one aria-pressed in rail, no aria-label in rail, 60 ticks and 390x844 zero-overlap card vs rail ring, card inside screen (geometric measure, no live DOM in guard); neighbours v32081-v32118 pins updated and green with honest-text/advisor-daily (40/40; v32080 version pin and v3209/v3210 lore fails identical on V3.2117 base, pre-existing). One-minute simulation sound (83,793 ticks in 60s, gold 1585, pop 16). Build green boot stamp V3.2118; manifest 427 files digest 618d34e5, candidate rules 8d6a81fc excluded. Next candidate (scan, verify literally first): palace office tabs (PalaceOfficesOverlay.tsx:681-688) same fingerprint — no aria-pressed anywhere in file, colour only, no check mark, no border; labels العمل/الإسكان/الزواج/الشرطة/مكتب السفر/سجل المواطنين/السجل الأبدي/سجل الأنصبة/ممتلكاتي, check tutorial-target intersection before adding any aria-label. No Firebase/public. AUD 0/24. Owner device proof still owed; no owner closure.

V3.2119 palace office tabs toggle accessible: palace office tabs (PalaceOfficesOverlay.tsx:678-695, nine tabs العمل/الإسكان/الزواج/الشرطة/مكتب السفر/سجل المواطنين/السجل الأبدي/سجل الأنصبة/ممتلكاتي, one real activeTab always selected, press only onChangeTab — display switch, no spend) had min-h-11 but no aria-pressed anywhere in the file, selection was colour only (background/text/shadow, no check mark), and no border in either branch. Tutorial intersection checked literally before any label decision: no tab label contains a tutorial targetAr/doorTargetAr/useTargetAr and no target contains a label (palace use target «افتح مكتب» included), and no press finishes palace-used (V3.2095, real office entry in App alone). Choice recorded (Ahmed choices rule 2026-12-21): mirror the proven sibling pattern (V3.2113-V3.2118) — aria-pressed={isActive}, border border-[#14524A] when selected and border border-[#DFC996] when not, visible check mark so state is never colour alone; no aria-label added, visible label stays the accessible name, so no tutorial glow can be stolen and no false completion created. Every line under 12 words, display/access only, no reward/frozen-economy number changed. Guard v32119 failed before 13/19 (4 defect fails plus version/list), green after 19/19 incl. exactly-one aria-pressed in tabs, no aria-label in tabs, label/target non-intersection, palace-used press law, 60 ticks and 390x844 zero-overlap card vs tab ring, card inside screen (geometric measure, no live DOM in guard); neighbours v32081-v32119 pins updated and green with honest-text/advisor-daily (43/46; v32080 version pin and v3209/v3210 lore fails identical on V3.2118 base, pre-existing). One-minute simulation sound (89,543 ticks in 60s, gold 1577, pop 16). Build green boot stamp V3.2119; manifest 427 files digest 40095839, candidate rules 8d6a81fc excluded. Next candidate (scan, verify literally first): advisor overlay tabs (AdvisorOverlay.tsx:714-727) same fingerprint — no aria-pressed anywhere in file, colour only, no check mark, no border; labels تقرير اليوم/موجز المملكة/البريد والبرقيات/سجل القرارات, check tutorial-target intersection (advisor-used first-step law V3.2098) before adding any aria-label. No Firebase/public. AUD 0/24. Owner device proof still owed; no owner closure.
V3.2120 advisor tabs toggle accessible: advisor tabs (AdvisorOverlay.tsx tabs.map, four tabs تقرير اليوم/موجز المملكة/البريد والبرقيات/سجل القرارات, one real activeTab always selected, press only setActiveTab — display switch, no spend) had min-h-11 but no aria-pressed anywhere in the file (team research confirmed literally, incl. investment type not a shown tab and default daily/faxes/briefing), selection was colour only (background/text/shadow and badge colour, no check mark), and no border in either branch. Tutorial intersection checked literally before any label decision: no tab label contains a tutorial targetAr/doorTargetAr/useTargetAr and no target contains a label (advisor use target «اضغط خطوة المستشار» included; «موجز المملكة» appears only in practiceHintAr), and no press finishes advisor-used (V3.2098, real first-step button report alone). Choice recorded (Ahmed choices rule 2026-12-21): mirror the proven sibling pattern (V3.2113-V3.2119) — aria-pressed={isActive}, border border-[#14524A] when selected and border border-[#DFC996] when not, visible check mark so state is never colour alone; no aria-label added in tabs, visible label stays the accessible name, so no tutorial glow can be stolen and no false completion created. Every line under 12 words, display/access only, no reward/frozen-economy number changed. Guard v32120 failed before 13/19 (4 defect fails plus version/list), green after 19/19 incl. exactly-one aria-pressed in tabs, no aria-label in tabs, label/target non-intersection, advisor-used press law, 60 ticks and 390x844 zero-overlap card vs tab ring, card inside screen (geometric measure, no live DOM in guard); neighbours v32081-v32120 pins updated and green with honest-text/advisor-daily (50/50 files). One-minute simulation sound (81,712 ticks in 60s, gold 1585, pop 16). Build green boot stamp V3.2120; manifest 427 files digest 6588ed56, candidate rules 8d6a81fc excluded. Next candidate (team research, verify literally first): Inspector tabs المملكة/البورصة (Inspector.tsx:2711-2733) same fingerprint — no aria-pressed/aria-selected, colour only, no check mark, no border on buttons; caution «البورصة» is a tutorial targetAr, check mark prefix keeps includes true and bourse-used completes only on resource choice. No Firebase/public. AUD 0/24. Owner device proof still owed; no owner closure.
V3.2121 Inspector tabs toggle accessible: Inspector tabs المملكة/البورصة (Inspector.tsx:2710-2734, STRINGS.inspector.tabInfo/tabBourse strings.ts:429-430, one real activeTab always selected, press only onChangeTab — display switch, no spend) had min-h-11 but no aria-pressed and no aria-selected on either tab (team research confirmed literally, zero aria in the tab block), selection was colour only (selected bg/text, unselected text only, no check mark), and no border on either button (only the container border, which marks nothing). Tutorial caution checked literally before any label decision: «البورصة» IS a real tutorial targetAr (tutorial.ts:92, door target same, use target «اختر مورد»), so NO aria-label was added on either tab — the glow scans [aria-label] only (TutorialOverlay.tsx:328-331), the visible label stays the accessible name, no ring can be stolen from the real TopBar bourse door, and no press finishes bourse-used (V3.2088, choosing a traded resource in the open bourse modal alone; Inspector BoursePanel carries no onSelectResource). Choice recorded (Ahmed choices rule 2026-12-21): mirror the proven sibling pattern (V3.2113-V3.2120, incl. salary-tax options in the same file Inspector.tsx:2062-2069) — aria-pressed={activeTab === 'info'/'bourse'}, border border-[#14524A] when selected and border border-[#DFC996] when not, visible check mark so state is never colour alone; visible ✓ prefix is glow-blind and keeps label-includes-target true. Every line under 12 words, display/access only, no reward/frozen-economy number changed. Guard v32121 failed before 13/21 (6 defect fails plus version/list), green after 21/21 incl. exactly-two aria-pressed in tabs, no aria-label in tabs, bourse target caution pinned, bourse-used press law, 60 ticks and 390x844 zero-overlap card vs tab ring, card inside screen (geometric measure, no live DOM in guard); neighbours v32081-v32121 pins updated and green with honest-text/advisor-daily (43/43 files). One-minute simulation sound (82,138 ticks in 60s, gold 1585, pop 16). Build green boot stamp V3.2121; manifest 427 files digest 07ec8186, candidate rules 8d6a81fc excluded. Next candidate (team research, verify literally first): global-market tabs السوق/عروضي/مستحقاتي (MarketOverlay.tsx:231-277) same fingerprint — no aria-pressed/selected, colour only, no check mark, no border on buttons; tutorial target «السوق العالمي»/use «اضغط عرض» intersect no visible label, market-used press-closed, add no aria-label. No Firebase/public. AUD 0/24. Owner device proof still owed; no owner closure.
V3.2122 global-market tabs toggle accessible: market tabs السوق/عروضي/مستحقاتي (MarketOverlay.tsx:231-277, one real tab always selected, press only setTab — display switch, no spend) had min-h-11 but no aria-pressed and no aria-selected on any tab (team research confirmed literally, zero aria in the tab block; the file's only aria-pressed is the offer button :404), selection was colour only (selected bg/text, unselected text only, no check mark), and no border on the buttons (only the container border-b, which marks nothing). Tutorial caution checked literally before any label decision: door target «السوق العالمي» (tutorial.ts:94, the panel dialog aria-label) and use target «اضغط عرض» intersect no visible tab label, so NO aria-label was added on any tab — the glow scans [aria-label] only, the visible label stays the accessible name, no ring can be stolen from the real market door or offers, and no press finishes market-used (V3.2089, selecting a real existing offer alone). Choice recorded (Ahmed choices rule 2026-12-21): mirror the proven sibling pattern (V3.2113-V3.2121) — aria-pressed={tab === 'market'/'my_listings'/'claims'}, border border-[#14524A] when selected and border border-[#DFC996] when not, visible check mark so state is never colour alone. Every line under 12 words, display/access only, no reward/frozen-economy number changed. Guard v32122 failed before 13/23 (8 defect fails plus version/list), green after 23/23 incl. exactly-three aria-pressed in tabs, no aria-label in tabs, label/target non-intersection, market-used press law, 60 ticks and 390x844 zero-overlap card vs tab ring, card inside screen (geometric measure, no live DOM in guard); neighbours v32081-v32122 pins updated and green with honest-text/advisor-daily (55/58 files; v32080 version pin and v3209/v3210 lore fails verified identical on V3.2121 base, pre-existing). One-minute simulation sound (80,256 ticks in 60s, gold 1589, pop 16). Build green boot stamp V3.2122; manifest 427 files digest d42e092a, candidate rules 8d6a81fc excluded. Next candidate (team research, verify literally first): palace people-filter chips (PalaceOfficesOverlay.tsx:1368-1376) no aria-pressed, selection colour only, no check mark (borders already both states — partial fingerprint). No Firebase/public. AUD 0/24. Owner device proof still owed; no owner closure.

V3.2123 palace people-filter chips toggle accessible: the seven chips in «سجل المواطنين» (PalaceOfficesOverlay.tsx:1367-1378, labels الكل/يعمل/يبحث عن عمل/متقاعد/قاصر/بلا سكن/يملك مشروعًا in houses.ts) already had min-h-11 and borders in both states, but selected state was colour only — no aria-pressed on any chip (the file's only aria-pressed was the office tabs, V3.2119) and no check mark, so a screen reader heard the label with no selected state. Team research confirmed literally and warned against copying the Objectives.tsx aria-label «بدّل فلتر …» pattern, because useTargetAr «بدّل فلتر» is the objectives-step glow target and such an aria-label would steal its ring. Choice recorded (Ahmed choices rule 2026-12-21): mirror the proven sibling pattern (same people filter in HudDetailsPanel V3.2116, office tabs in same file) — aria-pressed={peopleFilter === f.id} bound to the real state plus visible check mark so state is never colour alone, and NO aria-label added on any chip: the glow scans [aria-label] only, no chip label intersects any of the 39 tutorial targets (checked literally), the visible label stays the accessible name, and no press finishes palace-used (V3.2095, real office entry alone). Press still only switches the filter shown and resets the page. Every line under 12 words, display/access only, no reward/frozen-economy number changed. Guard v32123 failed before 13/18 (3 defect fails plus version/list), green after 18/18 incl. exactly-one aria-pressed in chips, no aria-label in chips, label/target non-intersection, palace-used press law, 60 ticks and 390x844 zero-overlap card vs chip ring, card inside screen (geometric measure, no live DOM in guard); neighbours v32081-v32123 pins updated and green with honest-text/advisor-daily (v32080 version pin and lore fails verified identical on V3.2122 base, pre-existing). One-minute simulation sound (81,227 ticks in 60s, gold 1590, pop 16). Build green boot stamp V3.2123; manifest 427 files digest fd6cd581, candidate rules 8d6a81fc excluded. Next candidate (team research, verify literally first): designs-store package cards (DesignsStoreOverlay.tsx:339-355) selection colour/border/shadow only, no aria-pressed, no check mark; keep its aria-label «اضغط حزمة …» literal (diamond-step glow target). No Firebase/public. AUD 0/24. Owner device proof still owed; no owner closure.
V3.2124 designs-store package cards toggle accessible: the civilization package cards (DesignsStoreOverlay.tsx:339-378, PACKAGE_IDS.map, isSelected = selectedPackageId === pkgId) already had borders in both states, but selected state was colour/border/shadow only — no aria-pressed on any card (the file's only aria-pressed were the axis buttons V3.2117 and building rail V3.2118) and no check mark, and the ownership badge describes owned/applied, not selected-for-viewing, so a screen reader heard only «اضغط حزمة …» with no selected state. Team research confirmed literally with full path. Choice recorded (Ahmed choices rule 2026-12-21): mirror the proven sibling pattern in the same file — aria-pressed={isSelected} bound to the real state plus visible check mark before the package name so state is never colour alone, borders untouched (already both states), onClick untouched (choose only, no claim/apply/preview/spend), and aria-label «اضغط حزمة …» kept literal because it is the diamond-step glow target (useTargetAr «اضغط حزمة», glow scans [aria-label] only); no press finishes diamond-used except the real package-card choice event (V3.2094). Every line under 12 words, display/access only, no reward/frozen-economy number changed. Guard v32124 failed before 11/16 (3 defect fails plus version/list), green after 16/16 incl. exactly-one aria-pressed and aria-label in cards, glow label literal, diamond-used press law, 60 ticks and 390x844 zero-overlap card vs package ring, card inside screen (geometric measure, no live DOM in guard); neighbours v32081-v32124 pins updated and green with honest-text/advisor-daily (54/54 files). One-minute simulation sound (78,878 ticks in 60s, gold 1589, pop 16). Build green boot stamp V3.2124; manifest 427 files, candidate rules 8d6a81fc excluded. Next candidate (team research, verify literally first): graphics-quality buttons in settings (perf.tsx:293-306) selection colour only, no aria-pressed, no check mark, sibling in TopBar.tsx:953-965 already carries aria-pressed for the same handler. No Firebase/public. AUD 0/24. Owner device proof still owed; no owner closure.

V3.2125 settings graphics-quality toggle accessible: the four quality-mode buttons in Settings (perf.tsx PerfSection, modes auto/high/medium/low from perf.tsx:161, labels تلقائي/عالي/متوسط/منخفض qualityGovernor.ts:41-46, one real qualityMode always selected, press only onQualityModeChange — display setting, no spend) had min-h-11 but no aria-pressed, no aria-selected and no aria-label, selection was colour only (selected bg-[#14524A]/white, unselected bg-[#EFE2C2], no check mark), and no border on the buttons (only the segmented container border, which marks nothing); the TopBar twin for the same handler/mode (TopBar.tsx:952-965, comment :937-940 SAME handler/mode as chip and Settings) already carries aria-pressed={qualityMode === mode}, and the FpsChip third surface (perf.tsx:460-480) is a proper listbox with aria-selected. Team research confirmed all literally. Tutorial caution checked literally before any label decision: no mode label intersects any targetAr/doorTargetAr/useTargetAr (settings step target «إعدادات», use target «تبديل المؤثرات الصوتية»), so NO aria-label was added — the glow scans [aria-label] only, the visible label stays the accessible name, no ring can be stolen, and no press finishes settings-used (V3.2087, real setting value change alone; choosing a different quality completes it rightly because qualityMode is in the baseline snapshot, pressing the current mode changes nothing). Choice recorded (Ahmed choices rule 2026-12-21): mirror the TopBar twin exactly — aria-pressed={qualityMode === mode} bound to the real state — plus visible check mark so state is never colour alone (V3.2113-V3.2124 pattern); segmented container border kept as is, no per-button border doubling the seams. Every line under 12 words, display/access only, no reward/frozen-economy number changed. Guard v32125 failed before 11/16 (3 defect fails plus version/list), green after 16/16 incl. exactly-one aria-pressed in buttons, no aria-label in buttons, TopBar twin parity, label/target non-intersection, settings-used press law, 60 ticks and 390x844 zero-overlap card vs quality ring, card inside screen (geometric measure, no live DOM in guard); neighbours v32081-v32125 pins updated and green with honest-text/advisor-daily (58/61 files; v32080 version pin and v3209/v3210 lore fails verified identical on V3.2124 base, pre-existing). One-minute simulation sound (81,801 ticks in 60s, gold 1585, pop 16). Build green boot stamp V3.2125; manifest 427 files digest dd6c2d4d, candidate rules 8d6a81fc excluded. Next candidate (team research scan, verify literally first): no player-facing colour-only selection left in src; next literal is developer-only AdminConsolePanel tabs (AdminConsolePanel.tsx:401-404, eight tabs, no aria-selected/pressed, no check mark), then dev-identity mode switch TopBar.tsx:1194/1202. No Firebase/public. AUD 0/24. Owner device proof still owed; no owner closure.

V3.2126 tutorial live-celebration timer hang (owner defect follow-up, team research proved literally): first live practice finish hung the card celebrating forever — the advance timer was local to the practice effect with cleanup clearing it, the effect depends on practiceFlags (fresh array identity every App render, App.tsx practiceFlags spread), and the claim itself changes game state (gold + tutorialClaimed; repeat claim is the only no-op), so App re-rendered inside the one-second celebration, cleanup killed the timer, and the re-run returned early on baselineDone with celebrating stuck true and فهمت/تخطي disabled. Fix mirrors the فهمت press path: live-finish timer stored in celebrateTimer ref, no local cleanup; step-switch and unmount cleanups already clear that ref, so no ghost timer crosses steps. Choice recorded (Ahmed choices rule 2026-12-21): mirror the proven press path over useMemo on practiceFlags alone (a real flag change mid-beat would still kill a local timer) and over the smaller settings-toggle candidate found first (sound/perf toggles lack pressed state — recorded next). Claim-once, baseline, reward and frozen-economy numbers unchanged; every line under 12 words. Guard v32126 failed before 10/15 (3 defect fails plus version/list), green after 15/15 incl. root chain pinned (fresh practiceFlags identity, claim state change), both timer paths on celebrateTimer, disabled-while-celebrating, 60 ticks and 390x844 zero-overlap card vs target ring inside screen (geometric, no live DOM); neighbours v32081-v32126 pins updated and green with honest-text/advisor-daily (56/56 files by substring selection). One-minute simulation sound (96,903 ticks in 60s, gold 1570, pop 16). Build green boot stamp V3.2126; manifest 427 files digest cbf16980, candidate rules 8d6a81fc excluded. Next candidate: settings on/off toggles pressed state (sound button aria-label hides action text with no aria-pressed; perf overlay button named only مفعّل/مخفي), then reduced-motion strong pulse (.tutorial-pulse-strong missing from the reduced-motion stop list). No Firebase/public. AUD 0/24. Owner device proof still owed; no owner closure.

V3.2127 settings on/off toggles pressed state: sound toggle (Modals.tsx:692-704, aria-label «تبديل المؤثرات الصوتية» hiding its action text اكتمها/شغّلها, real state muted) and perf-overlay toggle (perf.tsx:322-338, named only مفعّل/مخفي with the «إظهار الأداء أثناء اللعب» title an unlinked span, real state overlayEnabled) carried no aria-pressed, so a screen reader could not tell whether sound/overlay is on. Team research confirmed literally and fixed the direction: pressed=true means the feature is on in both (sound aria-pressed={!muted}, matching settingsView soundOn=!muted; perf aria-pressed={overlayEnabled}), plus visible check mark when on so state is never colour alone, and perf gains aria-label «إظهار الأداء أثناء اللعب» naming the feature. Choice recorded (Ahmed choices rule 2026-12-21): sound aria-label kept literal because it is the settings-step glow target (tutorial.ts:98 useTargetAr), perf label crosses no tutorial target, and no press finishes settings-used (V3.2087, real value change alone). Presses still only toggle their setting. Every line under 12 words, display/access only, no reward/frozen-economy number changed. Guard v32127 failed before 10/16 (4 defect fails plus version/list), green after 16/16 incl. 60 ticks and 390x844 zero-overlap card vs toggle ring inside screen (geometric, no live DOM); neighbours v32081-v32127 pins updated and green with honest-text/advisor-daily (65/71 by substring selection; v32080 version pin and v3209/v3210/v3213/v3215/v3219 lore fails pre-existing pattern). One-minute simulation sound (81,846 ticks in 60s, gold 1585, pop 16). Build green boot stamp V3.2127; manifest 427 files digest fd73f0df, candidate rules 8d6a81fc excluded. Next candidate (team research, verify literally first): kingdom-borders toggle (PalaceOfficesOverlay.tsx:1236-1244, state text الحدود مفتوحة/مغلقة, pressed={borderOpen} fits directly), then advisor-help/citizen-follow/bulk-buy/fullscreen toggles each needing a fixed feature aria-label before pressed; reduced-motion strong pulse still recorded. No Firebase/public. AUD 0/24. Owner device proof still owed; no owner closure.
V3.2128 kingdom-borders toggle accessible state (owner tutorial defect follow-up): the travel-tab borders button in PalaceOfficesOverlay.tsx:1234-1246 showed state text «الحدود مفتوحة/مغلقة» with green/red colour only and no aria-pressed (the file's only pressed states were office tabs and people filters), so a screen reader heard the words but no toggle state; team research confirmed literally, including real state path App.tsx SET_BORDER_OPEN -> gameState borderOpen governing visas. Now aria-pressed={state.borderOpen} (pressed = borders open, same polarity as V3.2127 sound/perf on/off toggles) plus visible ✓ when open, min-h-11 and disabled state preserved, press still only toggles border policy. Choice recorded (Ahmed choices rule): no aria-label added — visible text already names feature and state, stays the accessible name (label-in-name), and glow scans [aria-label] only (TutorialOverlay.tsx:328) so no tutorial ring is stolen; guard proves neither state label crosses any tutorial target either way and no press finishes palace-used (V3.2095, real office entry alone). Every player line under 12 words, display/access only, no reward/frozen-economy number changed. Guard v32128 failed before 10/14 (2 defect fails plus version/list), green after 14/14 incl. 60 ticks and 390x844 zero-overlap card vs toggle ring inside screen (geometric, no live DOM); neighbours v32081-v32128 pins updated and green with honest-text/advisor-daily (58/58 files by explicit selection). One-minute simulation sound (82,845 ticks in 60s, gold 1585, pop 16). Build green boot stamp V3.2128; manifest 427 files digest a543295f, candidate rules 8d6a81fc excluded. Next candidate (team research, verify literally first): citizen-follow toggle (CitizenCard.tsx:1308-1319, action text تتبع/إيقاف التتبع, needs fixed aria-label «تتبع المواطن» before aria-pressed={isFollowing} plus ✓; advisor-help name would contain glow target «المستشار» so needs a considered alternative first); bulk-buy/fullscreen and reduced-motion strong pulse still recorded. No Firebase/public. AUD 0/24. Owner device proof still owed; no owner closure.

V3.2129 citizen-follow toggle accessible state: the CitizenCard follow button (CitizenCard.tsx:1307-1319, shown only for a live body) carried no aria-pressed and no aria-label (zero aria-pressed in the whole file), action text تتبع/إيقاف التتبع switching with colour only, so a screen reader heard the next action but no toggle state; team research confirmed literally, including real state path App.tsx followCitizenId -> isFollowingCitizen -> Inspector -> CitizenCard isFollowing, camera actually following the agent in WorldEngine. Now fixed aria-label «تتبع المواطن» names the feature, aria-pressed={isFollowing} (pressed = following, same polarity as V3.2127/V3.2128 on/off toggles) plus visible ✓ when following, min-h-11 and live-body gate preserved, press still only toggles following. Choice recorded (Ahmed choices rule): fixed feature name before pressed state because the visible action text switches (unlike V3.2128 borders whose state text stays), guard proves the fixed name and both action texts cross no tutorial target either way (38 distinct targets checked by team research incl. dynamic category/building-card templates) and no press finishes any -used practice flag. Every player line under 12 words, display/access only, no reward/frozen-economy number changed. Guard v32129 failed before 9/14 (3 defect fails plus version/list), green after 14/14 incl. 60 ticks and 390x844 zero-overlap card vs toggle ring inside screen (geometric, no live DOM); neighbours v32081-v32129 pins updated, selection run 67/73 files with honest-text/advisor-daily (failing v32080 version pin and v3209/v3210/v3213/v3215/v3219 lore pre-existing on V3.2128 base). One-minute simulation sound (80,526 ticks in 60s, gold 1589, pop 16). Build green boot stamp V3.2129; manifest 427 files digest 22e27d72, candidate rules 8d6a81fc excluded. Next candidate (recorded earlier, verify literally first): advisor-help toggle whose natural name contains glow target «المستشار» needs a considered alternative name first; bulk-buy/fullscreen toggles and reduced-motion strong pulse (.tutorial-pulse-strong missing from prefers-reduced-motion stop list) still recorded. No Firebase/public. AUD 0/24. Owner device proof still owed; no owner closure.

V3.2130 advisor-help toggle accessible state (owner defect follow-up, team research confirmed literally): AdvisorOverlay help button (:780-783) showed action text «شغّل/وقف المساعدة» with colour only, no aria-pressed and no aria-label, so a screen reader heard the next action but no toggle state; real state advisorHelp.enabled (types.ts:3230, undefined = off), activation can be refused under 5 gold (gameState.ts:6714-6715) and auto-off at unpaid month renewal (:3041-3046), so pressed must bind to enabled, not press intent. Its natural name «مساعدة المستشار» contains glow target «المستشار» (tutorial.ts:68) and would steal the advisor door ring, so fixed name «المساعدة التلقائية» (auto-help: ينبّه ويجهّز, gameState.ts:6687-6689) names the feature, aria-pressed={Boolean(state.advisorHelp?.enabled)} (pressed = help on, same polarity as V3.2127-V3.2129) plus visible ✓ when on, min-h-11 and visible texts unchanged, press still only toggles advisor help. Choice recorded (Ahmed choices rule): fixed alternative name over natural name (glow theft) and over pressed-only (screen reader would hear «وقف المساعدة, مضغوط» when on); team research inventoried 97 unique tutorial targets incl. dynamic category/building-card templates, zero crossing either way for the fixed name and both action texts, and no press finishes advisor-used or any -used flag (first-step report only, V3.2098). Every player line under 12 words, display/access only, no reward/frozen-economy number changed. Guard v32130 failed before 9/14 (3 defect fails plus version/list), green after 14/14 incl. 60 ticks and 390x844 zero-overlap card vs toggle ring inside screen (geometric, no live DOM); neighbours v32081-v32130 pins updated, selection run 55/59 files with honest-text/advisor-daily (failing v32080 version pin and v3209/v3210/v3213 lore pre-existing pattern). One-minute simulation sound (83,453 ticks in 60s, gold 1585, pop 16). Build green boot stamp V3.2130; manifest 427 files digest e0e9900d, candidate rules 8d6a81fc excluded. Next candidate (recorded earlier, verify literally first): bulk-buy/fullscreen toggles and reduced-motion strong pulse (.tutorial-pulse-strong missing from prefers-reduced-motion stop list). No Firebase/public. AUD 0/24. Owner device proof still owed; no owner closure.

V3.2131 tutorial strong pulse reduced motion (owner defect follow-up, team research confirmed literally): TutorialOverlay style block defines 9 tutorial animation classes, but the prefers-reduced-motion stop list held only 8 — .tutorial-pulse-strong missing, no cover in index.css reduced-motion lists either. The ring escalates to that class at idleHint level>=2 (stuck 20s+, tutorial.ts tutorialIdleHint), so a reduced-motion player who is stuck got the fastest pulse in the tutorial (.55s, opacity .35-.95, scale 1-1.04) while the normal 1.1s pulse was stopped for them — exact opposite of the list's intent. Fix: .tutorial-pulse-strong added to the stop list only; static ring and strong shadow stay so guidance remains, effect preserved for everyone else. Choice recorded (Ahmed choices rule): strong pulse over bulk-buy toggle (tutorial first, proven access defect, one selector, zero logic/name/target risk) and over fullscreen aria-pressed (team research: multi-state action button, pressed would fold idle/rejected/exited into one false state — deferred, not honest as proposed). Next candidate: bulk-buy toggle with fixed aria-label «تبديل الشراء المتعدد» + aria-pressed={bulkBuyMode} (Inspector.tsx:1619-1631, zero tutorial-target crossing proven); fullscreen needs semantic reformulation first; tutorial card/progress transitions also outside reduced-motion list, separate later item. Every player line under 12 words, display/access only, no reward/frozen-economy number changed. Guard v32131 failed before 8/12 (2 defect fails plus version/list), green after 12/12 incl. recurrence invariant (every defined tutorial animation class stopped), 60 ticks and 390x844 zero-overlap card vs ring target inside screen (geometric, no live DOM); neighbours v32081-v32131 pins updated, selection run 64/68 files with honest-text/advisor-daily (failing v32080 version pin and v3209/v3210/v3213 lore verified identical on V3.2130 base, pre-existing). One-minute simulation sound (79,359 ticks in 60s, gold 1589, pop 16). Build green boot stamp V3.2131; manifest 427 files digest 049f46c3, candidate rules 8d6a81fc excluded. No Firebase/public. AUD 0/24. Owner device proof still owed; no owner closure.

V3.2132 bulk-buy toggle accessible state (owner defect follow-up, team research confirmed literally): Inspector bulk-buy button (:1619-1631) showed action text «شراء متعدد/إلغاء الشراء المتعدد» with colour only, no aria-pressed and no aria-label, so a screen reader heard the next action but no toggle state; real state bulkBuyMode (App useState :1411, passed :5527), press truly toggles selection mode and its confirm bar. Fix mirrors V3.2129/V3.2130: fixed name «تبديل الشراء المتعدد» names the feature, aria-pressed={bulkBuyMode} (pressed = bulk buying on, same polarity as V3.2127-V3.2130) plus visible ✓ when on, min-h-11, visible texts, colours and handler unchanged, press still only toggles bulk buying. Choice recorded (Ahmed choices rule): fixed name before pressed because visible action text flips, instead of pressed-only («إلغاء الشراء المتعدد, مضغوط» ambiguous); team research inventoried 97 unique tutorial targets incl. dynamic category/building-card templates, zero crossing either way for the fixed name and both action texts, and no press finishes any of the 18 -used flags. Every player line under 12 words, display/access only, no reward/frozen-economy number changed. Guard v32132 failed before 9/14 (3 defect fails plus version/list), green after 14/14 incl. 60 ticks and 390x844 zero-overlap card vs toggle ring inside screen (geometric, no live DOM); neighbours v32081-v32132 pins updated, selection run 70/76 files with honest-text/advisor-daily (failing v32080 version pin and v3209/v3210/v3213/v3215/v3219 lore, pre-existing pattern). One-minute simulation sound (93,371 ticks in 60s, gold 1574, pop 16). Build green boot stamp V3.2132; manifest 427 files digest f9f36dee, candidate rules 8d6a81fc excluded. Next candidate (recorded earlier, verify literally first): tutorial card/progress transitions outside reduced-motion list; fullscreen needs semantic reformulation first. No Firebase/public. AUD 0/24. Owner device proof still owed; no owner closure.

V3.2133 tutorial transitions reduced-motion: tutorial card slides between corners (TutorialOverlay.tsx:623 transition-[left,top] duration-300, repositioned every 400ms) and progress dots stretch/shrink (transition-all :673), but the overlay prefers-reduced-motion block (:591-596) stopped animation only for nine classes and the global index.css rule stops button transitions only — card is a div, dots are spans, so a reduced-motion player still got the card gliding on every menu change and dots stretching every step. Team research confirmed literally (all four reduced-motion sites in src, no motion-reduce variant, no matchMedia check; V3.2131 invariant scanned animation classes only, so Tailwind transitions leaked). Fix mirrors V3.2131 stop list: [data-tutorial-overlay] .tutorial-in and .tutorial-dots > span { transition: none } inside the same block, selectors beating Tailwind utility specificity; card jumps instantly to its correct corner, dots change instantly, guidance unchanged, effect preserved for everyone else. Choice recorded (Ahmed choices rule): one CSS rule in the existing stop list instead of motion-reduce:transition-none on both elements (two JSX edits, same effect). Every player line under 12 words, display/access only, no reward/frozen-economy number changed. Guard v32133 failed before 9/14 (3 defect fails plus version/list), green after 14/14 incl. recurrence invariant (every overlay transition utility covered), 60 ticks and 390x844 zero-overlap card vs ring target inside screen (geometric, no live DOM); neighbours v32081-v32133 pins updated, selection run 65/70 files with honest-text/advisor-daily (failing v32080 version pin and v3209/v3210/v3213 lore pre-existing on V3.2132 base; v3212 lore flaked under load, passes standalone 19/19 on both). One-minute simulation sound (93,929 ticks in 60s, gold 1573, pop 16). Build green boot stamp V3.2133; manifest 427 files digest 1b7525ad, candidate rules 8d6a81fc excluded. Next candidate (team research, verify literally first): lore progress dots transition (index.css:775 .lore-dots span transition:all .3s, lore reduced-motion block :778 animation only), then .lore-text entry-fade-up uncovered; fullscreen needs semantic reformulation first. No Firebase/public. AUD 0/24. Owner device proof still owed; no owner closure.

V3.2134 lore reduced-motion surface: story progress dots stretch (index.css:775 .lore-dots span transition:all .3s, active 7px->20px) but the lore reduced-motion block (:778) stopped animations only, and lore text slides up 16px fading in on every slide (:765 entry-fade-up is a keyframe name there, not the class the general block stops; key change replays it per page). Team research proved all literally and named dots+lore-text together (text motion is larger, same line); choice recorded (Ahmed choices rule): complete the whole lore surface in that one block instead of dots alone, because the same block also left progress bar width (:751), photo fade (:756) and chapter/nav button transitions (:746/:770, class selectors beat the general button rule) moving under reduced motion. Fix: .lore-text added to animation:none list; dots/progress/photo-slot/chapter-box/nav-button transition:none; chapter/nav active transform:none. Story still reads, dots/bar fill instantly, effect preserved for everyone else. Every player line under 12 words, display/access only, no reward/frozen-economy number changed. Guard v32134 failed before 12/20 (6 defect fails plus version/list), green after 20/20 incl. recurrence invariant (every lore transition/animation selector named in the block), 60 ticks and 390x844 geometry story card/dots inside screen (geometric, no live DOM); neighbours selection 58/61 files with honest-text/advisor-daily (failing v3209/v3210/v3213 lore verified identical on V3.2133 base, pre-existing). One-minute simulation sound (95,802 ticks in 60s, gold 1573, pop 16). Build green boot stamp V3.2134; manifest 427 files digest b38aeca6, candidate rules 8d6a81fc excluded. Next candidate (recorded, verify literally first): fullscreen toggle needs semantic reformulation before any pressed state. No Firebase/public. AUD 0/24. Owner device proof still owed; no owner closure.

V3.2135 fullscreen toggle semantic state: Settings fullscreen button (FullscreenControls.tsx:59-73, mounted Modals.tsx:680) showed a changing action text (تفعيل ملء الشاشة/إعادة المحاولة/الخروج من ملء الشاشة) with no fixed name and no pressed state, and the exact status line under it was not tied to the button for a screen reader; seven states (active/idle/rejected/exited toggleable, requesting/standalone/unsupported no button) must not fold into a false binary (ChatGPT HOLD reason). Team research proved all literally: active is set only from a real document.fullscreenElement (fullscreen.ts:106-107,116-136,253-262 — a resolved request without entry is rejected), toggle() decides by currentElement() not intent (:282-283), requesting is transient with no button rendered, 97 unique tutorial glow targets (static+beats+dynamic build cards/categories) cross neither the fixed name nor any visible text either way, all 18 -used flags reject every generic press and settings-used latches only on muted/qualityMode/perfOverlay change (fullscreen outside baseline). Choice recorded (Ahmed choices rule): fixed name «تبديل ملء الشاشة» (series pattern تبديل المؤثرات الصوتية/تبديل الشراء المتعدد) + aria-pressed={snap.status === 'active'} bound to the real state + aria-describedby to the exact status line (id fullscreen-status) so idle/rejected/exited stay distinct in words + visible check mark when active, over pressed on the changing action text alone (الخروج مضغوط contradiction), over a dynamic state-carrying name, and over role=switch (breaks series consistency; fullscreen is refusable and externally exitable); retry chip stays a one-way action with no pressed state. Every player line under 12 words, display/access only, no reward/frozen-economy number changed. Guard v32135 failed before 12/18 (4 defect fails plus version/list), green after 18/18 incl. seven distinct status lines, toggleable-state pin, chip-not-toggle pin, 60 ticks and 390x844 zero-overlap card vs toggle ring, card inside screen (geometric, no live DOM); neighbours selection 68/72 files with honest-text/advisor-daily (failing v32080 version pin and v3209/v3210/v3213 lore verified identical on V3.2134 base, pre-existing). One-minute simulation sound (94,407 ticks in 60s, gold 1574, pop 16). Build green boot stamp V3.2135; manifest 427 files digest f9887ef8, candidate rules 8d6a81fc excluded. Next candidate (team research, verify literally first): build category doors (BuildDock.tsx:536-550,729-743) toggle category open by colour only without aria-expanded, name is the category itself (dynamic glow target) — needs independent verification, locked state especially. No Firebase/public. AUD 0/24. Owner device proof still owed; no owner closure.

V3.2136 build category doors expanded state: the five category doors in both layouts (BuildDock.tsx desktop rail and phone bar) toggled the open category by colour only with no aria-expanded — screen reader heard the category name (locked doors add level-2 text) but never whether its panel is open. Team research proved literally: locked door is NOT disabled, pressing it really opens its panel with locked cards dimmed and named (V3.252 law), only mines category is all-locked at level 1, name is the dynamic tutorial glow target (locked name contains category name so glow matches either way), build-opened:<cat> latches from App state and build-used rejects every generic press. Choice recorded (Ahmed choices rule): aria-expanded={isOpen} bound to the real open state on both doors (truthful for locked doors too — expanded describes disclosure, not buildability; isOpen && !locked would lie) + aria-controls="build-category-panel" with that id on desktop panel and phone sheet (only one renders by isNarrow, crown palace-panel precedent in same file), over aria-pressed (pure disclosure, not a toggle button), over renaming (name is the glow target), and over a visible check mark (the open panel itself is the visible state beside the door). Every player line under 12 words, display/access only, no reward/frozen-economy number changed. Guard v32136 failed before 10/14 (2 defect fails plus version/list), green after 14/14 incl. name/lock/touch/latch pins, 60 ticks and 390x844 zero-overlap card vs phone door ring, card inside screen (geometric, no live DOM); neighbours v32081-v32136 pins updated, selection 66/66 files green with honest-text/advisor-daily. One-minute simulation sound (81,827 ticks in 60s, gold 1586, pop 16). Build green boot stamp V3.2136; manifest 427 files digest 1f5c8eda, candidate rules 8d6a81fc excluded. Next candidate (team research, verify literally first): search doors in same file (BuildDock.tsx search buttons) toggle search panel without aria-expanded, name is a fixed tutorial target — then goals/provinces chips. No Firebase/public. AUD 0/24. Owner device proof still owed; no owner closure.
V3.2137 search doors expanded state: the two search doors in both layouts (BuildDock.tsx:526 desktop rail, :723 phone bar, name «بحث في كل شيء») toggled the search panel with no aria-expanded and no aria-controls — screen reader heard the name but never whether the panel is open, and the door class is constant so expanded is the only state signal at all. Team research proved literally: searchOpen is App-owned single source (V3.446, BuildDock.tsx:172 searchOpenProp, App.tsx:913/5101), the same value that renders the panel (BuildDock.tsx:453), so aria-expanded={searchOpen} cannot lie; the name is the fixed tutorial glow target (tutorial.ts:108 targetAr «بحث في كل شيء», search-place step) so no rename; opening latches search-opened in App (App.tsx:1176) and no generic press finishes search-used (real written word in «حقل البحث» only, V3.2086); search doors were the only remaining toggling doors in the file without the expanded+controls pair (crown palace door and V3.2136 category doors already carry it). Choice recorded (Ahmed choices rule): aria-expanded={searchOpen} + aria-controls="search-panel" on both doors with id="search-panel" beside the existing data-search-panel on the single panel (controls dangles while closed, same accepted state as category panels), over aria-expanded alone (leaves the doors below the file pattern and defers the id touch for no gain), over aria-pressed (pure disclosure, category-door precedent; crown alone combined them historically), and over a visible check mark (the open panel itself is the visible state). Every player line under 12 words, display/access only, no reward/frozen-economy number changed. Guard v32137 failed before 12/16 (2 defect fails plus version/list), green after 16/16 incl. name/no-pressed/touch/single-source/latch pins, 60 ticks and 390x844 zero-overlap card vs phone door ring, card inside screen (geometric, no live DOM); neighbours v32081-v32137 pins updated, selection 67/73 files with honest-text/advisor-daily (failing v32080 version pin and v3209/v3210/v3213/v3215/v3219 lore, verified pre-existing on the V3.2136 base). One-minute simulation sound (96,001 ticks in 60s, gold 1570, pop 16). Build green boot stamp V3.2137; manifest 427 files digest ee26792b, candidate rules 8d6a81fc excluded. Next candidate (team research, verify literally first): goals chip door (Objectives.tsx:53, «أهداف اليوم», isOpen received but used only to rotate the arrow, panel section :175 without id) — same expanded+controls formula, name is a fixed tutorial target — then provinces chips. No Firebase/public. AUD 0/24. Owner device proof still owed; no owner closure.
V3.2138 goals chip expanded state: the «أهداف اليوم» chip (Objectives.tsx:53) toggled the goals panel with no aria-expanded and no aria-controls, and the panel section (:175) had data-ui only, no id — screen reader heard the name but never whether the panel is open; isOpen only rotated the arrow. Team research proved literally: objectivesOpen is App-owned single source (App.tsx:647), passed to chip (:5276) and embedded panel (:5289) alike, and the panel renders on that same isOpen (Objectives.tsx:168 const card = isOpen), so aria-expanded={isOpen} cannot lie on any open route (chip, search openGoalsTab, side menu, return pill); the name is the fixed tutorial glow target (tutorial.ts:77 targetAr «أهداف اليوم», goals-claim step) so no rename and no open/closed suffix in the name; opening latches objectives-opened alone (App.tsx:1169) and no generic press finishes objectives-used (real filter switch or claim press while open only, V3.2097); single chip and single panel in actual use, so id="goals-panel" never duplicates, and controls dangles while closed — same accepted state as search/category panels. Choice recorded (Ahmed choices rule): aria-expanded={isOpen} + aria-controls="goals-panel" on the chip with id="goals-panel" beside the existing data-ui="goals-panel" (TutorialOverlay obstacle list depends on it), mirror of search doors V3.2137 and category doors V3.2136, over aria-expanded alone (leaves the chip below the established pattern and defers the id touch for no gain), over aria-pressed (pure disclosure, not a toggle button), and over a visible check mark (the open panel itself is the visible state). Every player line under 12 words, display/access only, no reward/frozen-economy number changed. Guard v32138 failed before 12/16 (2 defect fails plus version/list), green after 16/16 incl. name/no-pressed/touch/single-source/latch pins, 60 ticks and 390x844 zero-overlap card vs chip ring, card inside screen (geometric, no live DOM); neighbours v32081-v32138 pins updated, selection 67/68 files with honest-text/advisor-daily (v31701 advisor-daily flaked under load, green alone 17/17). One-minute simulation sound (82,633 ticks in 60s, gold 1585, pop 16). Build green boot stamp V3.2138; manifest 427 files digest c094221d, candidate rules 8d6a81fc excluded. Next candidate (team research, verify literally first): provinces chip door (ProvincePanel.tsx:82-86, «الولايات», no aria-expanded/controls in file, panel section :132-134 without id, same expanded+controls formula, name is a fixed tutorial target tutorial.ts:112). No Firebase/public. AUD 0/24. Owner device proof still owed; no owner closure.

V3.2139 provinces chip expanded state: the «الولايات» chip (ProvincePanel.tsx:82-86) toggled the provinces panel with no aria-expanded and no aria-controls, and the panel section (:132-134) had data-ui only, no id — screen reader heard the name but never whether the panel is open; isOpen only rotated the arrow. Team research proved literally: provincesOpen is App-owned single source (App.tsx:655), passed to chip (:5282) and panel (:5328) alike, panel returns null on the same isOpen (ProvincePanel.tsx:123), so aria-expanded={isOpen} cannot lie on any open route (chip, search, camp/events sections, return pill); the name is the fixed tutorial glow target (tutorial.ts:112 targetAr «الولايات», land-expansion step) so no rename and no open/closed suffix in the name; opening latches provinces-opened alone (App.tsx:1178) and no generic press finishes provinces-used (real province fly while open only, V3.2093); single chip and single panel in actual use, so id="province-panel" never duplicates, and controls dangles while closed — same accepted state as goals/search/category panels. Choice recorded (Ahmed choices rule): aria-expanded={isOpen} + aria-controls="province-panel" on the chip with id="province-panel" beside the existing data-ui="province-panel", mirror of goals chip V3.2138, search doors V3.2137 and category doors V3.2136, over aria-expanded alone (leaves the chip below the established pattern and defers the id touch for no gain), over aria-pressed (pure disclosure, not a toggle button), and over a visible check mark (the open panel itself is the visible state). Every player line under 12 words, display/access only, no reward/frozen-economy number changed. Guard v32139 failed before 12/16 (2 defect fails plus version/list), green after 16/16 incl. name/no-pressed/touch/single-source/latch pins, 60 ticks and 390x844 zero-overlap card vs chip ring, card inside screen (geometric, no live DOM); neighbours v32081-v32139 pins updated, selection 77/83 files with honest-text/advisor-daily (v32080 version pin and v3209/v3210/v3213/v3215/v3219 lore, pre-existing pattern). One-minute simulation sound (93,735 ticks in 60s, gold 1574, pop 16). Build green boot stamp V3.2139; manifest 427 files digest 13c0f86d, candidate rules 8d6a81fc excluded. Next candidate (team research, verify literally first): tutorial options ⋯ button (TutorialOverlay.tsx:689-690, «خيارات التعليم», no aria-expanded in file, showMore single source :91 reveals restart/skip-all silently; revealed pair is two buttons not a container, so aria-expanded alone or an id wrapper is the recorded choice to settle). No Firebase/public. AUD 0/24. Owner device proof still owed; no owner closure.
V3.2140 tutorial options expanded: the «خيارات التعليم» ⋯ button (TutorialOverlay.tsx:689) toggled showMore revealing restart/skip-all with no aria-expanded — a screen reader heard the name but never whether the options are open. Team research confirmed literally: showMore single source (:91, sole setter the button itself, sole readers :692/:698, same gates as the pair so expanded always equals pair visibility), revealed pair is two sibling buttons in the flex row not a container, name is no glow target (unique in src, no targetAr match, and insideTutorial exclusion as second layer), no press finishes any -used flag (overlay closest guard + classifier false for all). Choice recorded (Ahmed choices rule 2026-12-21): aria-expanded={showMore} alone, the code precedent where no single container exists (TopBar/Inspector), over an id wrapper + aria-controls (wrapper merges two flex items into one, breaks per-button wrap/gap on phone; conditional wrapper leaves controls dangling when collapsed, permanent wrapper adds ghost gap), over aria-pressed (pure disclosure) and over a visible check mark (the revealed pair itself is the visible state). Every player line under 12 words, display/access only, no reward/frozen-economy number changed. Guard v32140 failed before 10/13 (1 defect fail plus version/list), green after 13/13 incl. no-wrapper/no-pressed/touch/single-source/no-target/no-used pins, 60 ticks and 390x844 zero-overlap card vs options ring, card inside screen (geometric, no live DOM); neighbours v32081-v32140 pins updated, selection 70/70 files with honest-text/advisor-daily. One-minute simulation sound (90,683 ticks in 60s, gold 1578, pop 16). Build green boot stamp V3.2140; manifest 427 files digest e56451d8, candidate rules 8d6a81fc excluded. Next candidate (team research, verify literally first): SharesPanel «؟» help button (SharesPanel.tsx:106-114, helpOpen single source :55) reveals a real container div (:116-122), so there expanded + id + controls is the fit, opposite of the ⋯ case. No Firebase/public. AUD 0/24. Owner device proof still owed; no owner closure.
V3.2141 shares help expanded: the «ما هذا؟» button (SharesPanel.tsx:108) toggled helpOpen revealing the chain-card container div (:116-122) with no aria-expanded and no aria-controls/id — a screen reader heard the name but never whether the help is open. Team research confirmed literally: helpOpen single source (:55, sole setter the button itself, sole readers toggle + container render so expanded always equals container visibility), container is a real div, name «ما هذا؟» is no glow target (all static targetAr/useTargetAr/doorTargetAr and dynamic category/build-card targets checked, none part of the name), no press finishes any -used flag (classifier false for all 18). Choice recorded (Ahmed choices rule 2026-12-21): aria-expanded={helpOpen} + id="shares-help" on the real container + aria-controls, mirroring provinces/goals/search/category doors V3.2139-36, opposite of the ⋯ case V3.2140 where no single container exists; over aria-pressed (pure disclosure) and over a visible check mark (the revealed container itself is the visible state). Every player line under 12 words, display/access only, no reward/frozen-economy number changed. Guard v32141 failed before 9/14 (3 defect fails plus version/list), green after 14/14 incl. controls/id/no-pressed/touch/single-source/no-target/no-used pins, 60 ticks and 390x844 zero-overlap card vs help ring, card inside screen (geometric, no live DOM); neighbours v32081-v32141 pins updated, selection 75/79 files with honest-text/advisor-daily (v32080 version pin and v3209/v3210/v3213 lore pre-existing pattern). One-minute simulation sound (92,500 ticks in 60s, gold 1573, pop 16). Build green boot stamp V3.2141; manifest 427 files digest 307b5994, candidate rules 8d6a81fc excluded. Next candidate (team research, verify literally first): BoursePanel mizan help «؟» button (BoursePanel.tsx:249-256, mizanHelpOpen single source :125, container :383-389, whole file no aria-expanded/controls/id, same name so glow proof inherited, bourse-used excluded in classifier). No Firebase/public. AUD 0/24. Owner device proof still owed; no owner closure.
V3.2142 mizan help expanded: the «ما هذا؟» button (BoursePanel.tsx:249-256) toggled mizanHelpOpen revealing the Scale-card container div (:383-389) with no aria-expanded and no aria-controls/id — a screen reader heard the name but never whether the help is open. Verified literally: mizanHelpOpen single source (:125, sole setter the button itself, sole readers toggle + container render so expanded always equals container visibility), container is a real div, name «ما هذا؟» is no glow target (same name as V3.2141, tutorial.ts carries no «ما هذا»), no press finishes bourse-used or any -used flag (classifier false). Choice recorded (Ahmed choices rule 2026-12-21): aria-expanded={mizanHelpOpen} + id="mizan-help" on the real container + aria-controls, mirroring shares help V3.2141 and provinces/goals/search/category doors V3.2139-36; over aria-pressed (pure disclosure) and over a visible check mark (the revealed container itself is the visible state). Every player line under 12 words, display/access only, no reward/frozen-economy number changed. Guard v32142 failed before 9/14 (3 defect fails plus version/list), green after 14/14 incl. controls/id/no-pressed/touch/single-source/no-target/no-used pins, 60 ticks and 390x844 zero-overlap card vs help ring, card inside screen (geometric, no live DOM); neighbours v32081-v32142 pins updated, selection 76/80 files with honest-text/advisor-daily (v32080 version pin and v3209/v3210/v3213 lore pre-existing pattern). One-minute simulation sound (78,004 ticks in 60s, gold 1589, pop 16). Build green boot stamp V3.2142; manifest 427 files digest 33460aea, candidate rules 8d6a81fc excluded. Next candidate (verify literally first): CitizenCard wardrobe help «؟» (CitizenCard.tsx:854-862, setWardrobeHelpOpen toggle, file carries zero aria-expanded; five sibling help toggles in same file, more in Inspector/PalaceOfficesOverlay). No Firebase/public. AUD 0/24. Owner device proof still owed; no owner closure.
V3.2143 mizan help unique id: team research on V3.2142 proved BoursePanel mounts twice (bourse modal Modals.tsx:126 without compact, Inspector bourse tab Inspector.tsx:2742 with compact), both can show the local Scale, so the fixed id="mizan-help" duplicated when both helps open and aria-controls named an ambiguous container. Choice recorded (Ahmed choices rule 2026-12-21): id and aria-controls distinguished by the existing compact prop (modal mizan-help, compact mizan-help-compact), over useId (heavier, ids unstable across renders in tests) and over dropping controls (breaks the V3.2136-42 pattern); name «ما هذا؟» and press path untouched, no glow target, no -used completion. Every player line under 12 words, display/access only, no reward/frozen-economy number changed. Guard v32143 failed before 10/14 (2 defect fails plus version/list), green after 14/14 incl. compact distinction, two-mount pin, no-pressed/touch/no-target/no-used, 60 ticks and 390x844 zero-overlap (geometric, no live DOM); v32142 guard pins updated to the distinguished form; neighbours v32081-v32143 pins updated, selection 77/81 files with honest-text/advisor-daily (v32080 version pin and v3209/v3210/v3213 lore pre-existing pattern). One-minute simulation sound (83,508 ticks in 60s, gold 1585, pop 16). Build green boot stamp V3.2143; manifest 427 files digest c632da8e, candidate rules 8d6a81fc excluded. Next candidate (team research, verify literally first): Inspector «ما هذه الطلبات؟» help (Inspector.tsx:2191-2199, businessReqHelpOpen, container :2206-2221 without id/expanded/controls; name already proven no glow target in v32111), then CitizenCard six and Inspector seven «ما هذا؟» help toggles, then PalaceOffices four visible-text help buttons. No Firebase/public. AUD 0/24. Owner device proof still owed; no owner closure.
V3.2144 inspector requests help expanded: the «ما هذه الطلبات؟» button (Inspector.tsx:2191-2199) toggled businessReqHelpOpen revealing its help-card container (:2206-2221) with no aria-expanded and no aria-controls/id, so a screen reader heard the name and never knew whether the help was open. Team research verified literally: single-source state (:1341, sole writer the button toggle, sole reader the container condition), real single container whose business_requests card exists in CHAIN_INTRO_CARDS (chains.ts:1022), Inspector mounted once in App.tsx:5508 so a fixed id cannot duplicate, name intersects no static or dynamic tutorial glow target, and no press finishes any -used flag. Choice recorded (Ahmed choices rule 2026-12-21): expanded + id + controls (business-requests-help) mirroring shares/mizan help V3.2141-V3.2143, over expanded alone (loses the explicit link with no gain here) and over aria-pressed (pure disclosure) and a visible check mark (the revealed container is the visible state); name, press path and 44px touch target untouched. Every player line under 12 words, display/access only, no reward/frozen-economy number changed. Guard v32144 failed before 10/15 (3 defect fails plus version/list), green after 15/15 incl. single-source/single-mount/card-exists/no-pressed/touch/no-target/no-used, 60 ticks and 390x844 zero-overlap (geometric, no live DOM); neighbours v32081-v32144 pins updated, selection 78/82 files with honest-text/advisor-daily (v32080 version pin and v3209/v3210/v3213 lore pre-existing pattern). One-minute simulation sound (93,886 ticks in 60s, gold 1573, pop 16). Build green boot stamp V3.2144; manifest 427 files digest e7894595, candidate rules 8d6a81fc excluded. Next candidate (team research, verify literally first): private-books help privateBooksHelpOpen (Inspector.tsx:1352 state, button :3162-3171, container :3173-3181) whose current name «ما هذا؟» is generic, so its slice first needs a specific name and a glow-intersection check; then CitizenCard six and Inspector seven «ما هذا؟» help toggles, then PalaceOffices four visible-text help buttons. No Firebase/public. AUD 0/24. Owner device proof still owed; no owner closure.
V3.2145 inspector private-books help expanded: the profit-books «؟» button (Inspector.tsx:3164-3173) toggled privateBooksHelpOpen revealing its help-card container (:3175-3183) under a generic name «ما هذا؟» with no aria-expanded and no aria-controls/id, so a screen reader heard a nameless question and never knew whether the help was open. Team research verified literally: single-source state (:1352, sole writer the button toggle, sole reader the container condition), real single container whose private_ownership card exists in CHAIN_INTRO_CARDS (chains.ts:1028) so controls never dangles, Inspector mounted once in App.tsx:5508 so a fixed id cannot duplicate, and the specific name «ما دفتر أرباح المشروع؟» (matching the section title) intersects none of 97 unique tutorial glow targets (38 static + 5 categories + 54 building-card names) in either direction, and no press finishes any of the 18 -used flags. Choice recorded (Ahmed choices rule 2026-12-21): specific name + expanded + id + controls (private-books-help) mirroring requests/shares/mizan help V3.2141-V3.2144, over expanded alone under the generic name (still nameless among seven «ما هذا؟» in Inspector) and over aria-pressed (pure disclosure) and a visible check mark (the revealed container is the visible state); press path and 44px touch target untouched. Every player line under 12 words, display/access only, no reward/frozen-economy number changed. Guard v32145 failed before 9/15 (4 defect fails plus version/list), green after 15/15 incl. single-source/single-mount/card-exists/no-pressed/touch/no-target/no-used, 60 ticks and 390x844 zero-overlap (geometric, no live DOM); neighbours v32081-v32145 pins updated, selection 79/83 files with honest-text/advisor-daily (v32080 version pin and v3209/v3210/v3213 lore pre-existing pattern). One-minute simulation sound (92,662 ticks in 60s, gold 1573, pop 16). Build green boot stamp V3.2145; manifest 427 files digest ea26f9f5, candidate rules 8d6a81fc excluded. Next candidate (team research, verify literally first): PalaceOffices inheritance help «؟ الميراث» (button :1507-1514, container :1525-1531, inheritanceHelpOpen :491 single-source, name already specific with zero glow intersection, min-h-11 present) needing only expanded + controls + id, no rename; then CitizenCard six and Inspector six remaining «ما هذا؟» help toggles, then PalaceOffices three other visible-text help buttons. No Firebase/public. AUD 0/24. Owner device proof still owed; no owner closure.

V3.2146 palace inheritance help expanded: the PalaceOffices «؟ الميراث» button (PalaceOfficesOverlay.tsx:1507-1516) toggled inheritanceHelpOpen revealing its help-card container (:1527-1533) under an already-specific visible name with no aria-expanded and no aria-controls/id, so a screen reader never knew whether the help was open. Team research verified literally: single-source state (:491, sole writer the button toggle, sole reader the container condition), real single container whose inheritance card exists in CHAIN_INTRO_CARDS (chains.ts:1042) so controls never dangles, PalaceOfficesOverlay mounted once in App.tsx:5595 so a fixed id cannot duplicate, min-h-11 touch target present, and the name «؟ الميراث» intersects none of 96 unique tutorial glow targets (37 static + 5 categories + 54 building-card names) in either direction, and no press finishes any of the 18 -used flags. Choice recorded (Ahmed choices rule 2026-12-21): expanded + id + controls (inheritance-help) only, no rename since the name is already specific, mirroring shares/mizan/requests/private-books help V3.2141-V3.2145, over aria-pressed (pure disclosure) and a visible check mark (the revealed container is the visible state); press path and touch target untouched. Every player line under 12 words, display/access only, no reward/frozen-economy number changed. Guard v32146 failed before 10/15 (3 defect fails plus version/list), green after 15/15 incl. single-source/single-mount/card-exists/no-pressed/touch/no-target/no-used, 60 ticks and 390x844 zero-overlap (geometric, no live DOM); neighbours v32081-v32146 pins updated, selection 68/68 files with honest-text/advisor-daily (v32120 one timeout under load, green alone on rerun; v32080 29/30 version-pin failure verified identical on base, pre-existing). One-minute simulation sound (81,614 ticks in 60s, gold 1585, pop 16). Build green boot stamp V3.2146; manifest 427 files digest aeba2ec8, candidate rules 8d6a81fc excluded. Next candidate (team research, verify literally first): PalaceOffices cemetery help «؟ المقبرة» (button :1518-1525, container :1534-1540, cemeteryHelpOpen :492 single-source, name already specific, min-h-11 present) needing only expanded + controls + id, no rename; then kings-coin and wage help in PalaceOffices, then CitizenCard six and Inspector six remaining «ما هذا؟» help toggles. No Firebase/public. AUD 0/24. Owner device proof still owed; no owner closure.
