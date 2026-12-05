// Noor Al-Shaab — Chain Step 5, NB-028 (E7b): novelty guard by
// fingerprint (NoorBrain Thought.ts think wrapper, commit
// a0c9aee). COPIED fingerprint + retry shape, ADAPTED training
// set + guarded unit + wiring: the source fingerprints its LM's
// training sentences (m.seen) and re-draws up to 20 times with a
// seed per attempt (hashInts(seed, attempt, 61)), else null — the
// 'no stored line' rule enforced by a check, not by intent. Our
// training set is the book: the fingerprints of the two citizens'
// conversationLog OPENINGS (their shared state), so an opening the
// pair ALREADY used is never said again word for word. The
// guarded unit is the OPENING, not every line — the source guards
// its single generated utterance and re-samples the whole of it,
// while our attempt seed moves only line-1 picks (illness/need/job
// variants + wish); lines 2–3 are a deterministic frame no redraw
// can change, so checking them rejects every redraw the moment any
// past conversation shares the frame (proven below: 6 distinct
// draws, all sharing lines 2–3 — the first version of this suite
// caught exactly that). The wrapper is stateless per the ledger
// («غلاف نقي بلا حالة فوق أي مولّد»); cross-pair duplicates are
// NB-023's territory, not this guard's. The book is empty in real
// play (the age-gate finding), so the wrapper always passes on
// attempt 0 live — zero behaviour change until a book exists.
// NB-023's Bloom-filter novelty check is the gate-side sibling;
// this wrapper is the generator-side one — keep both, they are
// complementary.
// Run: bun sandbox-tests/chain5-novelty-guard-test.ts

import { fingerprintLine, redrawNovelConversation } from '../src/game/modelWiring';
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

// ── REFERENCE ORACLE ──────────────────────────────────────────────
// NoorBrain Thought.ts normHash (commit a0c9aee, read 2026-12-05
// from origin/main, tip eaaeec67 — unchanged there), pasted
// VERBATIM here so the test verifies our copy against the source
// itself, not against itself. The source has no self-test file
// for Thought.ts (only the mechanism + its doc comment), so this
// oracle + the failing-first checks below ARE the verification.
const sourceNormHash = (text: string): string => {
  let a = 0x811c9dc5;
  for (const ch of text.replace(/؟/g, ' ؟').split(/\s+/).filter(Boolean).join(' ')) a = Math.imul(a ^ ch.charCodeAt(0), 0x01000193) >>> 0;
  return a.toString(16);
};

// ── The fingerprint (copied FNV-1a + diacritic-strip adaptation) ──

{
  // NOTE: these must be genuinely diacritic-free — «الخبّاز» carries
  // a shadda (U+0651), which the adaptation strips and the source
  // does not, so the shadda'd form belongs to the adaptation check
  // below, not to this exact-match check.
  const samples = [
    'صباح الخير يا سارة',
    'أعمل الخباز وأنا مشغول هذه الأيام',
    'بارك الله فيك، والحمد لله على كل حال',
    'نلتقي هنا في المخبز. أعمل الخباز وأنا فخور به',
  ];
  for (const s of samples) {
    check(
      `NB-028: fingerprint matches the source normHash exactly (diacritic-free): "${s.slice(0, 24)}…"`,
      fingerprintLine(s) === sourceNormHash(s),
      `ours=${fingerprintLine(s)} source=${sourceNormHash(s)}`,
    );
  }
  check('NB-028: the same line fingerprints the same', fingerprintLine('صباح الخير يا سارة') === fingerprintLine('صباح الخير يا سارة'));
  check(
    'NB-028: a different line fingerprints differently',
    fingerprintLine('صباح الخير يا سارة') !== fingerprintLine('مساء الخير يا سارة'),
  );
  check(
    'NB-028: the same spoken line with/without tashkeel fingerprints the same (adaptation)',
    fingerprintLine('مررتُ به بنفسي') === fingerprintLine('مررت به بنفسي'),
    `${fingerprintLine('مررتُ به بنفسي')} vs ${fingerprintLine('مررت به بنفسي')}`,
  );
  check(
    'NB-028: whitespace collapse matches the source (extra spaces are not a new line)',
    fingerprintLine('صباح  الخير   يا سارة') === sourceNormHash('صباح الخير يا سارة'),
  );
}

