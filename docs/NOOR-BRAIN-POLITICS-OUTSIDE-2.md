OUTSIDE ANALYSIS, SECOND PASS - THE ANSWER, VERBATIM
What was sent: the second analysis brief, compiled from measured runs, with no source code in it.
What came back: recorded here word for word, as the outside analyst wrote it. It is external commentary, not a
finding and not an instruction: nothing in it has been adopted yet, and what survives will be measured before it is
believed.

The central weakness in the current political model is not that its thresholds are necessarily wrong. It is that several things that should be distinct political and economic processes are currently represented by one another.

In particular:

Popular opinion is being used as a measure of royal legitimacy.

Historical memory is being used as a persistent penalty on legitimacy.

The powerful's loyalty is being treated as another political mood.

Unrest channels are being tested in a world that does not yet generate all the social classes those channels require.

External aggression is being modelled without a fully persistent mechanism for destroying or transferring economic resources.

These are reasonable first approximations, but they will become increasingly misleading over a thousand-year simulation.

My recommendations are to make the model more structurally realistic before spending much time tuning its numerical thresholds. I would approach the five questions as follows.

1. The thirty-year half-life: calendar time or generational memory?

My recommendation: replace the single calendar-based memory with a combination of generational memory and institutional memory.

A thirty-year half-life is defensible as a convenient approximation, but it makes an important assumption: that the political consequences of an event fade at the same rate regardless of what happens to the people who experienced it.

That is not a particularly good assumption for a thousand-year kingdom.

Consider two episodes:

A riot caused by an unusually expensive harvest, which is followed by several decades of prosperity.

A massacre of rebellious townsmen, remembered by their descendants and reinforced by continuing discrimination.

Both currently lose half their influence after thirty years.

But they should not necessarily behave alike.

The first might become relatively unimportant as living conditions improve. The second could remain politically significant long after the original witnesses die.

A better model: two kinds of memory

I would distinguish:

A. Living memory

The effect of an event depends on how many people remain alive who experienced it.

For an episode 
𝑒
e, define:

𝑀
living
(
𝑒
,
𝑡
)
=
𝑆
𝑒
⋅
𝑊
𝑒
⋅
𝑃
𝑒
(
𝑡
)
M
living
	​

(e,t)=S
e
	​

⋅W
e
	​

⋅P
e
	​

(t)

Where:

𝑆
𝑒
S
e
	​

 is the severity of the episode.

𝑊
𝑒
W
e
	​

 is its political importance or relevance to the current situation.

𝑃
𝑒
(
𝑡
)
P
e
	​

(t) is the proportion of the original witness population still alive.

You do not need to simulate individual witnesses. An approximate surviving cohort is sufficient.

For example, if an event happened when the kingdom was 100,000 people, and the surviving witness population is now 20,000, its living-memory contribution should be substantially smaller.

B. Institutional memory

Some events survive because they change institutions, traditions or political relationships.

Examples:

A town remembers that the crown once slaughtered its inhabitants.

Powerful families remember that the crown confiscated their estates.

A region remembers that the crown abandoned it during a famine.

A religious or legal institution preserves a grievance.

This memory should decay much more slowly, or only when something actively changes it.

One possible formulation is:

𝑀
institutional
(
𝑒
,
𝑡
)
=
𝐼
𝑒
𝑒
−
𝜆
𝑡
M
institutional
	​

(e,t)=I
e
	​

e
−λt

Here, 
𝜆
λ is much smaller than the decay rate of living memory.

You could also allow reconciliation, compensation or a change of ruler to reduce institutional memory.

One important correction to your existing design

Do not let historical memory automatically reduce standing every year without considering the current political context.

An old rebellion should not necessarily make the crown permanently unpopular.

Instead, memory should make people more sensitive to relevant events.

For example:

A population that remembers oppressive taxation should react more strongly to another tax increase.

A population that remembers a massacre should react more strongly to military repression.

A population that remembers a successful famine-relief programme might be more forgiving of a subsequent bad harvest.

This makes memory a modifier of political response rather than simply a permanent negative number.

What I would measure

Run four versions with identical seeds:

