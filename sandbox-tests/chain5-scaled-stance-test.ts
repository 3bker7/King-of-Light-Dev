// Noor Al-Shaab — Chain Step 5, NB-034 (E9): disposition-scaled
// stance (NoorBrain Self.ts stanceFor, commit eaaeec6). COPIED
// transform, ADAPTED base stance + fear-of-listener (see below).
// The source's transform, verbatim:
//   urgency = base.urgency x (1 - 0.35 x patience) x (1 + 0.3 x anger)
//   fear    = base.fear x (0.5 + fear) x (0.6 + 0.8 x fright)
//   need    = base.need x (0.7 + 0.5 x loyalty)
//   closeness, rank pass through untouched (so the NB-019/NB-027
//   length and register rules stay valid).
// fright = Morals.fearOf(base.rank, listenerStanding, trust)
//   = powerDistance x listenerStanding x (1 - 0.5 x u01(trust)),
//   copied with TRUST_RELIEF 0.5 and u01(v) = (v+1)/2.
//
// ADAPTATIONS (declared, recorded):
// - Base stance (our snapshot has no stance object): urgency and
//   need are BOTH the top need level / 100 — the want is the same
//   number, scaled differently (urgency = haste, need = want;
//   NB-027 derived urgency the same way). Base FEAR is the
//   listener's frighteningness itself — fearOf(rank,
//   listenerStanding, trust): in their system the situation (a
//   petition) has a fear apart from the listener; in ours the
//   situation IS the listener (a casual conversation has no other
//   fear source), so the two collapse honestly into one (base fear
//   IS fright, computed once).
// - Rank is the source's Stance.rank: "how senior the listener is
//   to him" (Generator.ts) — a RELATIVE seniority,
//   clamp01(listenerStanding - speakerStanding), NOT the speaker's
//   own standing. (An unemployed man before an investor: 1.0; two
//   investors: 0.) It is the value stanceFor passes into fearOf's
//   power-distance slot, exactly as the source does.
// - Trust is our affinity score / 100 (-100..100 -> -1..1).
// - Standings are our standingOf (CLASS_RANK / 4).
// - The scaled urgency is the wired output: speakerSnapshotOf
//   carries speechStance on the snapshot and conversationUrgencyOf
//   prefers it, so NB-027's length budget reads the scaled haste.
//   Scaled fear and need are CARRIED on the snapshot (tested at
//   the transform level) for the next consumer — like closeness
//   was carried in E6 before E7 wired it. No generator change
//   beyond the urgency preference.
// Their measured numbers (a fearful man 0.22 before the master
// vs 0.08 for the bold; 0.18 before an inferior) are THEIRS, with
// their base fear — ours differ (different base); the suite
// asserts the ORDERINGS, never their numbers.
// Run: bun sandbox-tests/chain5-scaled-stance-test.ts

import { dispositionsOf, fearOf, stanceFor } from '../src/game/localModel/adapters';
import { conversationUrgencyOf, generateConversation } from '../src/game/localModel/conversationGen';
import { speakerSnapshotOf, standingOf } from '../src/game/modelWiring';
import { createFreshGameState } from '../src/game/gameState';
import type { Dispositions, SpeakerSnapshot, SpeechStance } from '../src/game/localModel/snapshots';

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
const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);

const FEARFUL: Dispositions = { fear: 0.9, greed: 0.5, loyalty: 0.5, pride: 0.5, patience: 0.5, anger: 0.1 };
const BOLD: Dispositions = { fear: 0.1, greed: 0.5, loyalty: 0.5, pride: 0.5, patience: 0.5, anger: 0.1 };
const PATIENT: Dispositions = { fear: 0.5, greed: 0.5, loyalty: 0.5, pride: 0.5, patience: 0.9, anger: 0.1 };
const IMPATIENT: Dispositions = { fear: 0.5, greed: 0.5, loyalty: 0.5, pride: 0.5, patience: 0.1, anger: 0.1 };
const BASE: SpeechStance = { urgency: 0.9, fear: 0.5, need: 0.8, closeness: 0.4, rank: 0.25 };

