# Index of every report in this repository

One place to find every report we hold here: where it is, what it says in one line, and what it covers.
Written 2026-12-07. Nothing in this file rewrites or replaces any report; each line points at the real one.

Two kinds of file are indexed: **reports** (findings, measurements, audits, verdicts) and **design/working
notes** that read as reports about a piece of work. Raw measured output sits beside its report and is listed
with it.

---

## 1. Audits of the whole game

| Path | One line | What it covers |
|---|---|---|
| `docs/AUDIT-PRELAUNCH-2026-12-07.md` | Our own pre-launch audit: **7.0/10**, a strong simulation behind a broken front door. | The whole game: build/install, render, first session, core loop, economy integrity, simulation depth, UI honesty, save/offline, stability. Ranked faults with proofs, a per-part score table, and what the audit did not cover. |
| `docs/AUDIT-PRELAUNCH-MEASURED-2026-12-07.txt` | The raw output behind the audit above. | Build log, the npm peer-dependency failure, the 1,842-error type check, the level-1 gate run, 24-month conservation tables, the sampled suite tally, and the play-session observations. |
| `docs/AUDIT-PRELAUNCH-2026-12-07-objectives.png` | The screenshot that proves the objectives panel contradicts itself. | The panel showing «0/4» above a row reading «ارفع الرضا إلى 60 — 60 / 60» unticked. |
| `docs/تقرير-كلاود.md` | Claude's report, forwarded by Ahmed at 13:34 on 2026-12-07, reproduced verbatim. | An independent audit: shared-world gold minting through Firestore rules, the level-1 gate, the builder freezing at level 2, the idle kingdom, smaller defects, 134 test suites run, and its own retractions. Archived as received; not ours and not verified by us. |
| `docs/تقرير-جيمني.md` | Gemini's report, forwarded by Ahmed at 13:36 on 2026-12-07, reproduced verbatim. | A Python script that opens the King-of-Light-Dev zip and prints named files, its full output (README, AI-LOG workboard and decisions, our audit and its measured companion, the missing-modules list, the mega-audit report), then a short written summary. Script and output both kept unabridged; output rather than prose, archived as received. |
| `docs/تقرير-شات-جي-بي-تي.md` | ChatGPT's report, forwarded by Ahmed at 13:37 on 2026-12-07, reproduced verbatim in two halves. | His message (verdict, **6.2/10**, five findings, and the note that he could not install or play) plus the full downloaded report he attached: feature inventory, each defect with its file and line, the delivery process, the limits of his testing, and his fixes ordered by player impact. Both halves kept whole; archived as received, not ours and not verified by us. |
| `docs/MISSING-GAME-MODULES-2026-12-06.txt` | What this repository did not contain on 2026-12-06: 59 modules. | The gap between the archive and a runnable game, module by module, before the mirror was completed. |
| `docs/PROBLEM SSLOV WITH ONSTINCT.md` | Ahmed's three problems, in his own words, with what exists today and what "done" would look like. | The working list for the three jobs he set on 2026-12-06: the crown's revenue, and the two others. |
| `docs/NOOR-BRAIN-ECONOMY-VERDICT.md` | One builder's honest verdict on the economy simulation, good and bad. | What the simulation is, what it gets right, what it does not, and what he would keep. Its numbers come from the scorecard beside it. |
| `docs/NOOR-BRAIN-ECONOMY-VERDICT-SCORECARD.txt` | The scorecard that verdict rests on. | Survival rates at 10 and 25 years, firm share, the biggest household, the last founding, per seed. |

## 2. The economy: the crown's revenue, wages and who pays