Version

	

Memory model




A

	

No memory




B

	

Thirty-year calendar half-life




C

	

Witness-population decay




D

	

Witness-population decay plus institutional memory

Measure:

Crown standing at years 50, 100, 200 and 400.

Frequency of repeated unrest.

Probability of a new unrest episode following an old one.

Recovery time after a bad harvest.

Difference between generations that experienced unrest and those that did not.

Also test a population collapse followed by population recovery. This is particularly important: calendar-based memory and cohort-based memory can behave very differently in that scenario.

Verdict: Keep thirty years as a baseline comparison, not as the definitive model. The more important conceptual improvement is separating living memory from inherited political grievances.

2. What should a raid actually take?

My recommendation: make grain and livestock the primary raid targets, gold a secondary target, and land and people consequences of conquest rather than ordinary raids.

The current problem is architectural.

You have an economic system that reconstructs its harvest every year. A raid changes something that does not survive into the next year, so the economic consequence disappears.

The solution is not to make the raid formula more complicated. It is to introduce persistent economic stocks.

There is a fundamental distinction between:

A flow: something produced during a year.

A stock: something accumulated and carried between years.

Your harvest is a flow. Your treasury is a stock.

A raid needs to interact with the second category if it is to have lasting consequences.

Comparing the possible targets
 

A. Stored grain

Best first implementation

Introduce a grain reserve that survives between years.

A raid reduces the reserve, leaving less grain available for consumption or emergency distribution.

Economic consequences:

Higher food prices if markets are connected to reserves.

More hunger if available food falls below need.

Lower political standing.

Potentially reduced ability to survive a poor harvest.

 

B. Livestock

Excellent second implementation

Livestock represents productive capital, not simply food.

Losing animals can reduce:

Meat and dairy availability.

Agricultural productivity where draft animals are used.

Household wealth.

Future recovery after a bad harvest.

Its effects should persist for several years because replacing livestock takes time.

 

C. Gold

Keep as a target

Gold is already persistent, so it is the easiest target to implement.

Its main consequences are fiscal:

Less ability to pay officials and soldiers.

Less capacity to respond to emergencies.

Greater vulnerability to future aggression.

Possible pressure to increase taxation.

However, the existing finding that treasury depletion increases population needs investigating before you assign gold more economic consequences.

 

D. Land

Land should generally be lost through conquest, occupation or territorial transfer, not ordinary raiding.

Its consequences are much larger:

Reduced cultivable area.

Lower carrying capacity.

Displacement of households.

Changed tax base.

Potentially permanent strategic weakness.

This deserves a separate territorial-control mechanic.

 

E. People

Population loss or capture can have major demographic consequences.

But I would not make this a normal raid outcome initially.

It creates difficult interactions with labour, household continuity, inheritance, schooling and population growth. Treat it as a distinct consequence of severe conflict or conquest.

The economic architecture I would introduce

I would give the kingdom at least three persistent resource stocks:

𝐺
𝑡
+
1
=
𝐺
𝑡
+
𝐻
𝑡
−
𝐶
𝑡
−
𝐿
𝑡
G
t+1
	​

=G
t
	​

+H
t
	​

−C
t
	​

−L
t
	​


Where:

𝐺
𝑡
G
t
	​

 = stored grain.

𝐻
𝑡
H
t
	​

 = annual harvest.

𝐶
𝑡
C
t
	​

 = consumption.

𝐿
𝑡
L
t
	​

 = losses, including spoilage and raiding.

Similarly:

𝑇
𝑡
+
1
=
𝑇
𝑡
+
𝑅
𝑡
−
𝐸
𝑡
−
𝑄
𝑡
T
t+1
	​

=T
t
	​

+R
t
	​

−E
t
	​

−Q
t
	​


Where:

𝑇
𝑡
T
t
	​

 = treasury.

𝑅
𝑡
R
t
	​

 = revenue.

𝐸
𝑡
E
t
	​

 = ordinary expenditure.

𝑄
𝑡
Q
t
	​

 = external extraction, including tribute and raids.

Livestock should have its own stock and reproductive or replacement dynamics.

