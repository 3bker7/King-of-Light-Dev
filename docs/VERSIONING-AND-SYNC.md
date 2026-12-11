# Versioning and dev → public sync (owner rule, احمد, 2026-12-11)

- Development baseline reset literally to **V3.11** (`5cfcc564`) on 2026-12-11 by owner choice, without V3.12–V3.14 loading fixes. Development proceeds from V3.11.
- Every new thing in development carries its version number (V3.12, V3.13, … from this baseline), so it is always known which development version the public last took.
- Public versions: V0.01, V0.02, V0.03… — increment with every public push.
- Last public take known: **V0.05** took development V3.14 in full (V0.01 = V3.11; V0.02–V0.04 were loading fixes). Public is not touched by the development reset.
- Sync rule: each time احمد says publish to public, take development **in full, all files at once** to public — only after he says so and after trial/testing in development, so the same problems do not appear in public.
- NoorBrain (Instinct) stays development-only and is never part of a public sync.
- Development **V3.15** (2026-12-11): one-tap moderate refresh button + owner's exact 30-second hint on every loading screen (boot fallback from first moment, EntryExperience loading/account, EntryScreen). V3.12–V3.14 numbers are not reused.
- Development **V3.16** (2026-12-11): realistic animated entry progress — five real stages (download/internal settings/account/save/world), weighted settled milestones only, no fake 100; settings and account are actually prepared during loading.
- Development **V3.17** (2026-12-11): no treatment and no treatment message without a built, operating clinic — untreated medicine-requiring cases stay/worsen/complain; degraded clinic gives no health/population benefit.
- Development **V3.18** (2026-12-11): no fake life — daily eating/drinking only through a real shop/producer/well; otherwise shortage, hunger and a named complaint. Clothes/cafe/food-basket gates pinned by test.
- Development **V3.19** (2026-12-11): brother/neighbours visible beside me — kingdoms fetched around the registered position (not stale origin), neighbour name label on the ground (unfogged), gold ring + adjacent-neighbours list with visit on the map, no search needed.
- Development **V3.20** (2026-12-11): visiting a brother/neighbour shows his REAL kingdom — public kingdom shape (buildings+layout only, no gold/citizens) published best-effort to kingdomShapes, merged on fetch, rendered themed in place; visit banner names his real buildings. NOTE: kingdomShapes Firestore rules (in repo) must be deployed in Firebase console for shapes to go live; until then visits fall back to population-scaled silhouette and sign-in never blocks.
