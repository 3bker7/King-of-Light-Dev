// Noor Al-Shaab — Chain Step 5, NB-019 (owner-approved partial
// link from the NoorBrain harvest, 2026-12-05; built as item E6):
// CLOSENESS AS ITS OWN AXIS. A 0..1 closeness field per
// person-pair, NOT derived from trust: contact builds it
// (speech/favour/kinship/strife, diminishing steps as closeness
// grows; strife takes a share of what there is, never erases),
// ×0.98/month decay when apart; politeness-distance reads from it
// (not from trust); speech register (colloquial/ordinary/formal)
// reads from closeness + rank together; king and high-rank are
// addressed formally regardless of closeness.
//
// COPY vs ADAPT (owner copy permission 2026-12-05, verify-first):
// the constants + step/decay formulas are COPIED verbatim from
// NoorBrain src/ai/noor-brain/Closeness.ts (commit 2a46b88) —
// verified defect-free (its 11 self-checks read; the same
// properties are re-proven here on OUR storage). The storage is
// ADAPTED: our citizens are immutable records and the per-pair
// field lives on the relationship record itself (PeerAffinity.
// closeness), not a mutable Mind map; the `who === 0` king clause
// has no counterpart in our pair space (citizens never address the
// player-king in a pair conversation) — the formal rule is kept via
// listenerStanding > 0.75 / rank > 0.65, with standing from our
// class ladder (CLASS_RANK / 4).
// Run: bun sandbox-tests/chain5-closeness-test.ts
import { createFreshGameState } from '../src/game/gameState';
import { setLearningEnabled } from '../src/game/priors';
import { CLASS_RANK } from '../src/game/classes';
import {
  CLOSE_DECAY_PER_MONTH,
  CLOSE_FAVOUR,
  CLOSE_KIN,
  CLOSE_QUARREL,
  CLOSE_TALK,
  applyClosenessContacts,
  closenessOf,
  decayCloseness,
  distanceOf,
  meetCloseness,
} from '../src/game/personality';
import { applyAffinityDeltas, sanitizeAffinitiesOnHydrate } from '../src/game/personality';
import { generateConversation } from '../src/game/localModel/conversationGen';
import {
  buildWorldSnapshot,
  foldMonthlyLearning,
  generateModelMonthlyConversations,
  registerForPair,
  speakerSnapshotOf,
} from '../src/game/modelWiring';
import type { Citizen, Cube } from '../src/game/types';

let pass = 0;
let fail = 0;
function check(name: string, cond: boolean, detail = ''): void {
  if (cond) {
    pass++;
    console.log(`PASS  ${name}`);
  } else {
    fail++;
    console.log(`FAIL  ${name}${detail ? ` — ${detail}` : ''}`);
  }
}

setLearningEnabled(true);
const MONTH = 40;
const base = createFreshGameState(1_700_000_000_000, 4242);
const cubes: Cube[] = base.cubes;
const sharedFor = (citizens: Citizen[]) => ({
  citizens,
  cubes,
  totalMonths: MONTH,
  eternalRecord: base.eternalRecord,
});

let hid = 960000;
function adult(over: Partial<Citizen>): Citizen {
  const src = base.citizens[0];
  return {
    ...src,
    birthMonth: MONTH - 30 * 12,
    householdId: hid++,
    spouseId: null,
    parentIds: null,
    homeCubeId: 1,
    jobCubeId: null,
    jobSlot: null,
    jobThemeId: null,
    employerId: null,
    preferredVenueCubeId: null,
    memories: [],
    needHistory7: [],
    priors: undefined,
    affinities: undefined,
    illness: null,
    conversationLog: undefined,
    ...over,
  } as Citizen;
}

// ── The copied constants ──────────────────────────────────────────

check('NB-019: step constants are the copied values', CLOSE_TALK === 0.06 && CLOSE_FAVOUR === 0.12 && CLOSE_KIN === 0.3 && CLOSE_QUARREL === 0.05);
check('NB-019: decay constant is the copied 0.98', CLOSE_DECAY_PER_MONTH === 0.98);

