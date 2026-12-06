# Problem solving with Instinct

Three problems Ahmed has given, in his words, with what exists today and what done would look like. Nothing here is
fixed yet and nothing has been added to his list. This file is the working list: each item is one job, and it is
finished only when the measurement he asks for exists.

---

## 1. The economy, round eight: the crown's own recurring revenue

**What he asked for.** The economy is still not approved. Two things:

- The crown must have recurring revenue of its own - a share of the shop - so that the throne is not living off
  one-off windfalls.
- A full measurement across six seeds and thirty-six months, with wages paid only, run until poverty settles in the
  66 to 72 per cent band.

**What exists today.** The crown's money comes from four places: the yearly household tax, permits, the estate of a
man who dies with no heir, and the crown's share of schooling costs. A share of the shop exists only where the shop
belongs to the crown itself: the takings of a crown-owned venue are split, with seventy per cent going to the
treasury, while a privately owned venue pays its owner instead. So there is a mechanism for a shop share, but it
covers only crown property, not trade as a whole, and nothing about it recurs independently of who owns what.

On the measurement: as far as I can find in the repository, there is no six-seed, thirty-six-month run whose result
is a poverty band. The economy work that exists is measured over thousand-year kingdom runs on seven seeds, and the
game-level checks are probe suites, not a poverty curve.

**What "wages paid only" means, in his words.** It is a rule of the counter, not of income sources. A citizen's
income still comes from every source it normally does - a private job's wage, his own business's profit, and so on -
and all of it counts in the measurement. The rule is about the crown's wages specifically: when household income is
measured for the poverty rate, a crown wage counts only at the amount actually paid. A citizen whose wage is 100, of
which the treasury paid 35 and the rest is arrears, has a measured income of 35; the 65 counts as zero, because
arrears are promises on paper, not money in his hand. His reason: the old nominal counter counted the whole wage as
though it had been paid and produced 46.7 per cent poverty, a number flattered by arrears. The honest counter showed
the truth at about 94 per cent, and since then nothing is approved except on that counter. So round eight's target -
poverty settling in the 66 to 72 per cent band - is a target on that same honest counter, and no other counter's
number counts.

**What done would look like.** A stated rule for the crown's share of trade that pays every month on its own, wired
into the game's own yearly and monthly turn, with its size named as a design choice and its effect measured. And a
written result: six seeds, thirty-six months each, measured on the honest counter described above - a crown wage
counting only at the amount actually paid - showing the share of the kingdom in poverty settling inside the 66 to 72
per cent band, with the numbers, the seeds and what each seed did, not a single figure.

---

## 2. The daily advisor

**What he asked for.** Today he sees the advisor roughly once a month and it is nearly absent. He wants it to work
like a daily secretary: summarising what happened, what the player is missing, and pointing him at what to do next -
from real numbers and real events only.

**What exists today.** The advisor briefing is computed once, at a month boundary, and stored with the save; that is
the card the player sees. Between month boundaries there is nothing: no daily note, no summary of what happened in
the days since, and no pointer to what he has missed. So "once a month and nearly absent" is what the code does, not
an impression.

**What done would look like.** A short note every day, built from the kingdom's own numbers and the events that
actually happened that day: what changed, what he is not seeing, and the one or two things worth doing next. Every
line traceable to a real number or a real event - nothing invented, nothing generic. It should read like a secretary
who was in the room, not a report generated at the end of the month.

---

## 3. Citizens clustering and jamming

**What he asked for.** Citizens get stuck standing in the narrow gaps between the houses near the water at the
palace, and in many places they jam in crowds as though they had no movement intelligence at all, standing jammed
for hours. He wants personal space and anti-crowding behaviour, working in the kingdoms that already exist, not
only in new ones.

**What exists today.** There is a separation pass, added after his earlier complaint about citizens walking into
each other: every visible body inside a personal radius of about one unit earns a push away from its neighbour,
biased to one side when two are oncoming, and a body that is blocked head-on yields and slows instead of pushing
through. Standing points were also given room to fan out, so a household does not stack on one doorstep. Three limits
remain, and they are exactly his complaint: the separation moves how a body is drawn, not where the citizen
logically is; it works by pushing bodies apart when there is somewhere to push them, so a narrow gap with no room
stays jammed; and it has no rule that disperses a crowd or sends a waiting citizen somewhere else, so a shared
target point still gathers everyone who wants it.

**What done would look like.** In a kingdom that already exists, loaded as it is today: no two citizens occupy the
same spot, nobody stands jammed in a gap for hours, a crowd at a shared point spreads out instead of piling, and a
citizen who cannot get where he wanted goes somewhere else and does something. Personal space is behaviour, not an
offset applied at drawing time.
