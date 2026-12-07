# The outside pass on the compiled analysis: what it said

Sent on 7 December 2026 as the compiled analysis (every run, every measured number, the twelve open questions), in a
guest session with no source code and no file names in the brief. This is a faithful record of the answer, kept close to
its own words, organised by the questions that were asked. It is not a plan and nothing in it has been built. Nothing
here counts as a finding until it is measured in the game.

The answer was cut off by the guest session's own limit while it was in the last part of question twelve (reporting
distribution). Its fourth section, on what might be an artefact rather than a finding, never arrived. The cut is marked
where it happens.

## Its headline reading

The project has made real progress on correctness, but its biggest remaining problems are now about economic and social
behaviour rather than bookkeeping. It is increasingly good at measuring what its rules do, and not yet equally good at
showing that those rules produce a convincing society. Gold conservation, the ledgers balancing, deterministic
comparisons and the daily-versus-monthly settlement correction are all achievements, but none of them shows the
underlying economic relationships are plausible. It would put the next phase on three things: how households actually
behave, the link between political decisions and material outcomes, and whether the political indicators mean what they
are taken to mean.

## 1. The three weakest parts of the model

### 1.1 Poverty and household survival are badly represented

Its reading of the poverty numbers: baseline 78, duty without wages 91.5, daily wages without duty 53.4, duty with
daily wages 59.7, intended band 66-72. The important result is not that the kingdom is poor. It is that giving people
work improves things enormously, while the tax that pays for that work makes the measured result slightly worse than
wages alone. Three consequences follow.

Employment is doing too much of the work. The model draws a fairly direct line from a wage-paying post to poverty
falling, which risks making the crown's hiring the single determinant of household welfare. A convincing economy should
have several competing routes to household security: private work, self-employment and business income, farm production
and land, transfers inside the household, savings built in good years, and public work or relief. If public wages are
the only reliable way out of poverty, the model will always favour a large wage-paying crown whether or not that is
sustainable.

One poverty number is carrying several different conditions. A household with no income but land is not the same as one
with no income, no land and no savings, and someone just under the threshold is not the same as someone with no means of
subsistence. It would separate income poverty, material deprivation (can necessities actually be obtained), asset
poverty (productive assets or savings), and persistence (how many years below the line). Those can tell very different
stories. The honest counter may be honest about wages and arrears without being an adequate measure of economic
security.

The experiment is unusually artificial. A frozen trading kingdom with one private shop and one crown cafe, adults given
forty gold each, and no full daily run is a useful controlled experiment but not evidence that the same relationships
hold in a working kingdom. The document says the full daily path is not in the wage measurement; that is a major
qualification. If daily activity changes spending, work or consumption, 59.7 could move a long way.

Its verdict: the economy measures transfers and income far better than it measures resilience. It can say whether
someone received money, less convincingly whether they became secure. That should be the first priority.

### 1.2 The tax confuses ability to pay with available cash

It calls the cash cap the single most consequential economic assumption in the document. The crown takes the smaller of
the rate's share and the household's cash, and the consequence is stark: at year 200, rates of 0.099 and 0.049 both
collect 267.1; at year 400, 0.084 and 0.042 both collect 2,872.7. Halving the rate does not change the money collected.

That is consistent with the rule but economically odd: the model treats cash in hand as the main limit on taxation
rather than treating tax as a claim on economic activity. A household can own good land, expect a harvest, hold valuable
stock, carry debts and still have little coin today; the rule reads it as unable to pay. A household with some cash and
poor prospects gets taxed despite little resilience. Politically the result is a kingdom where tax policy is inert for
centuries, which may suit a narrow model of subsistence but is hard to defend as a general property of a pre-monetary
economy, where obligations could be paid in kind, in labour or against future production.

Its verdict: the cash cap is too blunt, but it would not simply remove it. Households genuinely cannot hand over money
they do not have. The missing piece is any other way of representing capacity to pay, and the difference between unable
to pay and unable to pay in cash today.

### 1.3 Politics measures outcomes without carrying them back into the world