// ── Contact builds, diminishing ───────────────────────────────────

{
  let c = adult({ id: 700 });
  const steps: number[] = [];
  let prev = 0;
  for (let i = 0; i < 100; i++) {
    c = meetCloseness(c, 701, 'talk');
    const now = closenessOf(c, 701);
    steps.push(now - prev);
    prev = now;
  }
  const expected = 1 - Math.pow(1 - CLOSE_TALK, 100);
  check(
    'NB-019: a hundred conversations make a friend (exact diminishing law)',
    Math.abs(closenessOf(c, 701) - expected) < 1e-9 && closenessOf(c, 701) > 0.6,
    closenessOf(c, 701).toFixed(4),
  );
  check('NB-019: each conversation adds less than the one before', steps[0] > steps[99], `${steps[0].toFixed(4)} then ${steps[99].toFixed(4)}`);
  const favour = meetCloseness(adult({ id: 702 }), 703, 'favour');
  check('NB-019: one favour from a stranger is 0.12', closenessOf(favour, 703) === 0.12);
  const kin = meetCloseness(adult({ id: 704 }), 705, 'kin');
  check('NB-019: one kin contact from a stranger is 0.3', closenessOf(kin, 705) === 0.3);
}

// ── Decay, stranger, quarrel ──────────────────────────────────────

{
  let c = adult({ id: 710 });
  for (let i = 0; i < 100; i++) c = meetCloseness(c, 711, 'talk');
  const before = closenessOf(c, 711);
  c = decayCloseness(c, 24);
  const after = closenessOf(c, 711);
  check(
    'NB-019: two years apart undoes most of it (x0.98^24)',
    Math.abs(after - before * Math.pow(0.98, 24)) < 1e-9 && after < before * 0.7,
    `${before.toFixed(2)} -> ${after.toFixed(2)}`,
  );
  check('NB-019: a stranger stays a stranger', closenessOf(adult({ id: 712 }), 999) === 0);

  let e = adult({ id: 713 });
  for (let i = 0; i < 60; i++) e = meetCloseness(e, 714, 'talk');
  const peak = closenessOf(e, 714);
  e = meetCloseness(e, 714, 'quarrel');
  const post = closenessOf(e, 714);
  check(
    'NB-019: a quarrel takes a share of what there is, never erases it',
    post < peak && post > peak * 0.7 && Math.abs(post - peak * 0.95) < 1e-9,
    `${peak.toFixed(2)} -> ${post.toFixed(2)}`,
  );
}

// ── Closeness is not trust ────────────────────────────────────────

{
  const trusting = adult({ id: 720, affinities: [{ citizenId: 721, score: 80 }] });
  const untrusting = adult({ id: 722, affinities: [{ citizenId: 723, score: 80 }] });
  let contacted = untrusting;
  for (let i = 0; i < 40; i++) contacted = meetCloseness(contacted, 723, 'talk');
  check(
    'NB-019: same affinity score, different history — closeness differs by >0.3',
    closenessOf(trusting, 721) === 0 && closenessOf(contacted, 723) - closenessOf(trusting, 721) > 0.3,
    `${closenessOf(trusting, 721).toFixed(2)} vs ${closenessOf(contacted, 723).toFixed(2)}`,
  );
  check(
    'NB-019: distance is one minus closeness',
    Math.abs(distanceOf(contacted, 723) - (1 - closenessOf(contacted, 723))) < 1e-9,
  );
}

// ── Register: closeness + rank ────────────────────────────────────

