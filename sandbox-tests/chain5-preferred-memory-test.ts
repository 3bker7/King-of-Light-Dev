// Noor Al-Shaab — Chain Step 5, NB-036 (E10): preferred-memory
// read rule (NoorBrain Self.ts preferredMemory + storiesToTell,
// commit eaaeec6). COPIED rule shape, ADAPTED inputs (see below).
// The source's rule, verbatim in shape:
//   only an episode that may be raised AND in which the listener
//   is a party (actor/recipient/present/told) is accepted;
//   score = retention strength + 0.3 if the listener is a party
//   - 0.002 x months elapsed; heaviest wins; storiesToTell orders
//   all allowed by heaviest first. An anti-gossip rule built into
//   SELECTION, not intent.
//
// ADAPTATIONS (declared, recorded — our memory store is not their
// Book; there is no Episode with by/to/present/told, no retention
// store, no canRaise gate; NB-008's episodic store was harvested,
// not built):
// - Episode = our SpeakerMemoryView (kind, month, valence) + the
//   two citizens (for the household). canRaise = |valence| >= 15
//   — the generator's own strong-memory threshold (selectTopic's
//   memory tier); no separate retention store exists.
// - Strength = |valence| / MEMORY_STRENGTH_MAX — our valence IS
//   the game's salience measure for the event (the source's
//   retention grows with salience the same way); the max is the
//   strongest weight the game records (death_in_family, 40).
// - inIt (is the listener a party?): our memories name no third
//   person (CitizenMemory has no subject field; the view's
//   subjectName is never filled live), so the party test is
//   derived from the KIND + the citizens:
//     * a memory WITH a subjectName: the listener is a party iff
//       the subject names HIM (the memory is about the listener);
//       a subject naming someone else is an absent third party
//       and the memory is never retold to this listener.
//     * a FAMILY kind (married, child_born, death_in_family — the
//       kinds whose clause names the family: spouse, child, 'من
//       الأسرة'): the parties are the household — the listener is
//       a party iff he shares the speaker's household.
//     * any other kind: the speaker's OWN story (job, housing,
//       prayer, illness...) — there IS no absent third person in
//       it, so it is raisable to anyone, with no shared bonus.
//   The exclusion therefore fires exactly where a third person
//   exists (family news outside the household; a named third
//   person) — and never blocks a man telling his own story to a
//   co-worker, which is E5's normal case. The realism tension is
//   recorded: family news to co-workers is normal in real life;
//   the rule as specified is stricter, and the battery measures
//   what it costs (memory topics by listener relation).
// - storiesToTell sorts by SCORE (heaviest first), per the
//   commission's spec and the source's doc comment ('the preferred
//   one first, then the rest... strongest first'). NOTE: the
//   source's CODE sorts by raw strength, not score — one line
//   where this copy follows the spec + the comment over the code.
// - Wiring: the adapter (speakerSnapshotOf) computes the preferred
//   memory for THIS listener and carries it on the snapshot;
//   selectTopic's memory tier reads it when present (legacy
//   hand-built snapshots without it keep most-recent), and the
//   NB-022 meaning lexicon mirrors the same selection.
// Run: bun sandbox-tests/chain5-preferred-memory-test.ts

import { preferredMemory, preferredMemoryScore, storiesToTell, speakerSnapshotOf, MEMORY_STRENGTH_MAX } from '../src/game/modelWiring';
import { generateConversation } from '../src/game/localModel/conversationGen';
import { createFreshGameState } from '../src/game/gameState';
import type { Citizen } from '../src/game/types';
import type { SpeakerMemoryView, SpeakerSnapshot } from '../src/game/localModel/snapshots';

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

const mem = (kind: string, month: number, valence: number, subjectName?: string): SpeakerMemoryView => ({
  kind, month, valence, ...(subjectName ? { subjectName } : {}),
});
// Minimal citizens: only id/name/householdId matter to the rule.
const citizen = (id: number, householdId: number, name = `مواطن ${id}`): Citizen =>
  ({ id, name, householdId }) as Citizen;