The important thing is that a raid must change the actual resource stock, not just a temporary annual value.

A warning about grain

Do not simply add stored grain and assume the economy now works.

You need to decide whether the annual harvest is:

Immediately consumed.

Partly consumed and partly stored.

Stored by households, the crown, or both.

Those are economically different systems.

I would favour household grain reserves plus a separate royal reserve eventually, because they create interesting political differences: the kingdom can be wealthy in aggregate while some households starve.

Verdict: Implement persistent grain reserves first, livestock second, and keep gold. Do not let ordinary raids directly remove land or people until you have a separate model for occupation, displacement and conquest.

3. How should landless people come into being?

My recommendation: use debt, inheritance fragmentation and land concentration as separate mechanisms. Do not make landlessness the consequence of one single event.

This is arguably the most important missing piece in the political model.

Your landless population is zero in every measured world.

That means the flight channel is not merely underperforming. It is structurally untestable.

It also means that your political model currently lacks a mechanism for generating a class of people whose livelihoods are disconnected from land ownership or access.

You need to introduce that mechanism before judging whether the channel thresholds work.

The four candidate mechanisms
 

1. Debt

Strong candidate

A household suffers repeated economic shortfalls, borrows resources, and eventually loses access to its productive land.

This creates a causal relationship between bad harvests and landlessness.

It also allows different households facing the same harvest to experience different outcomes depending on their savings and debts.

 

2. Inheritance splitting

Strong candidate

Land passes through generations and is divided among heirs.

Over time, some holdings become too small to sustain a household.

This is particularly useful because it produces landlessness without requiring an external crisis.

 

3. Enclosure and land concentration

This is a useful long-term structural mechanism.

Land gradually shifts toward larger estates or powerful households.

Former cultivators may become tenants, wage labourers or people without reliable access to land.

This could also connect political power to economic inequality.

 

4. War

War can displace households, destroy settlements and interrupt land access.

It is important, but I would introduce it later because it interacts with several other incomplete systems.

The most important distinction: landless does not mean unemployed

You should distinguish at least three situations:

Smallholder: owns or controls insufficient land to meet household needs.

Tenant: works land controlled by somebody else.

Landless labourer: has no secure agricultural land and depends on wages or other income.

These are not interchangeable.

A tenant can be economically secure. A smallholder can be desperately poor. A landless labourer can be relatively prosperous in a thriving town.

If you classify everyone without ownership as landless and hungry, you will create artificial political instability.

My suggested implementation order

First: inheritance fragmentation.

This provides a slow, relatively independent source of landlessness.

It also works particularly well in a long simulation because its effects emerge over generations.

Second: debt.

Introduce household-level economic stress.

Repeated inability to meet needs should increase indebtedness, with land loss possible under the rules governing debt repayment.

Third: land concentration.

Allow households and powerful actors to accumulate land, with the possibility that former cultivators become tenants or wage labourers.

Fourth: war displacement.

This should come after the basic mechanisms are working.

How the flight channel should work

I would not make every landless person automatically leave.

Flight should depend on the relative attractiveness of staying and leaving.

A landless household might stay if:

Town employment is unavailable.

The crown provides relief.

Family ties are strong.

Moving is expensive.

There is little opportunity elsewhere.

It might leave if:

Its income persistently falls below its needs.

Local employment is scarce.

Political repression increases.

A neighbouring region offers better prospects.

You currently have three neighbours with different strengths, distances and greed. Eventually, they could also differ in their ability to attract migrants.

But do not make migration depend on the same political opinion variable that triggers riots. That would create another form of circularity.

What to measure before calling the channel functional

You need a deliberately constructed population with nonzero landlessness.

Then measure:

Number of landless households.

Duration of landlessness.

Proportion entering towns.

Proportion remaining in rural areas.

Annual migration rate.

Net population change.

Differences in unrest between landless and landholding households.

I would also test whether landlessness can decline. People should be able to acquire land, become tenants, or otherwise improve their position.

Verdict: Inheritance fragmentation and debt should be your first two mechanisms. Together they generate both gradual structural change and crisis-driven landlessness. Enclosure and war can follow.