{
  // 1. The transform, exactly — recomputed from the copied formulas.
  // fright = fearOf(BASE.rank, 1.0, 0): BASE.rank (0.25) is the
  // listener's seniority to the speaker, in fearOf's power slot.
  const out = stanceFor(FEARFUL, BASE, 1.0, 0);
  const fright = fearOf(BASE.rank, 1.0, 0);
  const expU = clamp01(0.9 * (1 - 0.35 * 0.5) * (1 + 0.3 * 0.1));
  const expF = clamp01(0.5 * (0.5 + 0.9) * (0.6 + 0.8 * fright));
  const expN = clamp01(0.8 * (0.7 + 0.5 * 0.5));
  check('NB-034: the transform reproduces exactly', Math.abs(out.urgency - expU) < 1e-12 && Math.abs(out.fear - expF) < 1e-12 && Math.abs(out.need - expN) < 1e-12, `got ${JSON.stringify(out)}`);
  check('NB-034: closeness and rank pass through untouched', out.closeness === 0.4 && out.rank === 0.25);
}

{
  // 2. Fear: the same fearful man before a superior vs an inferior.
  const superior = stanceFor(FEARFUL, BASE, 1.0, 0);
  const inferior = stanceFor(FEARFUL, BASE, 0.0, 0);
  check(
    'NB-034: a fearful speaker is measurably more fearful before a superior than before an inferior',
    superior.fear > inferior.fear,
    `superior=${superior.fear.toFixed(3)} inferior=${inferior.fear.toFixed(3)}`,
  );
  const bold = stanceFor(BOLD, BASE, 1.0, 0);
  check(
    'NB-034: a fearful man is more fearful before the master than a bold man',
    superior.fear > bold.fear,
    `fearful=${superior.fear.toFixed(3)} bold=${bold.fear.toFixed(3)}`,
  );
  const trusted = stanceFor(FEARFUL, BASE, 1.0, 1);
  check('NB-034: full trust eases the fear (trust relief)', trusted.fear < superior.fear, `trusted=${trusted.fear.toFixed(3)}`);
}

{
  // 3. Haste: patience calms, anger sharpens.
  const patient = stanceFor(PATIENT, BASE, 0.5, 0);
  const impatient = stanceFor(IMPATIENT, BASE, 0.5, 0);
  check('NB-034: a patient speaker is less hurried than an impatient one', patient.urgency < impatient.urgency, `patient=${patient.urgency.toFixed(3)} impatient=${impatient.urgency.toFixed(3)}`);
  const angry: Dispositions = { ...PATIENT, anger: 0.9, patience: 0.5 };
  const calm: Dispositions = { ...PATIENT, anger: 0.1, patience: 0.5 };
  check('NB-034: anger sharpens the hurry', stanceFor(angry, BASE, 0.5, 0).urgency > stanceFor(calm, BASE, 0.5, 0).urgency);
  const loyal: Dispositions = { ...PATIENT, loyalty: 0.9 };
  const disloyal: Dispositions = { ...PATIENT, loyalty: 0.1 };
  check('NB-034: loyalty lifts the stated need', stanceFor(loyal, BASE, 0.5, 0).need > stanceFor(disloyal, BASE, 0.5, 0).need);
}

{
  // 4. fearOf itself: standing 0 => no fear; trust 1 halves it.
  check('NB-034: fearOf is 0 before a nobody (standing 0)', fearOf(1, 0, 0) === 0);
  check('NB-034: fearOf is 0 when there is no power distance', fearOf(0, 1, 0) === 0);
  check('NB-034: full trust halves the fear of consequence', Math.abs(fearOf(1, 1, 1) - fearOf(1, 1, -1) / 2) < 1e-12, `${fearOf(1, 1, 1)} vs ${fearOf(1, 1, -1)}`);
  check('NB-034: fearOf stays 0..1', fearOf(1, 1, -1) <= 1 && fearOf(2, 1, -1) === 1);
}