| Path | One line | What it covers |
|---|---|---|
| `docs/ECONOMY-ROUND-EIGHT-REPORT.md` | Round eight: the crown's own revenue, and what the measurement found. | The duty rounded out of existence, a shop whose books never saw its own sales, the crown's wage never reaching the household, and the three-side measurement that followed. |
| `docs/DAILY-PAY-MEASURED.txt` | The same three sides on the pay path the game actually uses. | Six seeds × 36 months on the daily settlement path: **59.7% poverty** on duty + daily wages, against the old 48.4% monthly figure; gold conserved on every side. |
| `docs/CROWN-SHOP-SHARE.md` | The crown's share of the shop: the design and its anchor. | What exists, what is proposed, why the size is the size, and what has been measured. Nothing wired in; it goes out as a patch. |
| `docs/CROWN-SHOP-SHARE-MEASURED.txt` | The duty measured on six seeds, both ways. | The same harness run twice, without and with the duty patch, thirty-six months per seed. |
| `docs/THREE-SIDES-MEASURED.txt` | The three sides of the revenue question, raw. | Per-seed runs: no duty / duty alone / duty with wages, with crown takings and treasury end. |
| `docs/WHO-PAYS-MEASURED.txt` | Who actually pays the taxes, counted rather than argued. | Every charge that takes money out of a household, recorded against the person who paid it: the palace fee, the duty, the unemployed, pensioners, children. |
| `docs/NOOR-BRAIN-ECONOMY-ANALYSIS-FOR-CHATGPT.md` | A compilation of the whole economy model and every simulation run on it. | What was built, which runs produced which numbers, what is measured versus authored, and the open questions for an outside reader. |
| `docs/NOOR-BRAIN-ECONOMY-PORT.md` | The economy ported into TypeScript, with its two modes. | Parity versus live: what each mode means, what the numbers were before and after, and the owner decisions still open at the time of writing. |
| `docs/NOOR-BRAIN-ECONOMY-MODES.md` | The economy's two modes: parity and live. | Why two modes exist, what each is checked against, and the numbers behind both. |
| `docs/NOOR-BRAIN-ECONOMY-WIRING.md` | The economy layer, and what did not fit yet. | How the layer was meant to be reached from the game, and which items the later port settled. |
| `docs/NOOR-BRAIN-ECONOMY-BRAKES-EMERGENCE-CONFIRM.md` | The world pushes back, two stocks appear on their own, and the claims get checked. | The brakes, the two emergent stocks, and their confirmation runs against the reference layer. |
| `docs/NOOR-BRAIN-ECONOMY-RULERS-AND-SCHOOLING.md` | The education seam and the line of rulers, ported. | What moved from the reference into the repo, what the numbers say, and what did not move. |
| `docs/NOOR-BRAIN-ECONOMY-TRAITS-AND-FIRMS.md` | The fourteen traits and the five hundred firms. | The firm layer as an overlay: what it reads, what it never writes back, and every number it adds. |
| `docs/NOOR-BRAIN-ECONOMY-SUPPLY-MEASURED.txt` | The three answers to a food shortage, measured to year 600. | One rule at a time through a collapse and past it, on the same history. |
| `docs/NOOR-BRAIN-NEIGHBOURS-MEASURED.txt` | The kingdoms next door: first measurement. | Three neighbours with a strength, a distance and a greed, and what they do to the home kingdom each year. |

## 3. Citizens, crowding and the walking world

| Path | One line | What it covers |
|---|---|---|
| `docs/CROWDING-REPORT.md` | Citizens standing jammed at the houses: what happens today, what changed, before and after. | Four code causes of the jam, the five-part personal-space patch, and the before/after on four kingdoms. Includes the one gate the patch fails (Q7) and the wrong turns kept. |
| `docs/CROWDING-MEASURED.txt` | The raw crowding runs behind that report. | Per-kingdom jam episodes, citizen-game-hours jammed, longest door stand, shove per game minute, before and after. |
| `patches/crowd-personal-space/README.md` | How to apply the crowding patch. | The patch file, what it changes, and the conditions on wiring it in. |

## 4. The model (noor-brain): one document per layer