4. Should royal standing be an opinion or an independent stock?

My recommendation: make standing a persistent political stock, with popular opinion as one of its inputs rather than its entire definition.

This is the biggest conceptual improvement I would make to your politics layer.

Your current model has a potential problem:

The people dislike the crown, so standing falls. Standing falls, so the people become more politically active. Their activity may further damage standing.

That is a potentially reasonable feedback loop, but it risks making political legitimacy little more than a delayed copy of the same opinion variable.

There is also a distinction between liking a ruler and accepting their right to rule.

A population can dislike its ruler but still consider the monarchy legitimate.

Equally, a population can enjoy a prosperous period while regarding the crown as illegitimate.

Four distinct components of political standing

I would separate:

Component

	

What it represents




Popular approval

	

Whether ordinary households think the crown is governing well




Institutional legitimacy

	

Whether people accept the crown's right to rule




Elite support

	

Whether powerful actors continue to support the ruler




State performance

	

Whether the crown can actually provide security, justice and administration

These interact, but they should not be identical.

For example:

A popular ruler can have weak elite support.

An unpopular ruler can retain strong institutional legitimacy.

A legitimate ruler can preside over a failing state.

A powerful ruler can remain in office despite very weak public approval.

That last distinction is especially important. Your model should not automatically equate a standing of zero with the immediate disappearance of the monarchy.

What should affect standing?

I would give the crown an explicit record of its actions.

For example:

Taxation

Moderate taxation with visible benefits can maintain support.

Excessive taxation can undermine approval.

Unfair taxation can undermine legitimacy more deeply.

Favouritism

Benefits to powerful households may strengthen elite loyalty.

The same behaviour may reduce popular approval.

Persistent regional favouritism can weaken institutional legitimacy.

War

Successful defence can improve the crown's reputation.

Defeat can undermine it.

Costly wars can reduce popular approval even when militarily successful.

Famine response

Effective relief can strengthen legitimacy.

Failure to provide relief can damage it.

A ruler cannot necessarily escape responsibility by pointing to bad weather.

This gives the crown agency in its own political trajectory.

A possible mathematical structure

Rather than directly equating standing and opinion, use a weighted combination:

𝑆
𝑡
=
𝑤
𝑝
𝑃
𝑡
+
𝑤
𝑖
𝐼
𝑡
+
𝑤
𝑒
𝐸
𝑡
+
𝑤
𝑔
𝐺
𝑡
S
t
	​

=w
p
	​

P
t
	​

+w
i
	​

I
t
	​

+w
e
	​

E
t
	​

+w
g
	​

G
t
	​


Where:

𝑃
𝑡
P
t
	​

 = popular approval.

𝐼
𝑡
I
t
	​

 = institutional legitimacy.

𝐸
𝑡
E
t
	​

 = elite support.

𝐺
𝑡
G
t
	​

 = governing performance.

The weights should sum to one.

But I would go one step further.

Standing itself should change gradually:

𝑆
𝑡
+
1
=
𝑆
𝑡
+
𝛼
(
𝑆
𝑡
∗
−
𝑆
𝑡
)
S
t+1
	​

=S
t
	​

+α(S
t
∗
	​

−S
t
	​

)

Here 
𝑆
𝑡
∗
S
t
∗
	​

 is the political standing implied by current conditions.

The parameter 
𝛼
α controls how quickly standing adjusts.

This gives you political inertia.

A sudden bad harvest does not necessarily destroy a monarchy. A sustained pattern of bad governance can.

One important caution

Do not put elite loyalty into standing and then use standing to calculate elite loyalty.

That creates a circular dependency.

Calculate the underlying political components independently, then combine them in a defined order.

Also, I would retain household-level opinion calculations. Your measured failure with yearly totals is an important warning: aggregate statistics cannot necessarily substitute for household-level distributions.

What I would test

Construct four scenarios:

Popular but fiscally incompetent ruler.

Unpopular but institutionally legitimate ruler.

Popular ruler with hostile elites.

Unpopular ruler with loyal elites.

Then examine whether the political system distinguishes them.

If all four scenarios produce approximately the same political behaviour whenever standing is the same, the new variables are not doing meaningful work.