Its most important criticism. The document says politics reads the world and never writes to it, which makes it a
system for interpreting politics rather than a political simulation. It can produce standing, elite loyalty, riot,
flight, voice, quiet, townsmen grievance and townsmen crisis, and none of those change wages, prices, work, harvests or
household conditions. Political behaviour should not only describe economic conditions; it should shape what comes next.
A town that is squeezed demands concessions, the crown answers, and that answer should change the town's incentives and
the crown's own future capacity: less revenue for public wages, different spending priorities, more or less urban
investment, changed private activity, changed confidence, changed willingness of other groups to accept tax.

The concession experiment shows the gap. The new answer gives higher final standing, fewer years below the riot
threshold, less flight, slightly fewer wars and a fuller treasury, but the mechanism behind the treasury difference is
still unexplained: the paths diverge at the crisis and eventually the tax bases differ, and the document has not
established why.

Its verdict: the politics layer is better at naming dissatisfaction than at simulating what bargaining does. That is a
reason to build the feedback between political decisions, institutional capacity and household behaviour, not a reason
to discard it.

## 2. The six improvements it would build, ranked by how much they change behaviour

1. Give every household a proper balance sheet: cash, productive assets, land and its yield, stored produce, obligations
owed, debt, expected income, minimum needs; and separate income, wealth, liquidity and consumption. A farm can have a
harvest and no cash, a merchant stock and no cash, a pensioner savings and no income, and tax should see the difference.
Add seasonal obligations so that capacity does not rest on one cash snapshot. The test that matters: two kingdoms with
the same total wealth but different distributions should behave differently in believable ways. If they do not, the
balance sheet is adding nothing. It ranks first because tax, poverty, mobility, inequality and resilience all sit on
this distinction.
2. Make political decisions leave a permanent mark. A concession should change the actual distribution of costs,
resources and obligations, not just a standing score, and it should be possible to tell immediate relief from
long-term institutional change, from fiscal cost, from economic consequence, from the option to renegotiate. One
concession might steady the kingdom while emptying the treasury; another might steady it and grow the economy later.
Those must be different outcomes, not assumed to be the same. The test: run matched political experiments and decompose
the differences year by year, recording when each underlying variable first diverges rather than discovering at year 600
that the tax base moved. A working model should be able to tell the chain: decision, behaviour, economy, fisc, politics.
3. Replace the single poverty number with a household welfare model: income security, consumption security, asset
security and persistence, with categories for temporarily poor, chronically poor, asset-poor, income-poor but
asset-secure, and subsistence-insecure. Keep the existing counter as the comparable headline, but stop letting it stand
for the kingdom's welfare. The test: kingdoms with the same headline rate but different food insecurity, asset
liquidation, deaths, debt, inherited poverty and recovery after a shock are different societies, and the model should say
so. This also stops crown hiring from looking like a universal success because one income statistic improved.
4. Give social groups a memory. For each group track its current position, what it has paid, what it has received, past
concessions, broken promises, how long deprivation has lasted and how much influence it believes it has. Twenty years of
heavy payment should not look like one year of it, and a concession should not wipe out history on the day it lands. The
test: identical current conditions with different histories of taxation and treatment should produce different crisis
frequency, different time to renewed grievance, different participation, migration and riot, and different responses to
the next concession.
5. Build a real public finance system: trade duties, land tax, household tax, urban levies, obligations in kind, wages,
relief, debt service and administration, each sensitive to the activity it taxes. The duty takes a tenth of the seller's
share, about seven percent of the ticket; that is a fine mechanism to try but not a universal answer, and different
kinds of trade should answer taxation differently. The test: three kingdoms with equal total revenue but different
revenue structures should not be equally steady after a bad harvest, a trade disruption or a crisis.
6. Let households change class by more than birth, death and buying land: apprenticeship, schooling, changing trade,
marriage and inheritance, land purchase, starting a business, debt, bankruptcy. Schooling should open opportunities, not
just feed a political formula. The test: mobility between generations and between trades, land and wealth concentration,
business survival, and how many children end up in a different class from their parents.

## 3. Its answers to the twelve open questions