// ── Hand-built snapshots (the NB-027 medium pair) ────────────────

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
    closenessToListener: 0.9,
    distanceToListener: 0.1,
    registerToListener: 'colloquial',
    illnessNameAr: null,
    jobLabelAr: 'الخبّاز',
    wealth: 100,
    opinionOfKing: 0,
    ...over,
  } as SpeakerSnapshot;
}
const CTX = { placeLabelAr: 'المخبز', placeKind: 'bakery', timeOfDay: 'morning' as const, month: 12 };
const SP = snap({ id: 11, name: 'أحمد النجدي' });
const LI = snap({ id: 12, name: 'سارة الحربي', mood: 0, jobLabelAr: 'الخبّاز' });
const textOf = (o: { lines: readonly { textAr: string }[] }) => o.lines.map((l) => l.textAr).join(' / ');
const fingerprintsOf = (o: { lines: readonly { textAr: string }[] }) =>
  new Set(o.lines.map((l) => fingerprintLine(l.textAr)));

{
  // The draws must actually vary across attempts, or the guard
  // would have nothing to redraw TO. (SOC_WISH 3 variants x job
  // 2 variants — the attempt seed moves both picks.)
  const distinct = new Set<string>();
  for (let a = 0; a < 20; a++) distinct.add(textOf(generateConversation(SP, LI, CTX, a)));
  console.log(`  (draws across 20 attempts: ${distinct.size} distinct)`);
  check('NB-028: the attempt seed produces more than one distinct draw', distinct.size > 1, `${distinct.size}`);
}

{
  // Empty training set => the attempt-0 draw, untouched.
  const direct = generateConversation(SP, LI, CTX);
  const wrapped = redrawNovelConversation(SP, LI, CTX, new Set());
  check(
    'NB-028: an empty training set returns the attempt-0 draw byte-identical',
    wrapped !== null && textOf(wrapped) === textOf(direct) && wrapped.structureSignature === direct.structureSignature,
    wrapped ? textOf(wrapped) : 'null',
  );
  check('NB-028: the empty-set draw reports attempt 0', wrapped?.length?.attempt === 0, JSON.stringify(wrapped?.length));
}

{
  // The attempt-0 draw's OPENING is in the set => a different draw.
  // (Lines 2–3 are the shared frame and stay in the set — the
  // guard watches the opening only; see the header.)
  const draw0 = generateConversation(SP, LI, CTX, 0);
  const wrapped = redrawNovelConversation(SP, LI, CTX, fingerprintsOf(draw0));
  check(
    'NB-028: an opening matching a training sentence is rejected and redrawn (attempt >= 1)',
    wrapped !== null && (wrapped.length?.attempt ?? 0) >= 1,
    wrapped ? `attempt=${wrapped.length?.attempt}` : 'null (all 20 failed?)',
  );
  check(
    'NB-028: the redrawn draw differs from the rejected one',
    wrapped !== null && textOf(wrapped) !== textOf(draw0),
  );
  check(
    'NB-028: the redrawn opening is not in the training set',
    wrapped !== null && !fingerprintsOf(draw0).has(fingerprintLine(wrapped.lines[0].textAr)),
  );
}

{
  // All 20 draws' OPENINGS in the set => null (silence, never a lie).
  const all = new Set<string>();
  for (let a = 0; a < 20; a++) all.add(fingerprintLine(generateConversation(SP, LI, CTX, a).lines[0].textAr));
  const wrapped = redrawNovelConversation(SP, LI, CTX, all);
  check('NB-028: null after 20 failed attempts (all openings stored)', wrapped === null, wrapped ? textOf(wrapped) : 'null');
}

{
  // Determinism: same state + same set => the same draw.
  const draw0 = generateConversation(SP, LI, CTX, 0);
  const set = fingerprintsOf(draw0);
  const first = redrawNovelConversation(SP, LI, CTX, set);
  const second = redrawNovelConversation(SP, LI, CTX, set);
  check(
    'NB-028: determinism holds for the same state + training set',
    first !== null && second !== null && textOf(first) === textOf(second) && first.length?.attempt === second.length?.attempt,
    first && second ? `${first.length?.attempt} vs ${second.length?.attempt}` : 'null',
  );
}

console.log(`\n==== NB-028 NOVELTY GUARD RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