Verdict: Standing should become a persistent stock. Popular opinion, institutional legitimacy, elite support and governing performance should be separate inputs. Keep the household-level calculations.

5. Should elite loyalty be able to remove a crown?

Yes. Absolutely. But I would model this as a separate political process rather than another unrest channel.

This is an important missing possibility.

Your existing channels mostly describe popular political behaviour.

But a monarch can lose power without a popular uprising.

A ruler might be removed by:

Powerful families withdrawing support.

Military commanders refusing obedience.

Court factions installing another claimant.

Powerful regional actors refusing to recognise the succession.

This is fundamentally different from a riot.

First distinction: loyalty is not the same as power

A powerful actor can dislike the crown but remain loyal because the alternatives are worse.

Another can appear loyal while quietly accumulating the resources needed to challenge the ruler.

You therefore need at least two properties:

Loyalty: willingness to continue recognising and supporting the crown.

Power: capacity to impose an alternative political arrangement.

I would also distinguish between individual powerful actors and their collective ability to coordinate.

A kingdom with several disloyal but mutually distrustful nobles may remain stable.

A kingdom with a few powerful, coordinated opponents may not.

What should trigger removal?

I would require several conditions to coincide.

1. Elite loyalty falls sufficiently.

Discontent alone should not trigger removal.

2. The elite has sufficient collective power.

A weak faction cannot remove a monarch simply because it dislikes them.

3. The crown's coercive capacity is insufficient.

The crown may have loyal military forces, administrative support or financial resources.

These should affect the likelihood of successful removal.

4. An alternative exists.

A rival claimant, successor, council or other recognised authority makes replacement more feasible.

Without an alternative, elites may prefer a weak incumbent to political chaos.

5. Coordination is possible.

This is especially important.

Do not assume that every disloyal powerful actor automatically joins a rebellion.

A conceptual model

Define:

𝐶
𝑡
=
∑
𝑖
𝑃
𝑖
(
1
−
𝐿
𝑖
)
C
t
	​

=
i
∑
	​

P
i
	​

(1−L
i
	​

)

Where:

𝑃
𝑖
P
i
	​

 is the relative political power of elite actor 
𝑖
i.

𝐿
𝑖
L
i
	​

 is their loyalty.

This gives you an estimate of concentrated hostile power.

Then compare it against crown capacity:

𝑅
𝑡
=
𝐶
𝑡
𝐾
𝑡
R
t
	​

=
K
t
	​

C
t
	​

	​


Where 
𝐾
𝑡
K
t
	​

 represents the crown's ability to resist political removal.

A high 
𝑅
𝑡
R
t
	​

 indicates vulnerability.

You could use this to determine when a succession crisis, deposition attempt or elite revolt becomes possible.

I would not make a single numerical threshold automatically trigger removal, however.

A random or probabilistic decision conditioned on the political situation is more appropriate.

What happens when the crown is removed?

This is where your thousand-year simulation could become much more interesting.

A deposition should not simply set the standing variable to a new value.

It should produce a political transition:

A new ruler or claimant takes power.

The treasury may be contested.

Elite loyalty is reassessed.

Popular opinion may improve or deteriorate.

The historical record receives an entry.

Neighbouring kingdoms may exploit the succession crisis.

The old ruler's supporters may resist the change.

Importantly, the new ruler should inherit the kingdom's institutional problems.

Removing a king should not magically repair depleted soil, excessive taxation, landlessness or food shortages.

Otherwise, the simulation will repeatedly solve structural problems through political replacement.

What I would test

At minimum:

Scenario

	

Expected behaviour




Low loyalty, low elite power

	

Crown survives




High loyalty, high elite power

	

Crown survives




Low loyalty, high elite power

	

Removal becomes possible




Low loyalty, high elite power, strong crown forces

	

Removal becomes less likely




Low loyalty, high elite power, no successor

	

Crisis or fragmentation becomes more likely

I would also run repeated simulations with different seeds. A single run cannot tell you whether removal is appropriately calibrated.