**1. Can the treasury divergence be made a rule?** Yes, but be careful about calling the current result a rule. The
evidence shows the paths diverge at the crisis, the treasury difference is carried by tax collection, the difference
appears in the tax base, and it is not the immediate cost of the concession. It does not show why the tax bases differ.
Its leading guess is that the concession changes who holds what, which changes activity and then taxable wealth, and it
insists that stays a guess. The experiment: one seed, every year, recording population, income distribution, land
distribution, liquid wealth, taxable income, tax collected, relief paid and activity by household type, and find the
first year any of them diverges; then hold the concession but force the old side's tax base to stay unchanged, and if the
treasury difference disappears the tax base is the cause; then hold household composition constant. Understanding the
first few years of divergence does not need eight hundred years of recomputation.

**2. Is the cash-capped tax plausible or an artefact?** Both. The principle is sound and the implementation too
restrictive: it makes rates nearly irrelevant while cash is scarce, so a government can halve a rate without lowering the
burden. It would keep the cash limit and add other forms of obligation, and above all split liability from collection. A
household can owe a tax it cannot pay today; the unpaid part becomes arrears, a claim on future income, an obligation in
kind, or a debt that is eventually written off. That makes tax policy matter before the kingdom is rich, and it creates
political consequences worth having.

**3. Is a one-year delay no relief?** A year's lag is realistic in some circumstances, but it is not no relief. Two
different questions: did the crown eventually lower the burden, and did it lower it in time to prevent this crisis. A
concession that lands next year cannot undo this year's grievance, but it can decide whether the grievance comes back.
It would separate immediate crisis resolution, later reduction of grievance, and long-term trust, which the current model
appears to run together. It also suggests separating an announced concession from a delivered one: a promise moves
expectations a little, delivery moves the world, and failure to deliver costs trust.