| Path | One line | What it covers |
|---|---|---|
| `docs/NOOR-BRAIN-PLAN.md` | The plan-based builder, measured, then parked. | The parked builder and the numbers that decided against it. Not live, imported by nothing. |
| `docs/NOOR-BRAIN-RESEARCH.md` | The research behind the decision model. | Why the model is small, what it is modelled on, and the sources. |
| `docs/NOOR-BRAIN-INTEGRATION.md` | What is here, and exactly where to wire it. | The handover list for `main`: what the game must give the model, and the placeholder that stands in each. |
| `docs/NOOR-BRAIN-LANGUAGE.md` | Character speech: what was built, why, and what it cannot do. | Speech, dialogue, deliberation and the person record, with cited / measured / authored marked throughout. |
| `docs/NOOR-BRAIN-LANGUAGE-SOURCES.md` | Where the voice can come from: sources and licences. | The honest answer on redistributable Egyptian colloquial text, with the licence reading left to a qualified reader. |
| `docs/NOOR-BRAIN-GENERATOR.md` | New Egyptian utterances, trained by us, from zero. | The n-gram generator, its training script, its weights and its self-check. |
| `docs/NOOR-BRAIN-GRAMMAR.md` | The grammar checks: what was taken, what was refused, and why. | The grammar layer between meaning and Arabic, and the rejection gates. |
| `docs/NOOR-BRAIN-THOUGHT.md` | Intent-driven speech. | The learned tables that turn an intent and a state into an utterance; not wired in. |
| `docs/NOOR-BRAIN-WAVE2.md` | Wave 2: conversation, investment, thinking, inference, deep data. | The second wave of layers on top of the first, with its 85-check self-check. |
| `docs/NOOR-BRAIN-SELF.md` | A character who knows himself. | Dispositions, a dream, his own tasks, and the memory he likes to bring up. |
| `docs/NOOR-BRAIN-SELF-DECIDES.md` | What he carries, and what happened to him, changing what he decides. | Two layers in `Self.ts`, and the wiring hooks with their status. |
| `docs/NOOR-BRAIN-SELF-CHECK.md` | The self-knowledge layer checked against the design material. | Where the layer and the design agree, where they differ, and what the difference costs. |
| `docs/NOOR-BRAIN-MORALS.md` | Morals, respect, boldness and candor. | Four mechanisms kept apart, and how each moves what a man dares to say. |
| `docs/NOOR-BRAIN-KING.md` | The player is the king, and the three faults that fixed. | Deference: register to the player, closeness versus register, and contempt for a failing king. |
| `docs/NOOR-BRAIN-LIFE.md` | A life for each man: movement, birth, work. | Birth, trade, a want of his own, a reason to move or stay, and years that change what he does. |
| `docs/NOOR-BRAIN-HOUSEHOLD.md` | The household. | Entering a household as a move under the Movement Standard, and the bridewealth as a claim. |
| `docs/NOOR-BRAIN-COURTSHIP.md` | A household that was actually formed. | What a man has, what his house stands for, and the record of a household formed. |
| `docs/NOOR-BRAIN-QUARREL.md` | Two men and one thing they both want. | The quarrel layer: two minds, their dispositions, and the book of what passed between them. |
| `docs/NOOR-BRAIN-REPUTATION.md` | What the men who watched think afterwards. | The witnesses to a quarrel and how their view changes. Writes no standing, moves no gold. |
| `docs/NOOR-BRAIN-TOWN.md` | Where the situations come from. | The layer that generates situations instead of waiting for one to be handed to it. |
| `docs/NOOR-BRAIN-MOVEMENT-STANDARD.md` | The Movement Standard. | Eight sections a movement system must pass, for a designer, no code needed. |
| `docs/NOOR-BRAIN-OBJECTIVES.md` | Generated objectives and consequences. | Six kinds of objective, the radiant-quest research behind them, and what is done differently. |
| `docs/NOOR-BRAIN-CHOICES.md` | The king's choice list, charisma, memory and openings. | What the player can choose from, and the memory of what was chosen. |
| `docs/NOOR-BRAIN-KINGDOM-GATE.md` | The staged gate: bad years, kingdom research, and what broke. | Hardship and kingdom layers, with the honest result: 0 of 6 band gates pass. |
| `docs/NOOR-BRAIN-FAILURE-CRAFT-DIAGNOSTICS.md` | A man's failures, a trade learned and forgotten, better diagnostics. | Three files, every number a starting value and marked as such. |
| `docs/NOOR-BRAIN-CLEANING-REPORT.md` | Corpus cleaning, six passes. | 25,508 sentences in, 14,671 out, with the reason and an example for every pass. |
| `docs/NOOR-BRAIN-ARABIC-REVIEW.md` | Arabic phrases for review, one pass. | 126 phrases the characters can say, written for a native speaker to check wording, grammar and register. |
| `docs/NOOR-BRAIN-OWN-VOICE-COUNTS.json` | How much of the speech is the model's own. | Counts behind the "own voice" claim. |
| `docs/noor-brain-ar.md` | The model explained in Egyptian Arabic. | The short Arabic explanation of what noor-brain is and the one rule under it: the king is the player. |

## 5. Politics and the long run

