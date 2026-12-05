/**
 * gateCopy — the copy/relevance completion of the speech
 * gate family (NoorBrain link study S8: NB-023 onto NB-013,
 * 2026-12-05).
 *
 * Source: NoorBrain Gate.ts copiesARun + the relevance rule
 * (commits 7a1ea87, b71ef3a), copied:
 *  1. NOVELTY BY RUN: a line fails when any SIX-WORD run of
 *     it occurs in the training corpus. Membership is a
 *     Bloom filter (three FNV-1a hashes, seeds 0/7919/104729
 *     — his exact construction): a tiny chance of a false
 *     alarm, NEVER a miss. Short lines (< 6 body words)
 *     cannot copy a run and never fail this check.
 *  2. THIN RELEVANCE: a long line (≥ 6 body words) carrying
 *     fewer than TWO DISTINCT topic words fails — one topic
 *     word in a long line is decoration, not an answer.
 *
 * The verdict is ADDITIVE to the NB-013 gate exactly as
 * NB-022's meaning verdict is: computed by the caller (who
 * owns the corpus and the topic lexicon), passed in, and its
 * failures are prefixed 'copy:' so the families are never
 * confused. The corpus is the caller's: build the filter
 * from the lines the generator was built from; a caller with
 * no corpus passes no verdict and the gate runs without
 * this family (the same absence law as NB-022's meaning).
 *
 * MEASURED REFUSAL (S8, 2026-12-05 — the study's own
 * addition: false-positive rate on our real lines BEFORE
 * acceptance). NB-023 is REFUSED as a live gate failure on
 * BOTH halves, on measured structural evidence:
 *  - NOVELTY-RUN: built from one batch of real generated
 *    lines and measured on a disjoint batch, it flagged 50%
 *    (24/48). Our generator assembles lines from templates,
 *    so generated lines share six-word runs BY CONSTRUCTION;
 *    the check cannot distinguish copying from template
 *    assembly. His premise (an LM regurgitating a separate
 *    training text) does not exist in our architecture.
 *  - THIN RELEVANCE: measured on real line-1s against the
 *    meaning gate's topic lexicon, it flagged 100% (24/24).
 *    Our topic lexicons are SINGLE LABELS (['العمل']) — the
 *    rule needs ≥ 2 DISTINCT topic words from a multi-word
 *    vocabulary; with a one-word lexicon it is unsatisfiable
 *    by construction. (The line-1-only reading — the topic
 *    lives in line 1 per NB-022's law — was applied first;
 *    it does not rescue the rule.)
 * Our novelty/relevance protection stays what it already
 * was: NB-028 (sentence-hash guard on book openings), the
 * NB-013 gate, and NB-022's meaning checks (which DO judge
 * the topic, by traced facts rather than word counts). The
 * Bloom mechanism is kept, unit-verified (never-miss
 * proven), for any future LM-based generator or real
 * multi-word lexicon: buildBloom6/copiesARun/copyGateVerdict
 * are exported, and the gate accepts an optional copy
 * verdict — but no live caller supplies one, and none may
 * until the refusal's evidence stops reproducing.
 */

/** His tokenizer (Gate.ts verify): ؟?! become separate
 *  tokens; the body is everything that is not pure
 *  punctuation. */
export function gateTokens(text: string): string[] {
  return text
    .replace(/([؟?!])/g, ' $1')
    .split(/\s+/)
    .filter(Boolean)
    .filter((x) => !/^[؟?!]$/.test(x));
}

function fnv(s: string, seed: number): number {
  let a = (0x811c9dc5 ^ seed) >>> 0;
  for (let i = 0; i < s.length; i++) {
    a = Math.imul(a ^ s.charCodeAt(i), 0x01000193) >>> 0;
  }
  return a;
}

const HASH_SEEDS = [0, 7919, 104729] as const;
export const RUN_WORDS = 6;

/** Build the Bloom filter over every six-word run of the
 *  corpus lines. Sized at 16 bits per run, minimum 8192
 *  bits, rounded up to whole bytes. */
export function buildBloom6(corpusLines: readonly string[]): Uint8Array {
  const runs: string[] = [];
  for (const line of corpusLines) {
    const body = gateTokens(line);
    for (let i = 0; i + RUN_WORDS <= body.length; i++) {
      runs.push(body.slice(i, i + RUN_WORDS).join(' '));
    }
  }
  const bits = Math.max(8192, runs.length * 16);
  const bytes = new Uint8Array(Math.ceil(bits / 8));
  const B = bytes.length * 8;
  for (const g of runs) {
    for (const sd of HASH_SEEDS) {
      const b = fnv(g, sd) % B;
      bytes[b >> 3] |= 1 << (b & 7);
    }
  }
  return bytes;
}

/** Does the line contain a six-word run that occurs in the
 *  corpus? (Bloom filter: a tiny chance of a false alarm,
 *  never a miss — Gate.ts copiesARun, copied.) */
export function copiesARun(line: string, bits: Uint8Array): boolean {
  const body = gateTokens(line);
  if (body.length < RUN_WORDS) return false;
  const B = bits.length * 8;
  for (let i = 0; i + RUN_WORDS <= body.length; i++) {
    const g = body.slice(i, i + RUN_WORDS).join(' ');
    if (HASH_SEEDS.every((sd) => {
      const b = fnv(g, sd) % B;
      return (bits[b >> 3] >> (b & 7)) & 1;
    })) return true;
  }
  return false;
}

export interface CopyGateVerdict {
  ok: boolean;
  failures: string[];
}

/**
 * The NB-023 verdict over one conversation's lines.
 * `topicWords` is the caller's lexicon for the conversation's
 * topic (the same lexicon the meaning gate reads); absent →
 * the relevance half cannot judge and stays silent (NB-050:
 * a missing cause leaves nothing), the novelty half still
 * runs when a filter is supplied.
 */
export function copyGateVerdict(
  lines: readonly string[],
  bits: Uint8Array | null,
  topicWords?: readonly string[],
): CopyGateVerdict {
  const failures: string[] = [];
  if (bits) {
    for (const line of lines) {
      if (copiesARun(line, bits)) {
        failures.push('copy:novelty-run');
        break;
      }
    }
  }
  if (topicWords) {
    const lex = new Set(topicWords);
    // line 1 only — the topic lives there (see header)
    const line = lines[0];
    if (line !== undefined) {
      const body = gateTokens(line);
      if (body.length >= RUN_WORDS) {
        const distinct = new Set(body.filter((x) => lex.has(x)));
        if (distinct.size < 2) failures.push('copy:relevance-thin');
      }
    }
  }
  return { ok: failures.length === 0, failures };
}
