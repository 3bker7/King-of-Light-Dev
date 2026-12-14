# The certification gate is unchanged by the guard, and still fails on divergence

The guard changed the wage path, so the repo's own certification gate had to be run against it. The full gate is six
seeds by four ruling patterns by thirty-six months and it does not finish inside a single command's time limit in this
environment, so this is the quick cell the test file itself documents, run identically on both trees.

## The same cell, before and after the guard

`CERT_MONTHS=6 CERT_SEEDS=4242 CERT_PATTERNS=inclusive,extractive`, run on the tree with the guard and on the tree at the
commit before it (a worktree of the parent commit, same `node_modules`):

| | with the guard | before the guard |
|---|---|---|
| composition similarity, inclusive against extractive | 87.50% | 87.50% |
| kingdom similarity | 90.92% | 90.92% |
| reproducibility fingerprint | 93a14c43 | 93a14c43 |
| resume-from-save fingerprint | 93a14c43 | 93a14c43 |

**Identical to the digit, fingerprints included.** So the guard does not touch the certification gate in this cell, and
the two failures the gate reports are pre-existing.

## What the gate says, and what it does not

- **It fails on its own divergence rule**: two ruling patterns, inclusive and extractive, produce kingdoms 87.5% and
  90.9% similar, against the file's own threshold of 15%. That is the gate's rule, written into the test before this work,
  and this note does not change it or explain it.
- **Reproducibility and resume pass**: the same seed and schedule give an identical final save, and resuming from a
  serialized mid save gives the same fingerprint.
- **The full six-seed gate is unverified**, not passing: it exceeds the time a single command is allowed here. That is a
  limit of this environment, and it is stated rather than papered over.

## What is honest about it

- **One seed and two patterns is not the gate.** It is the quick cell the test file names for exactly this purpose, and a
  green quick cell is not a green gate.
- **The similarity failure is not attributed.** It could be a real property of the two patterns, a threshold that was
  never reachable, or something in the harness; nothing here diagnoses it.
- **The comparison is the point of this note**, not the result: the guard is shown not to move the certification numbers,
  which is what was owed after changing the wage.