{
  const investor = adult({ id: 730, wealthClass: 'investor' });
  const worker = adult({ id: 731, wealthClass: 'working' });
  const peer = adult({ id: 732, wealthClass: 'working' });
  let closeToInvestor = worker;
  for (let i = 0; i < 100; i++) closeToInvestor = meetCloseness(closeToInvestor, 730, 'talk');
  check(
    'NB-019: a high-rank listener stays formal however close (the king rule)',
    registerForPair(closeToInvestor, investor) === 'formal',
    registerForPair(closeToInvestor, investor),
  );
  let closeToPeer = worker;
  for (let i = 0; i < 100; i++) closeToPeer = meetCloseness(closeToPeer, 732, 'talk');
  check(
    'NB-019: a close friend of no higher rank gets everyday speech',
    registerForPair(closeToPeer, peer) === 'colloquial',
    registerForPair(closeToPeer, peer),
  );
  check(
    'NB-019: a stranger of equal rank gets plain speech',
    registerForPair(worker, peer) === 'plain',
    registerForPair(worker, peer),
  );
  check(
    'NB-019: standing comes from our class ladder (investor = 1.0)',
    CLASS_RANK.investor / 4 === 1 && CLASS_RANK.unemployed / 4 === 0,
  );
}

// ── Storage: the relationship record ──────────────────────────────

{
  const a = adult({ id: 740, affinities: [{ citizenId: 741, score: 0, closeness: 0.5 }] });
  const b = adult({ id: 741 });
  const out = applyClosenessContacts([a, b], [{ aId: 740, bId: 741, contact: 'talk' }]);
  const ca = closenessOf(out[0], 741);
  const cb = closenessOf(out[1], 740);
  check(
    'NB-019: a talk contact is symmetric (both sides gain the same)',
    Math.abs(ca - cb) < 1e-9 && ca > 0.5,
    `${ca.toFixed(3)} / ${cb.toFixed(3)}`,
  );
  // Pruning must keep a closeness-only bond (score 0, closeness 0.5).
  const pruned = applyAffinityDeltas(out, new Map([['740:999', 0]]));
  const kept = pruned.find((c) => c.id === 740);
  check(
    'NB-019: pruning keeps a closeness-only bond (score 0 does not erase the relation)',
    kept !== undefined && closenessOf(kept, 741) === ca,
  );
  const hydrated = sanitizeAffinitiesOnHydrate(
    [{ citizenId: 741, score: 0, closeness: 0.5 }, { citizenId: 742, score: 5, closeness: 1.5 }, { citizenId: 743, score: 5, closeness: 'x' }],
    740,
  );
  check(
    'NB-019: hydrate keeps a valid closeness, clamps an over-range one, drops a non-number',
    hydrated.find((p) => p.citizenId === 741)?.closeness === 0.5 &&
      hydrated.find((p) => p.citizenId === 742)?.closeness === 1 &&
      hydrated.find((p) => p.citizenId === 743)?.closeness === undefined,
    JSON.stringify(hydrated),
  );
}

// ── Monthly wiring: fold decay + kin seeding, talk from the book ──

{
  let kinA = adult({ id: 750, householdId: 777001 });
  let kinB = adult({ id: 751, householdId: 777001 });
  let distant = adult({ id: 752, affinities: [{ citizenId: 753, score: 0, closeness: 0.5 }] });
  const folded = foldMonthlyLearning([kinA, kinB, distant], [], MONTH);
  const fa = folded.find((c) => c.id === 750)!;
  const fb = folded.find((c) => c.id === 751)!;
  const fd = folded.find((c) => c.id === 752)!;
  check(
    'NB-019: the fold seeds kin pairs once (0.3) and decays the rest (x0.98)',
    closenessOf(fa, 751) === 0.3 &&
      closenessOf(fb, 750) === 0.3 &&
      Math.abs(closenessOf(fd, 753) - 0.5 * 0.98) < 1e-9,
    `kin=${closenessOf(fa, 751)} decayed=${closenessOf(fd, 753).toFixed(3)}`,
  );

  const crew = [760, 761].map((id) =>
    adult({ id, name: `عامل${id}`, jobCubeId: 7, jobSlot: 0, jobThemeId: 'bakery' }),
  );
  const bystander = adult({ id: 762, name: 'متفرج', jobCubeId: 8, jobSlot: 0, jobThemeId: 'mill' });
  const res = generateModelMonthlyConversations({
    citizens: [...crew, bystander],
    cubes,
    warehouse: base.warehouse,
    prices: base.prices,
    totalMonths: MONTH,
    eternalRecord: [],
    world: buildWorldSnapshot({ totalMonths: MONTH - 1, citizens: crew, mizanSnapshots: [] }),
  });
  const after = new Map(res.citizens.map((c) => [c.id, c]));
  check(
    'NB-019: a shipped conversation is a talk contact for both speakers',
    res.conversations.length >= 1 &&
      closenessOf(after.get(760)!, 761) > 0 &&
      closenessOf(after.get(761)!, 760) > 0,
    `conversations=${res.conversations.length} closeness=${closenessOf(after.get(760)!, 761).toFixed(3)}`,
  );
  check(
    'NB-019: a citizen who conversed with no one gains no closeness',
    closenessOf(after.get(762)!, 760) === 0 && closenessOf(after.get(762)!, 761) === 0,
  );
}