const MONTH = 12;

{
  // 1. An episode with an absent third party is never retold.
  const sp = citizen(11, 1);
  const outsider = citizen(12, 2);
  const family = [mem('married', 10, 25)];
  check(
    'NB-036: a family episode is never retold to a listener outside the household',
    preferredMemory(family, sp, outsider, MONTH) === null,
  );
  check(
    'NB-036: storiesToTell excludes it too',
    storiesToTell(family, sp, outsider, MONTH).length === 0,
  );
  const named = [mem('job_gained', 10, 15, 'مواطن ثالث')];
  check(
    'NB-036: a memory naming an absent third person is never retold',
    preferredMemory(named, sp, outsider, MONTH) === null,
  );
}

{
  // 2. The listener-party episode wins over a stronger non-party one.
  const sp = citizen(11, 1);
  const kin = citizen(12, 1);
  const own = mem('job_lost', 12, -30); // strength 30/40 = 0.75
  const fam = mem('married', 12, 25); // strength 0.625 + 0.3 = 0.925
  const picked = preferredMemory([own, fam], sp, kin, MONTH);
  check(
    'NB-036: the listener-party episode wins over a stronger non-party one (0.3 bonus flips it)',
    picked !== null && picked.memory.kind === 'married',
    picked ? `${picked.memory.kind} score=${picked.score.toFixed(3)}` : 'null',
  );
  const outsider = citizen(13, 2);
  const pickedOut = preferredMemory([own, fam], sp, outsider, MONTH);
  check(
    'NB-036: the same pair to an outsider raises the own story (the family one is gossip there)',
    pickedOut !== null && pickedOut.memory.kind === 'job_lost',
    pickedOut ? pickedOut.memory.kind : 'null',
  );
}

{
  // 3. Older episodes decay by the stated rate, exactly.
  const m = mem('job_gained', 0, 20);
  const now = preferredMemoryScore(m, false, 12);
  const later = preferredMemoryScore(m, false, 112);
  check('NB-036: the decay is exactly 0.002 per month', Math.abs(now - later - 0.2) < 1e-12, `${now.toFixed(3)} vs ${later.toFixed(3)}`);
  const fresh = mem('job_gained', 12, 20);
  const old = mem('job_gained', 2, 20);
  const sp = citizen(11, 1);
  const li = citizen(12, 2);
  const picked = preferredMemory([old, fresh], sp, li, MONTH);
  check('NB-036: the fresher of two equal episodes wins', picked !== null && picked.memory.month === 12, picked ? `${picked.memory.month}` : 'null');
}

{
  // 4. The score shape: strength + 0.3 party - decay, strength
  // normalised by the strongest weight the game records.
  check('NB-036: strength normalises by the strongest recorded weight (40)', MEMORY_STRENGTH_MAX === 40, `${MEMORY_STRENGTH_MAX}`);
  const s = preferredMemoryScore(mem('death_in_family', 12, -40), false, 12);
  check('NB-036: the strongest event scores 1.0 with no party and no decay', Math.abs(s - 1.0) < 1e-12, `${s}`);
  const sp2 = preferredMemoryScore(mem('job_gained', 12, 15), true, 12);
  check('NB-036: the party bonus is exactly +0.3', Math.abs(sp2 - (15 / 40 + 0.3)) < 1e-12, `${sp2}`);
}

{
  // 5. The raise gate: below the strong threshold nothing is raised.
  const sp = citizen(11, 1);
  const li = citizen(12, 2);
  check('NB-036: a weak memory is never raised (|valence| < 15)', preferredMemory([mem('prayer_attended', 12, 5)], sp, li, MONTH) === null);
  check('NB-036: an empty book raises nothing', preferredMemory([], sp, li, MONTH) === null);
  check('NB-036: a memory naming the listener IS raisable (he is the party)', preferredMemory([mem('job_gained', 10, 15, 'مواطن 12')], sp, citizen(12, 2, 'مواطن 12'), MONTH) !== null);
}

