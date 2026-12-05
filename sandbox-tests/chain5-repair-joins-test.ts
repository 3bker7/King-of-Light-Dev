// Noor Al-Shaab — Chain Step 5, NB-039 (E11): repair joins
// (NoorBrain Thought.ts repairJoins + nextWords, commit 7f9ffd3).
// COPIED repair shape, ADAPTED evidence tables (see below).
// The source: a content word followed by a small word the corpus
// NEVER put after it (no fill/fillR/frame evidence) — the small
// word is replaced by a small word the corpus DOES put after that
// content word (inverse table from fillR, cached); the content
// word — and with it the topic — is NEVER touched. The law:
// "content is fixed, grammar moves."
//
// ADAPTATION (declared, recorded): the source's tables (fill,
// fillR, skeleton) are learned from its LM corpus; ours do not
// exist. Our evidence is the NB-022 harvest — the 231 adjacent
// template pairs + the single frame triple — DERIVED from it at
// module load (one source of truth, no duplicated table):
//   fill[a]   = words attested directly after a
//   fillR[b]  = words attested directly before b
//   next[a]   = fill[a] restricted to function words
//   skeleton  = the attested frame triples ('من هنا في')
// The source picks the replacement by rng-weighted count; we have
// no counts (the harvest is a set), so the pick is deterministic:
// the FIRST attested follower in harvest order. Our pipeline is
// deterministic everywhere — no rng here.
// The evidence covers WITHIN-literal pairs only. The generator's
// chunk seams mostly join content to content (skipped: the repair
// only fires on content + FUNCTION word) or use tokens outside
// the function set ('وأنت', 'وأنا' are NOT function words in the
// NB-022 set — only 'أنت'/'أنا' are). The sweep below MEASURES
// whether any generated line changes; if a seam ever proves bad,
// the evidence — not the repair — is what must grow.
// Where: inside redrawNovelConversation (the NB-028 wrapper),
// repairing each attempt's draw BEFORE the fingerprint — the
// source's order (repairs run inside thinkOnce, think() checks
// the FINISHED line). The NB-028 suite re-verifies the wrapper
// after this wiring.
// Run: bun sandbox-tests/chain5-repair-joins-test.ts

import { repairJoinsLine } from '../src/game/modelWiring';
import { generateConversation } from '../src/game/localModel/conversationGen';
import type { SpeakerSnapshot } from '../src/game/localModel/snapshots';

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

{
  // 1. A bad join is fixed by moving the small word only.
  // ('تعافيتُ','إلى') is unattested — fill['تعافيتُ'] = ['من']
  // only — so 'إلى' becomes 'من'; 'تعافيتُ' never moves.
  const out = repairJoinsLine(['تعافيتُ', 'إلى', 'البيت']);
  check(
    'NB-039: a bad join is fixed by moving the small word only',
    out.join(' ') === 'تعافيتُ من البيت',
    out.join(' '),
  );
  check(
    'NB-039: the content word and the topic survive untouched',
    out[0] === 'تعافيتُ' && out[2] === 'البيت',
  );
}

{
  // 2. A good join passes unchanged.
  const line = ['تعافيتُ', 'من', 'مرضي'];
  check(
    'NB-039: a good join passes unchanged',
    repairJoinsLine(line).join(' ') === 'تعافيتُ من مرضي',
  );
  const line2 = ['حصلتُ', 'على', 'سكن'];
  check(
    'NB-039: a good join passes unchanged (2)',
    repairJoinsLine(line2).join(' ') === 'حصلتُ على سكن',
  );
  const line3 = ['من', 'هنا', 'في', 'المخبز'];
  check(
    'NB-039: a function word followed by a function word is not a join (skipped)',
    repairJoinsLine(line3).join(' ') === 'من هنا في المخبز',
  );
}

{
  // 3. No attested alternative => no change (the source leaves it:
  // "only done where the learned evidence names an alternative").
  // ('عملًا','في') is unattested and 'عملًا' has NO function-word
  // follower in the corpus, so the line stands as written.
  const line = ['وجدتُ', 'عملًا', 'في', 'البيت'];
  check(
    'NB-039: with no attested alternative the line is left alone',
    repairJoinsLine(line).join(' ') === 'وجدتُ عملًا في البيت',
  );
  // Trailing punctuation rides with the replaced word.
  const punct = repairJoinsLine(['تعافيتُ', 'إلى', 'البيت.']);
  check(
    'NB-039: trailing punctuation rides with the replaced word',
    punct.join(' ') === 'تعافيتُ من البيت.',
    punct.join(' '),
  );
}

{
  // 4. Purity: the input array is never mutated.
  const line = ['تعافيتُ', 'إلى', 'البيت'];
  const before = line.join(' ');
  repairJoinsLine(line);
  check('NB-039: the input words are never mutated', line.join(' ') === before);
}

// ── Generator sweep: the repair changes nothing the generator
// produces (all seven topic kinds x bands). If a seam ever
// proves bad, the EVIDENCE must grow — not the repair.
function snap(over: Partial<SpeakerSnapshot> & { id: number; name: string }): SpeakerSnapshot {
  return {
    gender: 'm',
    traitSteps: { sociability: 1, generosity: 0, ambition: 0, honesty: 1, piety: 0 } as SpeakerSnapshot['traitSteps'],
    mood: 0,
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
  let changed = 0;
  let total = 0;
  for (const [name, sp] of cases) {
    const out = generateConversation(sp, LI, CTX);
    for (const line of out.lines) {
      total++;
      const words = line.textAr.split(/\s+/).filter(Boolean);
      const repaired = repairJoinsLine(words);
      if (repaired.join(' ') !== words.join(' ')) {
        changed++;
        console.log(`  (changed ${name}: "${line.textAr}" -> "${repaired.join(' ')}")`);
      }
    }
  }
  console.log(`  (sweep: ${total} generated lines, ${changed} changed by the repair)`);
  check('NB-039 sweep: the repair changes nothing the generator produces', changed === 0, `${changed}/${total} changed`);
}

console.log(`\n==== NB-039 REPAIR JOINS RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