Verdict: Give elites the ability to depose the crown, but require disloyalty, collective power, coordination and an achievable political alternative. Treat removal as a regime transition, not a riot.

6. What I think is weak in the existing analysis

This is the part I would pay the most attention to before implementing anything else.

Your brief is unusually good at identifying failed mechanisms. However, several conclusions currently go further than the measurements justify.

A. You have a serious problem with causal identification

You repeatedly describe an observed result and then associate it with a particular political or economic mechanism.

But most of the results come from one seed and one evolving world.

For example:

The crown's standing falls as the ground runs out.

That is consistent with the proposed explanation. It does not establish that the political model responds correctly to resource scarcity.

You need controlled interventions.

Run the same initial world under different political configurations, and the same political configuration under different economic conditions.

For example:

Fixed world, politics enabled.

Fixed world, politics disabled.

Fixed world, different political thresholds.

Fixed world, different household opinion weights.

The purpose is to establish which outcomes are genuinely caused by the politics layer and which are simply inherited from the economic simulation.

B. Your 614-year run is not evidence of thousand-year stability

This is probably the most obvious measurement limitation.

You have a 1,000-year design objective, but only 614 years of measured behaviour in the fixed world.

Worse, the final 386 years are precisely where long-term political dynamics might become most interesting.

The landless population might emerge.

Elite factions might accumulate power.

The record might become increasingly influential.

The kingdom might recover from demographic contraction or enter another period of resource scarcity.

None of these behaviours has been measured across the complete period.

I would stop describing this world as having demonstrated thousand-year political stability.

It has demonstrated economic persistence for 614 years under the measured conditions.

That is a meaningful result, but a different claim.

C. The 77 riot years out of 100 need a better interpretation

This is a striking result.

But what does a riot year mean?

Does it mean:

A riot occurred at least once?

A certain proportion of the population rioted?

A sustained period of disorder?

A political action selected by the channel logic?

These have very different meanings.

If a single small riot makes an entire year count as a riot year, then the figure does not describe the intensity of unrest.

I would measure:

Number of riot events.

Number of households involved.

Population affected.

Duration.

Economic damage.

Whether unrest spreads between regions.

Whether the crown's response makes the situation better or worse.

The distinction between frequency and severity is essential.

D. Your political channels are not yet a complete political system

You have voice, riot, flight, quiet and nothing.

These are useful categories, but they are not necessarily mutually exclusive real-world behaviours.

A household can grumble, migrate and participate in political action during the same period.

If the system selects one dominant action, you may be hiding important behaviour.

I would consider separating:

Political sentiment.

Political participation.

Physical movement.

Economic adaptation.

Then determine how those behaviours interact.

For example, migration could increase after a riot, rather than being an alternative to it.

E. The unexplained treasury/population result is a major warning

This is the result I would investigate immediately:

Draining the treasury produces 60,787 people.

The comparison produces 49,515 people.

That is a substantial difference.

It is approximately a 23% increase relative to the comparison population.

You cannot safely build the political consequences of taxation, military spending or external extraction until you understand this.

Possible explanations include:

Treasury levels indirectly affect household consumption.

Spending changes employment or income.

Population growth depends on a variable that is affected by treasury depletion.

A resource shortage changes household survival or fertility.

The two runs diverge through nonlinear feedback.

These are hypotheses, not findings.

I would create a year-by-year comparison of:

Treasury.

Tax revenue.

Government expenditure.

Household income.

Food availability.

Births.

Deaths.

Migration.

Population.

Find the earliest year the two runs diverge significantly.

Then isolate the variable responsible.

Do not dismiss this as an oddity. It could reveal a significant economic feedback that will affect nearly every future political experiment.

F. The neighbour model has not yet demonstrated strategic behaviour

The raid cooldown is a reasonable way to prevent implausible repeated attacks.

But it is also an authored rule, not evidence that the neighbours behave strategically.

Your stress test is useful, but it has a limitation: the crown reaches zero standing and then suffers repeated raids.

You have not established whether the neighbours react sensibly to:

Military weakness.

Defensive strength.

Available wealth.

Distance.

Previous successful raids.

The likelihood of retaliation.

Other neighbours' behaviour.