{
  // 6. storiesToTell orders all allowed by score, heaviest first.
  const sp = citizen(11, 1);
  const li = citizen(12, 2);
  const list = storiesToTell(
    [mem('job_gained', 2, 15), mem('job_lost', 12, -30), mem('recovered', 11, 12)],
    sp, li, MONTH,
  );
  check(
    'NB-036: storiesToTell orders allowed memories by score (heaviest first)',
    list.length === 2 && list[0].memory.kind === 'job_lost' && list[1].memory.kind === 'job_gained',
    list.map((r) => `${r.memory.kind}:${r.score.toFixed(2)}`).join(', '),
  );
}

{
  // 7. The generator reads the preferred memory: a snapshot
  // carrying an OLDER preferred memory raises it, not the most
  // recent strong one (legacy snapshots without it keep most-recent).
  const base: SpeakerSnapshot = {
    id: 11, name: 'أحمد النجدي', gender: 'm',
    traitSteps: { sociability: 0, generosity: 0, ambition: 0, honesty: 0, piety: 0 } as SpeakerSnapshot['traitSteps'],
    mood: 0, needs: [], priors: [], opinions: [], affinityToListener: 0,
    closenessToListener: 0, distanceToListener: 1, registerToListener: 'plain',
    illnessNameAr: null, jobLabelAr: null, wealth: 100, opinionOfKing: 0,
    memories: [mem('job_gained', 12, 15), mem('job_lost', 2, -30)],
  } as SpeakerSnapshot;
  const li = { ...base, id: 12, name: 'سارة الحربي', memories: [] } as SpeakerSnapshot;
  const CTX = { placeLabelAr: 'السوق', placeKind: 'market', timeOfDay: 'morning' as const, month: 12 };
  const legacy = generateConversation(base, li, CTX);
  check('NB-036 legacy: without a preferred memory the newest strong memory speaks', legacy.topicKind === 'memory' && legacy.citedFacts.includes('memory:job_gained'), `${legacy.topicKind} ${legacy.citedFacts.join(',')}`);
  const preferred = generateConversation({ ...base, preferredMemory: mem('job_lost', 2, -30) }, li, CTX);
  check('NB-036: with a preferred memory the OLDER one speaks (party rule over recency)', preferred.topicKind === 'memory' && preferred.citedFacts.includes('memory:job_lost'), `${preferred.topicKind} ${preferred.citedFacts.join(',')}`);
}

{
  // 8. Live property: over genesis citizens, a carried preferred
  // memory is always one of the citizen's own memories, and a
  // family-kind preferred memory only ever faces a household listener.
  const state = createFreshGameState(1_700_000_000_000, 4242, undefined, true);
  const shared = { citizens: state.citizens, cubes: state.cubes, totalMonths: state.totalMonths, eternalRecord: state.eternalRecord };
  let checked = 0;
  let carried = 0;
  let violations = 0;
  for (const a of state.citizens) {
    for (const b of state.citizens) {
      if (a.id === b.id) continue;
      const snap = speakerSnapshotOf(a, b, shared);
      checked++;
      if (!snap.preferredMemory) continue;
      carried++;
      const own = a.memories.some((m) => m.kind === snap.preferredMemory!.kind && m.month === snap.preferredMemory!.month);
      const family = ['married', 'child_born', 'death_in_family'].includes(snap.preferredMemory.kind);
      if (!own || (family && a.householdId !== b.householdId)) violations++;
    }
  }
  console.log(`  (live: ${checked} pairs, ${carried} carry a preferred memory)`);
  check('NB-036 live: every carried preferred memory is the citizen\u2019s own, family only within the household', violations === 0, `${violations} violations`);
}

console.log(`\n==== NB-036 PREFERRED MEMORY RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
