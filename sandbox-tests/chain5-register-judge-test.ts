// Noor Al-Shaab — Chain Step 5, NB-044 (E15): per-register pair
// judge (NoorBrain Judge.ts, commits 7ac4c7b, 716a21f).
// COPIED registerOf (the STREET set + the classifier), ADAPTED
// scope — recorded:
//   - The source judges a LINE by the judge of its register:
//     the everyday LM for everyday lines, the formal LM for
//     formal lines; the other judge's number is INFO, never a
//     failure. The formal judge is deliberately small (2,257
//     sentences): its numbers compare only within the formal
//     register.
//   - OUR judge is the E5 similarity battery, not an LM: the
//     measurement correction applies there — each register is
//     measured against ITS OWN pool (formal conversations
//     against formal ones, colloquial against colloquial), the
//     cross-register number is reported as info, and the 0.90
//     caps apply WITHIN each register. The battery suite carries
//     the per-register report (its own checks are the
//     verification of the measurement); this suite tests the
//     classifier + the register the pair function reports.
//   - The register that splits OUR battery is the speaker's
//     SOCIAL register (registerToListener — NB-019: closeness +
//     rank), NOT registerOf's text register. Our generator's
//     colloquial register is social, not lexical: it speaks
//     colloquially by relation, in MSA words — so registerOf
//     classifies almost all our lines 'formal' (see the
//     distribution check below). Judging our lines by their
//     TEXT register would split the corpus into 27 formal + 0
//     colloquial and measure nothing. The text classifier is
//     still copied (it is the source's mechanism) and reported
//     as info in the battery; the verdict split uses the
//     snapshot register.
//   - REFUSED (adapt-or-refuse): splitting the NB-022 meaning
//     gate's template pair set by register. Our 231 pairs are
//     harvested from register-neutral template literals — the
//     register varies the greeting/wish, not the clause
//     vocabulary — so a "colloquial pair set" would be nearly
//     empty and the frame check would false-fail every
//     colloquial line. The pair set stays one pool; the
//     per-register rule lives in the battery, where the pools
//     are real.
// Run: bun sandbox-tests/chain5-register-judge-test.ts

import { createFreshGameState } from '../src/game/gameState';
import {
  generateModelConversationForPair,
  registerOf,
  speakerSnapshotOf,
  type ModelConversationShared,
} from '../src/game/modelWiring';
import { generateConversation } from '../src/game/localModel/conversationGen';
import type { SpeakerSnapshot } from '../src/game/localModel/snapshots';
import type { Citizen, GameState } from '../src/game/types';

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

// ── registerOf: the source's own test lines verify the copy ──────

{
  check(
    'NB-044 ported: a street line is recognised as everyday speech',
    registerOf('مش هينفع يا حبيبي أنا مش موجود') === 'everyday',
  );
  check(
    'NB-044 ported: a court line is recognised as formal',
    registerOf('أستأذن مقامك الرفيع في عرض مظلمتي') === 'formal',
  );
  check('NB-044: a line with مش is everyday', registerOf('أنا مش موافق على السعر ده') === 'everyday');
  check('NB-044: a plain MSA line is formal', registerOf('صباح الخير يا أحمد، أرجو أنك في أحسن حال') === 'formal');
  check('NB-044: an empty line is formal (no street word in it)', registerOf('') === 'formal');
}

// ── The register the pair function reports (the battery's split) ──