| Path | One line | What it covers |
|---|---|---|
| `docs/NOOR-BRAIN-POLITICS-IDEAS.md` | Our own ideas first, written before anyone else's. | What the model has, what it lacks, and each proposal with the measurement that would settle it. |
| `docs/NOOR-BRAIN-POLITICS-BRIEF.md` | The first brief for the outside analysis. | The model's own record and our ideas, no source code. |
| `docs/NOOR-BRAIN-POLITICS-BRIEF-2.md` | The second analysis brief. | The second round, with a note on what the model changed in response. |
| `docs/NOOR-BRAIN-POLITICS-BRIEF-3.md` | The third analysis brief. | Compiled analysis only, every number printed by a run identified by seed, length and world. |
| `docs/NOOR-BRAIN-POLITICS-OUTSIDE.md` | What the outside analysis said about the politics ideas, verbatim. | The first outside answer, recorded without edits and adopted by nobody. |
| `docs/NOOR-BRAIN-POLITICS-OUTSIDE-2.md` | The second outside pass, verbatim. | The answer to the second brief, recorded word for word. |
| `docs/NOOR-BRAIN-POLITICS-OUTSIDE-3.md` | The outside pass on the third brief. | A faithful record of the answer, organised by the questions asked. |
| `docs/NOOR-BRAIN-POLITICS-DESIGN.md` | One design, after merging our ideas with the outside analysis. | What we keep, what we take, what we reject and why, and the mechanism list to build. |
| `docs/NOOR-BRAIN-POLITICS-PLAIN.md` | The kingdom's politics in plain words, written to be read out loud. | What the kingdom now does by itself, with every number from a run. |
| `docs/NOOR-BRAIN-POLITICS-MEASURED.txt` | Politics over time, measured runs. | What the politics layer reads, and the runs, including the first measurement that failed and is kept. |
| `docs/NOOR-BRAIN-POLITICS-ADVICE-MEASURED.txt` | What the crown is told: the politics advice sheet, measured. | A headline, the binding pressures with their numbers, and the options with what each would cost. |
| `docs/politics-runs/RUN-STATE-2026-12-06.txt` | The state of the politics sweep runs. | Which runs exist, what each covers, and where the sweep stands. |
| `docs/politics-runs/pol-old13.txt`, `runner-old-rule.ts.txt`, `runner-new-rule.ts.txt` | The old-rule and new-rule runners and their output. | Raw run output kept so a number can be re-checked. |
| `docs/research/KINGDOM-GROWTH-IDEAS-TO-BORROW.md` | Growth ideas borrowed from outside, collected. | Ideas for kingdom growth, kept as candidates rather than findings. |
| `docs/research/KINGDOM-GROWTH-CHATGPT-GUEST-RESEARCH-2026-12-05.txt` | Outside research on kingdom growth, recorded. | The outside answer as received. |

## 6. Patch notes and other reports

| Path | One line | What it covers |
|---|---|---|
| `patches/daily-advisor/README.md` | The daily advisor note and its screen patch. | The note, the screen patch, and how to apply it. |
| `patches/crown-market-duty/README.md` | The crown's duty and the shop's books, as patches. | The two patches, the note on applying them, and the remainder proof. |
| `HANDOFF-MUSE.md` | The full handover to Muse. | Every PR and commit, what is linked, what awaits review, and the state of the work at hand-off. |
| `SANDBOX-REPORT.md` | The sandbox report. | What the sandbox holds and what it was used for. |
| `AI-LOG/LOG.md`, `AI-LOG/DECISIONS.md`, `AI-LOG/HANDOFF.md`, `AI-LOG/WORKBOARD.md` | The shared working log, the locked decisions, the hand-off state and the board. | The day-by-day record of who built what, and the decisions nothing may contradict. |

---

## My own note, not a finding of anyone else's

**1. The level-1 gate was found twice, independently.** Claude's report (`docs/تقرير-كلاود.md`, section on the
level-1 gate) and our own audit (`docs/AUDIT-PRELAUNCH-2026-12-07.md`, fault 1) both name the same fault: the
game tells the player «مزرعة أو بحر» and the gate demands both. The two were produced from different methods, on
different seeds, without either reading the other. Claude reports a patient player stuck in level 1 for 18 months
on two seeds; we measured farm-and-well only for six months at satisfaction 85, still level 1. Two independent
findings of the same defect is strong evidence it is real, and it should be treated as the first thing to fix.

**1b. And a third and fourth time.** Gemini's report (`docs/تقرير-جيمني.md`) reaches the same level-1 gate fault in its summary of proposed fixes («خلّي شرط المهمة يطابق النص المكتوب (مزرعة أو بحر، مش الاتنين إجباري)») and the same install/`taboo` faults as ours. ChatGPT's report (`docs/تقرير-شات-جي-بي-تي.md`) names it as its first confirmed defect, with the same file and line numbers we cite, and adds the same display fault we found: the locked objective reading `60 / 60` at satisfaction 85 while staying incomplete. Four reports, four different methods, no contact between them, one defect. It is the first thing to fix.

**2. Claude reports a hole we did not examine.** He reads `FIRESTORE_RULES.md` as allowing any signed-in user to
write `marketClaims/{uid}.pendingGold` and `embassyPayments` directly from the client — a million gold in one
write, and a hundred thousand for the embassy — which `COLLECT_MARKET_CLAIMS` then turns into real gold, breaking
the law that gold is conserved. **We have not verified this.** We did not read the deployed Firebase rules, we did
not test a write, and his own note says the same (he read the file, not the deployed rules). It is listed here as
an unverified claim until someone checks the rules that are actually deployed — not as a finding of this
repository. ChatGPT's report adds a related second-hand note, also unverified: it reads the Firestore rule changes as
*prepared but not deployed*, which would mean the rules file in this repo is not the rules the live game runs under.
Until someone reads the deployed rules, treat both as open questions, not findings.

Everything above the note is a pointer to someone else's work. The note is the only part written for this index.