**4. What would buying back a permanent concession look like?** It should not be reversed just because the crown wants
the revenue; that destroys the credibility of agreements. Three routes: negotiated buyback (compensation for restored
authority or revenue, paid as a lump sum, a recurring payment or another privilege); conditional renegotiation (the
concession is tied to a term or a fiscal condition agreed when it was granted); and political restoration (the crown
earns authority back by providing services or winning the group's support), which it finds the most interesting because
it makes legitimacy something that can be rebuilt. Compare all three plus unilateral reversal on long-term revenue,
standing, recurrence of crisis, trust and the true cost of restoration. Its preference: buyback as the main route, with
unilateral reversal carrying serious political consequences.

**5. Is the 66-72 band right for a kingdom that pays wages?** The document does not carry enough to answer. The band is
authored, not derived, and the old baseline was a kingdom that was dying, five to nine people left and extinction within
six to nine years, which is no reference population for a healthy kingdom. 59.7 being better than that baseline does not
make it healthy, and the target should not be moved to make today's results look acceptable. It would settle the band
with independent indicators instead: population stability, food security, household survival, ability to replace
productive assets, mobility between generations, resilience. A kingdom with 60 percent income poverty but steady
consumption, intact assets and a growing population may be healthier than one with 68 percent and severe asset
depletion. Its recommendation: keep 66-72 as a historical comparison target and stop treating it as the definition of a
healthy kingdom.

**6. Pensioner burden and business-owner duty: defects or design?** Different things. On pensioners it is probably worth
investigating: 36.14 per person against 12.33 for a wage earner is roughly three times, and pensioners may have least
ability to replace income, but we do not know their wealth, income, savings, what the palace charges them for, or whether
the burden tracks their means. So not an error, but a warning that the tax does not separate income from capacity to
pay. The business owner's zero duty is more likely an accounting question: the duty is charged on the seller's share, so
if it is taken before the owner's proceeds are recorded the owner pays none directly and the duty sits on the
transaction. The document needs to distinguish who legally owes it, who hands it over, and who ultimately bears it; the
current table does not establish the last one, and that should be settled before any rule changes.

**7. The townsmen crisis only firing on a neighbour obligation: narrow or working?** Probably both. It may be doing
exactly what it was built to do, but a single trigger is suspiciously narrow. A town grievance should plausibly come from
heavy tax, poor services, unequal treatment, trade restrictions, economic decline, exclusion from decisions, promises
unkept and outside obligations laid on the town. If neighbour obligations are the only trigger, grievance is resting on
one kind of burden. The document does not show the spread of grievance values or how close the other sources came to
their thresholds, so it cannot conclude either way. The test: vary each source on its own in controlled scenarios and
measure how often a crisis fires, how long it takes and which source is responsible, aiming for a mechanism that answers
several real causes without firing indiscriminately.

**8. Riot years flat while standing rose and flight fell: is riot reading the right thing?** A significant warning.
174 to 157 years below the standing threshold, but 408 to 413 riot years, while flight fell from 291 to 262 and voice
rose from 280 to 302. That can be legitimate: riot is not another name for low standing, and a people can approve of the
crown in general while carrying a fierce local grievance. But the model has to show that, not assume it. It would give
riot a plainly local and material basis: food insecurity, sudden price rises, a local tax shock, unemployment,
concentrated deprivation, disputes over access to resources. Standing measures general approval; riot measures the
likelihood of collective disruption. They should move together without being the same number. Keep the distinction and
validate riot against local conditions rather than aggregate standing.

**9. Is standing at home right after the crowding patch?** Not necessarily, but the patch fixed the immediate problem,
which was pathological: households sharing a doorstep for enormous stretches while the separation system failed to give
anyone real personal space. The new question is whether the model is simulating people living or just stopping people
from overlapping; those are different goals. Once someone is home, plausible behaviour includes resting, eating,
socialising, housework, sleeping, caring for dependants and going out again, depending on the household and the hour. It
would not make everyone wander to generate movement, since that rebuilds the old problem elsewhere; it would model
household activities and let movement fall out of the changes between them. Measure time at home, time in meaningful
activity, time standing still, unnecessary movement, door congestion, overlapping occupants and activities finished. The
target is believable occupancy, not maximum displacement.

**10. Is a daily advisor note with no event worth showing?** Usually not as a full daily notice. A note every day is an
implementation success, but the value of a notice is whether it tells the player something useful. Three cases:
critical (something needs attention), informative (something meaningful changed), routine (nothing did). Critical and
informative should come forward on their own; routine belongs in a daily summary or journal rather than interrupting.
And no money moving is not the same as nothing happening: a day with no payments can still hold a political, demographic
or military event. Measure notices opened and dismissed, critical ones missed, repeated information, how often the player
responds, and how long briefings take to read. The best advisor is not the one that writes most, it is the one that
makes the player notice what matters without exhausting him.

**11. What should the movement test measure instead?** Rendered displacement, which is what it measures now, is a poor
proxy once the separation system itself contributes to displacement: the patch cut needless shoving and the test read
that as a movement regression. It would replace one metric with several: did the citizen arrive where it meant to go; how
much of the path pointed at the destination rather than at corrections; how long it took to start moving after an
instruction; how much time was lost to obstruction, overlap and crowding; did the activity that needed the movement get
finished. A good test rewards a short direct walk that ends in the right place, not one that takes twice as long shuffling
around other people. Keep displacement as a diagnostic, not as the measure of movement quality.

**12. What would a fairer long-term comparison look like?** The fourteen kingdoms are a reasonable first comparison but
not enough for a strong causal claim. Seven seeds is a small sample, and once a policy changes the history, the same seed
no longer guarantees comparable conditions after the intervention. It would: raise the seeds from seven to at least
several dozen, with the exact number set by how much outcomes vary and the effect size worth detecting; keep the paired
design, which is already there, including the proof that histories are identical up to the intervention; measure at
regular intervals, every ten or twenty-five years, instead of only at year 1000, and record the first divergence in each
important variable; separate immediate effects, first-generation effects, medium-term effects and long-term effects, so
a difference at year 800 is not read as the direct result of a decision; and report distributions, not just means:
median, spread, minimum, maximum, each seed on its own, and intervals where they apply.

[cut here - the guest session's limit ended the answer mid-sentence in that last point, and its fourth section, on what
might be an artefact rather than a finding, was never written.]

## What this is worth

Nothing above is a finding. It is an outside reading of numbers we already had, and every item in it is a candidate
until a run here either supports it or does not. The parts that need no new mechanism to test are the cheapest to
settle: whether two kingdoms with equal total wealth and different distributions behave differently, whether the
first divergence year in the concession run can be named, whether riot moves with local conditions rather than
standing, and whether a fairer seed spread keeps the fourteen-kingdom result standing.