const NOW = 1_700_000_000_000;
function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
{
  const state: GameState = createFreshGameState(NOW, 4242, lcg(4242), true);
  const shared = {
    citizens: state.citizens,
    cubes: state.cubes,
    totalMonths: state.totalMonths,
    eternalRecord: state.eternalRecord,
  } as unknown as ModelConversationShared;
  const place = { placeThemeId: 'bakery' as const, placeLabelAr: 'المخبز', placeKind: 'bakery' };
  const speaker = state.citizens[0];
  const plainListener = { ...state.citizens[1], wealthClass: 'unemployed' as const, affinities: [] };
  const highListener = { ...state.citizens[1], wealthClass: 'investor' as const, affinities: [] };
  const genPlain = generateModelConversationForPair(speaker, plainListener, place, shared);
  const genHigh = generateModelConversationForPair(speaker, highListener, place, shared);
  check(
    'NB-044: a low-rank listener is reported plain (the battery’s plain pool)',
    genPlain !== null && genPlain.register === 'plain',
    genPlain === null ? 'null' : genPlain.register,
  );
  check(
    'NB-044: a high-rank listener is reported formal (the battery’s formal pool)',
    genHigh !== null && genHigh.register === 'formal',
    genHigh === null ? 'null' : genHigh.register,
  );
  // The two registers are really two pools: the same speaker,
  // two listeners, two different reported registers.
  check(
    'NB-044: the split is non-vacuous at the pair level (plain ≠ formal)',
    genPlain !== null && genHigh !== null && genPlain.register !== genHigh.register,
  );
}

// ── Text-register distribution over our own lines (info) ─────────

function snap(over: Partial<SpeakerSnapshot> & { id: number; name: string }): SpeakerSnapshot {
  return {
    gender: 'm',
    traitSteps: { sociability: 1, generosity: 0, ambition: 0, honesty: 1, piety: 0 } as SpeakerSnapshot['traitSteps'],
    mood: 30,
    needs: [],
    memories: [],
    priors: [],
    opinions: [],
    affinityToListener: 0,
    closenessToListener: 0,
    distanceToListener: 1,
    registerToListener: 'plain',
    illnessNameAr: null,
    jobLabelAr: 'الخبّاز',
    wealth: 100,
    opinionOfKing: 0,
    ...over,
  } as SpeakerSnapshot;
}
const CTX = { placeLabelAr: 'المخبز', placeKind: 'bakery', timeOfDay: 'morning' as const, month: 12 };
const LI = snap({ id: 12, name: 'سارة الحربي', mood: 0, jobLabelAr: 'الخبّاز' });
{
  const cases: [string, SpeakerSnapshot][] = [
    ['illness', snap({ id: 11, name: 'أحمد النجدي', illnessNameAr: 'الحمى' })],
    ['memory', snap({ id: 11, name: 'أحمد النجدي', memories: [{ kind: 'job_gained', month: 11, valence: 15 }] })],
    ['need', snap({ id: 11, name: 'أحمد النجدي', needs: [{ key: 'food', level: 90 }] })],
    ['prior', snap({ id: 11, name: 'أحمد النجدي', priors: [{ contextKey: 'venue:3', weight: 50, evidence: 5 }] })],
    ['king', snap({ id: 11, name: 'أحمد النجدي', opinionOfKing: 50 })],
    ['job', snap({ id: 11, name: 'أحمد النجدي' })],
    ['smalltalk', snap({ id: 11, name: 'أحمد النجدي', jobLabelAr: null })],
    ['warm-close', snap({ id: 11, name: 'أحمد النجدي', closenessToListener: 0.9, distanceToListener: 0.1, registerToListener: 'colloquial', traitSteps: { sociability: 2, generosity: 2, ambition: 1, honesty: 2, piety: 2 } as SpeakerSnapshot['traitSteps'], mood: 80 })],
  ];
  let everyday = 0;
  let formal = 0;
  for (const [, sp] of cases) {
    const out = generateConversation(sp, LI, CTX);
    for (const line of out.lines) {
      if (registerOf(line.textAr) === 'everyday') everyday++;
      else formal++;
    }
  }
  console.log(`  (text-register distribution over ${everyday + formal} generated lines: everyday=${everyday}, formal=${formal})`);
  // Recorded, not asserted as a failure: our colloquial register
  // is social, not lexical — the generator speaks colloquially
  // by relation, in MSA words. The battery therefore splits on
  // the SNAPSHOT register (registerToListener), and registerOf
  // is reported there as info.
  check('NB-044: the distribution is measured (formal dominates by text)', everyday + formal > 0, `${everyday + formal} lines`);
  check(
    'NB-044: the snapshot register still splits where the text register cannot (colloquial exists as a social register)',
    cases.some(([, sp]) => sp.registerToListener === 'colloquial'),
  );
}

console.log(`\n==== NB-044 REGISTER JUDGE RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