{
  // 5. The wiring: the scaled urgency reaches the length budget.
  // Mood flat (no feel clause): the non-chat floor must leave room
  // for the wish+question at the calm target, or both arms ship
  // identical text and the check proves nothing.
  const snap = (urgency: number): SpeakerSnapshot => ({
    id: 11, name: 'أحمد النجدي', gender: 'm',
    traitSteps: { sociability: 1, generosity: 0, ambition: 0, honesty: 1, piety: 0 } as SpeakerSnapshot['traitSteps'],
    mood: 0, needs: [{ key: 'food', level: 90 }], memories: [], priors: [], opinions: [],
    affinityToListener: 0, closenessToListener: 0.9, distanceToListener: 0.1, registerToListener: 'colloquial',
    illnessNameAr: null, jobLabelAr: 'الخبّاز', wealth: 100, opinionOfKing: 0,
    speechStance: { urgency, fear: 0.2, need: 0.9, closeness: 0.9, rank: 0.25 },
  } as SpeakerSnapshot);
  const li = snap(0);
  check(
    'NB-034: conversationUrgencyOf prefers the scaled stance over the needs derivation',
    conversationUrgencyOf(snap(0.1)) === 0.1 && conversationUrgencyOf({ ...snap(0.1), speechStance: undefined }) === 0.9,
  );
  const CTX = { placeLabelAr: 'المخبز', placeKind: 'bakery', timeOfDay: 'morning' as const, month: 12 };
  const wordsOf = (o: { lines: readonly { textAr: string }[] }) =>
    o.lines.reduce((n, l) => n + l.textAr.split(/\s+/).filter(Boolean).length, 0);
  const calmTalk = generateConversation(snap(0.1), li, CTX);
  const hurriedTalk = generateConversation(snap(0.9), li, CTX);
  check(
    'NB-034: the scaled urgency moves the length budget (calm speaks longer than hurried)',
    wordsOf(calmTalk) > wordsOf(hurriedTalk),
    `calm=${wordsOf(calmTalk)} hurried=${wordsOf(hurriedTalk)}`,
  );
}

{
  // 6. Live: speakerSnapshotOf carries the scaled stance, and it
  // equals the transform recomputed from the citizen's own state.
  const state = createFreshGameState(1_700_000_000_000, 4242, undefined, true);
  const shared = { citizens: state.citizens, cubes: state.cubes, totalMonths: state.totalMonths, eternalRecord: state.eternalRecord };
  const a = state.citizens[0];
  const b = state.citizens[1];
  const snapA = speakerSnapshotOf(a, b, shared);
  check('NB-034 live: the snapshot carries a speech stance', snapA.speechStance !== undefined, JSON.stringify(snapA.speechStance));
  if (snapA.speechStance) {
    const d = dispositionsOf(snapA.traitSteps, a.id, 0);
    const needLevel = snapA.needs.length ? Math.max(...snapA.needs.map((x) => x.level)) / 100 : 0;
    const rank = clamp01(standingOf(b) - standingOf(a));
    const base: SpeechStance = {
      urgency: needLevel, fear: fearOf(rank, standingOf(b), (snapA.affinityToListener ?? 0) / 100),
      need: needLevel, closeness: snapA.closenessToListener ?? 0, rank,
    };
    const expected = stanceFor(d, base, standingOf(b), (snapA.affinityToListener ?? 0) / 100);
    const got = snapA.speechStance;
    check(
      'NB-034 live: the carried stance equals the transform of the citizen\u2019s own state',
      Math.abs(got.urgency - expected.urgency) < 1e-12 && Math.abs(got.fear - expected.fear) < 1e-12 &&
        Math.abs(got.need - expected.need) < 1e-12 && got.closeness === expected.closeness && got.rank === expected.rank,
      `got ${JSON.stringify(got)} expected ${JSON.stringify(expected)}`,
    );
  }
}

console.log(`\n==== NB-034 SCALED STANCE RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