// ── Snapshot + generator: politeness reads closeness ──────────────

{
  const a = adult({ id: 770, name: 'سامي' });
  const b = adult({ id: 771, name: 'رنا' });
  const snap = speakerSnapshotOf(a, b, sharedFor([a, b]));
  check(
    'NB-019: the snapshot carries closeness + distance + register to the listener',
    snap.closenessToListener === 0 && snap.distanceToListener === 1 && snap.registerToListener === 'plain',
    `c=${snap.closenessToListener} d=${snap.distanceToListener} r=${snap.registerToListener}`,
  );
  let closeA = a;
  for (let i = 0; i < 100; i++) closeA = meetCloseness(closeA, 771, 'talk');
  const closeSnap = speakerSnapshotOf(closeA, b, sharedFor([closeA, b]));
  check(
    'NB-019: a close listener reads colloquial on the snapshot',
    (closeSnap.closenessToListener ?? 0) > 0.6 && closeSnap.registerToListener === 'colloquial',
    `c=${(closeSnap.closenessToListener ?? 0).toFixed(2)} r=${closeSnap.registerToListener}`,
  );
  // The generator's politeness band follows distance, not trust —
  // but distance is formality, not hostility (E6b correction):
  // a distant STRANGER is 'cool' (named, reserved); 'cold'
  // (nameless) needs a hostile bond as well. A close friend is
  // greeted warmly (named) — the same snapshot, only distance
  // and affinity differ.
  const mkSnap = (distance: number, affinity?: number) => ({
    ...snap,
    distanceToListener: distance,
    ...(affinity !== undefined ? { affinityToListener: affinity } : {}),
    traitSteps: { ...snap.traitSteps, sociability: 1 },
  });
  const ctx = { placeLabelAr: 'المخبز', placeKind: 'bakery', timeOfDay: 'morning' as const, month: MONTH };
  const coldOut = generateConversation(mkSnap(0.95, -30), snap, ctx);
  const coolOut = generateConversation(mkSnap(0.95), snap, ctx);
  const closeOut = generateConversation(mkSnap(0.05), snap, ctx);
  check(
    'NB-019: a distant + hostile listener is greeted cold (no name addressed)',
    !coldOut.lines[0].components.includes('addr:listenerName'),
    coldOut.lines[0].components.join(','),
  );
  check(
    'NB-019: a distant stranger (neutral bond) is greeted cool, named — a stranger is not an enemy',
    coolOut.lines[0].components.includes('addr:listenerName'),
    coolOut.lines[0].components.join(','),
  );
  check(
    'NB-019: a close listener is greeted warmly (named)',
    closeOut.lines[0].components.includes('addr:listenerName'),
    closeOut.lines[0].components.join(','),
  );
}

console.log(`\n==== NB-019 CLOSENESS RESULT: ${pass} passed, ${fail} failed ====`);
process.exit(fail > 0 ? 1 : 0);
