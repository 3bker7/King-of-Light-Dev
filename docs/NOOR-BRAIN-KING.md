# The player is the king: what changed, and the three faults it fixed

NEW FILE `src/ai/noor-brain/Deference.ts`, plus the call sites that use it. The rule from the owner: every character who speaks to the player is speaking to the highest standing in the world; register to him is formal whatever his standing and however close the two are; closeness warms what a man dares to say, never the register; and contempt for a failing king comes out of what a character dares to say, not out of the register.

## What was wrong, measured before the change

1. **Closeness cancelled the register.** Lines to the king, by how well the character knew him: 92 of 100 formal when he barely knew him, 70 when moderately close, 52 when old friends. A friend of the king got street Arabic half the time, and even a stranger got it one time in twelve.
2. **The player's standing was not pinned.** Fear of him and respect for him were computed from whatever the kingdom's standing read: fear 0.19 at 0.4 against 0.47 at 1.0, respect 0.45 against 0.74. A weak king was spoken to like an ordinary man.
3. **The ruler protection did not know who the player was.** What a character refuses to say to a ruler tested standing at or above 0.8, so a king reading 0.79 could be insulted or threatened by his own court.

## What the fix is

- `standingTo`: the player is spoken to at standing 1, always, whatever the world reports.
- `deferenceOf`: how much deference he actually gets, 0..1, from the kingdom's standing, the character's grudge against him and the character's boldness. This is the number contempt travels on.
- The ruler test in the morals layer is now "is this the player", with the standing test kept only as a fallback for a ruler who is not him.
- In the trained speech path, a line to the player is never built from the everyday register, and a drawn line that carries an everyday marker is thrown away and the next one drawn. Same pattern as the rule that refuses a training sentence.
- In the hand-written phrase grammar, formality to the player has a floor, and insolence is scaled by deference.
- Contempt shows in three places: fear of the king is multiplied by deference (so a failing king is answered more frankly), the grievance needed to petition or complain to him falls with deference, and the length of what he says falls with it too.

## Before and after, same harness, same seeds

| fault | before | after |
|---|---|---|
| formal lines to the king, closeness 0.2 | 92/100 | **100/100** |
| formal lines to the king, closeness 0.6 | 70/100 | **100/100** |
| formal lines to the king, closeness 0.95 | 52/100 | **100/100** |
| fear of the player, kingdom standing 0.4 | 0.19 | 0.47 |
| respect for the player, kingdom standing 0.4 | 0.45 | 0.74 |
| can he insult the player at standing 0.79 | yes | no, becomes a complaint |
| petitions to a failing king, 200 openings, standing 0.3 | 0 | 80 |
| words to the king, deference 0.46 against 0.90 | — | 13.3 against 14.7 |

The register is now 100 per cent formal to the player at every closeness, which is the rule. The contempt channel is real but modest in length (about a word and a half) and much stronger in what he does: two openings in five to a failing king are now petitions, and none were before.

## Honest limits

- The deference weights (0.45 + 0.55 standing, minus grudge, minus boldness) are authored, not measured. They are named here so nobody reads them as findings.
- The contempt length term is 35 per cent at zero deference, also authored. It is the smallest of the three channels and the least tested.
- The player's standing is pinned for speech. If the game wants a court visibly losing respect through the wording, that is no longer available through the register by design; it has to come through acts, frankness and brevity, which is what the owner asked for.
- Nothing here is wired into the running game yet: the call sites exist and are tested, but the game's dialogue step still has to call them.