Also, your gold-only raid implementation means that the economic damage is incomplete.

I would avoid treating the current raid statistics as a validated diplomatic or military model.

7. My recommended development order

I would not implement all five recommendations simultaneously.

That would make it extremely difficult to identify which change caused a new behaviour.

Here is the order I would use.

Priority 1 — Repair the economic foundations
Do first

Investigate why draining the treasury increases population.

Introduce persistent grain reserves.

Fix the overwritten grain raid effect.

Verify that economic stocks survive year transitions correctly.

Success condition: raids and fiscal changes have understandable, persistent economic consequences.

Priority 2 — Create landlessness
Do second

Introduce inheritance fragmentation.

Introduce household debt.

Distinguish smallholders, tenants and landless labourers.

Make migration possible for landless households.

Success condition: the flight channel can fire naturally and can also be tested deliberately.

Priority 3 — Separate political variables

Split popular approval from institutional legitimacy.

Introduce persistent governing-performance effects.

Retain elite loyalty as an independent variable.

Replace purely calendar-based memory with living and institutional memory.

Success condition: different political situations produce meaningfully different outcomes.

Priority 4 — Introduce regime change

Give elites collective political power.

Introduce coordination and alternative claimants.

Allow deposition and succession crises.

Make regime change affect the historical record and neighbours.

Success condition: a crown can lose power without requiring a popular riot.

Priority 5 — Validate long-term behaviour

Run multiple seeds.

Measure complete 1,000-year periods.

Compare controlled interventions.

Track distributions, not only kingdom-wide averages.

Test recovery, collapse, succession and repeated crises.

Success condition: the system produces understandable behaviour across different initial conditions, rather than one convincing historical narrative.

8. The experiments I would run before trusting the next version

One final recommendation: establish a small set of permanent regression experiments.

These should be retained as the model evolves.

Experiment

	

What it tests




Prosperous kingdom, no external threats

	

Baseline political stability




Repeated poor harvests

	

Household resilience and popular response




Sustained taxation

	

Fiscal and political feedback




Severe elite favouritism

	

Divergence between elite loyalty and popular approval




Long-term inheritance fragmentation

	

Emergence of landlessness




Repeated raids

	

Persistent resource depletion




Military defeat

	

Crown vulnerability and external aggression




Elite succession crisis

	

Regime replacement




Population collapse and recovery

	

Memory and institutional persistence




Full 1,000-year run

	

Long-term emergent behaviour

For every experiment, I would record the seed, initial conditions, intervention, run length, and all relevant yearly outputs.

I would also run at least 20 seeds for the most important scenarios before treating a behaviour as robust. Twenty is a practical starting point, not a guarantee of statistical confidence.

Final assessment

There are three things I would change in your underlying thinking.

First: stop treating political standing as a summary of how happy people are.

Legitimacy, approval, governing performance and elite support are related but distinct. A thousand-year political simulation needs that distinction.

Second: stop treating historical memory as a permanent numerical penalty.

Memory should preserve the consequences of political events, but its effects should depend on who remembers, which institutions preserve the grievance and whether the present resembles the past.

Third: stop trying to validate behaviours that the economic world cannot yet produce.

Your flight channel cannot be validated without landlessness. Your grain raids cannot be validated while grain is overwritten. Your deposition mechanics cannot be validated without collective elite power. These are missing prerequisites, not threshold-tuning problems.

My overall assessment is that the project has reached an important transition point. The first phase established that political mechanisms can be added to an existing economic simulation without simply writing political outcomes back into the economy. The next phase needs to establish whether those mechanisms form a coherent society with persistent institutions, competing interests and meaningful changes in power.

I would resist adding more political channels or more elaborate neighbour formulas until the persistent economic stocks, household land relationships and independent political variables are working.

The most valuable next milestone is not a more dramatic thousand-year history. It is a kingdom in which a bad harvest, a debt crisis, a popular uprising, an elite conspiracy and a foreign raid produce five distinguishable causal histories.

If the model can do that reliably across multiple seeds, it will be a much stronger simulation than one that merely produces plausible-looking fluctuations in crown standing.
