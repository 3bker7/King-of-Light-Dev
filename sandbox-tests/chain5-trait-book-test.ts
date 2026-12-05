// Noor Al-Shaab — Chain Step 5, NB-052 (E18): the TraitBook
// audit ledger (NoorBrain Self.ts TraitBook + recordChange +
// changesOf, commit b506525).
// COPIED the store shape + the API, ADAPTED the record —
// recorded:
//   - The source's TraitChange is {trait (one of six 0..1
//     dispositions), old, next, points (of 100), eventId,
//     reason, month}; the book is {entries}; recordChange
//     appends; changesOf reads one trait oldest-first.
//   - OUR traits are the five CitizenTraitAxis poles, held as
//     TraitSteps -2..+2 — NOT 0..1 dispositions. So the record
//     carries a CitizenTraitAxis + old/next in STEPS, and
//     `points` is next - old IN STEPS (one step = one point).
//     No 0..100 mapping is invented: our steps ARE the scale.
//     The six dispositions (NB-032) are DERIVED from these
//     traits (pure, read-only) — they never change unless a
//     trait changes, so the book records TRAIT changes, and a
//     disposition's history is read through them.
//   - OUR event vocabulary: the source's six TraitEventKinds
//     (betrayed/protected/humiliated/provoked/waitedAndGained/
//     windfall) are NOT linked (NB-051 is friction-adjacent —
//     no event in our game moves a trait). So there is no
//     TraitEventKind union here: the change carries eventId +
//     reason + month (the cause, as a free string — the same
//     convention as the decision-trace recorder's reason),
//     and the FIRST writer arrives with the first trait-change
//     mechanic. The book is the designated store NOW; the law
//     (only the owning layer writes; every change carries a
//     reason; never drift) is enforced by recordChange, which
//     REFUSES a reasonless change rather than writing it.
//   - Composite: the book + the decision-trace recorder are the
//     two audit ledgers feeding D3's "why is she where she is"
//     reading — decisions with reasons on one side, trait
//     changes with reasons on this side. Both are append-only;
//     both are read oldest-first per entity.
//   - HONEST STATE: no living citizen's traits change in our
//     game today (traits are set at genesis/birth by
//     inheritTraits and never move after). The book therefore
//     has NO live writers yet — it is infrastructure + law +
//     tests, not a dead feature pretending to be wired. The
//     suite proves the store's laws so the first writer plugs
//     into a verified store.
// Run: bun sandbox-tests/chain5-trait-book-test.ts

import {
  changesOf,
  newTraitBook,
  recordChange,
  type TraitBook,
  type TraitChange,
} from '../src/game/localModel/traitBook';

let pass = 0;
let fail = 0;
function check(name: string, cond: boolean, extra?: string): void {
  if (cond) {
    pass++;
    console.log(`PASS  ${name}`);
  } else {
    fail++;
    console.log(`FAIL  ${name}${extra ? ` — ${extra}` : ''}`);
  }
}

function change(over: Partial<TraitChange> & { trait: TraitChange['trait'] }): TraitChange {
  return {
    old: 0,
    next: 1,
    points: 1,
    eventId: 1,
    reason: 'a real cause, named',
    month: 3,
    ...over,
  };
}

{
  // Append-only: entries only grow, in insertion order.
  const book = newTraitBook();
  check('NB-052: a new book is empty', book.entries.length === 0);
  recordChange(book, change({ trait: 'ambition', old: 0, next: 1, points: 1, eventId: 1, month: 3 }));
  recordChange(book, change({ trait: 'ambition', old: 1, next: 2, points: 1, eventId: 2, month: 7 }));
  recordChange(book, change({ trait: 'honesty', old: -1, next: 0, points: 1, eventId: 3, month: 5 }));
  check('NB-052: every change is kept, not only returned', book.entries.length === 3);
  check(
    'NB-052: entries stay in insertion order (oldest first)',
    book.entries[0].month === 3 && book.entries[1].month === 7 && book.entries[2].month === 5,
  );
  // Per-trait read, oldest first.
  const amb = changesOf(book, 'ambition');
  check(
    'NB-052: the book can answer why he is more ambitious (per-trait, oldest first)',
    amb.length === 2 && amb[0].month === 3 && amb[1].month === 7 && amb.every((c) => c.reason.length > 0 && c.eventId > 0),
    JSON.stringify(amb),
  );
  check('NB-052: the book says nothing about a trait nothing happened to', changesOf(book, 'piety').length === 0);
  // The book agrees with the man: the last entry's `next` IS the
  // current value.
  check('NB-052: the book agrees with the man (last next = current)', amb[amb.length - 1].next === 2);
  // Points are next - old, in steps — never invented.
  check(
    'NB-052: points are next - old, in trait steps',
    book.entries.every((c) => c.points === c.next - c.old),
  );
}

{
  // The law: a change with a reason, never drift. A reasonless
  // change is REFUSED (loud, local), not written silently.
  const book = newTraitBook();
  let refused = false;
  try {
    recordChange(book, change({ trait: 'generosity', reason: '' }));
  } catch {
    refused = true;
  }
  check('NB-052: a reasonless change is refused, not written', refused && book.entries.length === 0);
  let refusedBlank = false;
  try {
    recordChange(book, change({ trait: 'generosity', reason: '   ' }));
  } catch {
    refusedBlank = true;
  }
  check('NB-052: a blank-only reason is refused too', refusedBlank && book.entries.length === 0);
  // recordChange returns the SAME book (it fills the caller's
  // book, it does not copy it) — the owning layer owns the book.
  const same = recordChange(book, change({ trait: 'generosity', reason: 'he gave openly' }));
  check('NB-052: recordChange fills the caller’s book (same object)', same === book && book.entries.length === 1);
}

{
  // The book never touches a citizen: it takes no citizen, and
  // recording a change mutates no citizen state. (Proven by the
  // type: there is no Citizen parameter anywhere in this module.)
  const book: TraitBook = newTraitBook();
  const before = JSON.stringify(book);
  recordChange(book, change({ trait: 'sociability', old: -2, next: -1, points: 1, eventId: 9, month: 11 }));
  check(
    'NB-052: the book is a plain append-only list (nothing else moves when a change is recorded)',
    JSON.parse(before).entries.length === 0 && book.entries.length === 1 && book.entries[0].trait === 'sociability',
  );
  // Steps stay inside the trait contract (-2..+2): the book
  // records what happened, it does not invent a scale.
  const out = change({ trait: 'ambition', old: 2, next: 3, points: 1, eventId: 10, month: 12 });
  check(
    'NB-052: a change outside the -2..+2 step contract is refused (the book never records an impossible trait)',
    (() => {
      try {
        recordChange(book, out);
        return false;
      } catch {
        return true;
      }
    })(),
  );
  // Points must BE next - old: a change that disagrees with
  // itself is refused, not written.
  const lying = change({ trait: 'ambition', old: 0, next: 1, points: 2, eventId: 11, month: 12 });
  check(
    'NB-052: a change whose points disagree with old/next is refused',
    (() => {
      try {
        recordChange(book, lying);
        return false;
      } catch {
        return true;
      }
    })() && book.entries.length === 1,
  );
}

console.log(`\n==== NB-052 TRAIT BOOK RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
