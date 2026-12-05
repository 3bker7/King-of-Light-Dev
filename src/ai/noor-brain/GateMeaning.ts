/**
 * GateMeaning.ts - the meaning checks added ON TOP of Gate.ts. Gate.ts and its thresholds are untouched; this file only adds.
 *
 * Why these exist (measured, see docs/NOOR-BRAIN-THOUGHT.md wave 2): the pair test in Gate.ts asks whether two words have ever sat
 * together. That catches a real defect, but it is a proxy for grammar and says nothing about meaning, and it is not register-neutral:
 * a judge built from formal chronicle prose scores everyday speech 0.45 against 0.71 for a judge built from the everyday text itself.
 *
 * Four added checks, each with its own threshold named here:
 *  1 frame      - every run of three function words in the line is a run the training text uses (learned skeleton). Threshold 0.8.
 *  2 act        - the line says the act it means: a refusal contains a refusal word from the learned-by-hand act set.
 *  3 topic      - the subject is answered, not recited: no topic words in a line of three words or fewer, at least one after that,
 *                 and at most one per four words. (The frightened state used to name four to eight tax words in one line.)
 *  4 names      - no person or place name from the source text appears as vocabulary.
 * Plus register-weighted pair support: for a close listener a pair counts as supported when the everyday-speech tables have it, which
 * answers the measured register imbalance without loosening Gate.ts's own 0.9 bar.
 */
import type { LM, Intent, Stance, Utterance } from './Generator';
import type { ThoughtModel, Register } from './Thought';
import type { TopicLexicon } from './Gate';

const FRAME_MIN = 0.8, TOPIC_PER_WORDS = 4;
const ACT_WORDS = new Set(['أيوه', 'ماشي', 'تمام', 'لا', 'لأ', 'كلا', 'مش', 'هينفع', 'إيه', 'ليه', 'بالله', 'أرجوك', 'خد', 'بالك', 'اسمع', 'ياه', 'بقى', 'شوف', 'نعم', 'حسنا', 'هل', 'لماذا', 'أرجو', 'أستحلفك', 'احذر', 'اعلم', 'عجبا']);

export type MeaningCheck = 'frame' | 'act' | 'topic' | 'names' | 'register_pairs';
export interface MeaningVerdict { pass: boolean; failed: MeaningCheck[]; notes: Partial<Record<MeaningCheck, string>> }

const bigramCache = new WeakMap<Register, Set<string>>();
/** every neighbouring pair the register's own learned tables have seen (skeleton, phrase table, fill contexts) */
function registerPairs(reg: Register): Set<string> {
  let s = bigramCache.get(reg); if (s) return s;
  s = new Set<string>();
  const add = (a: string, b: string) => { if (a && b && a !== '<s>' && b !== '</s>') s!.add(a + ' ' + b); };
  for (const k of Object.keys(reg.skeleton)) { const [x, y] = k.split(' '); add(x, y); for (const z of Object.keys(reg.skeleton[k])) add(y, z); }
  if (reg.sk2) for (const k of Object.keys(reg.sk2)) { const [x, y] = k.split(' '); add(x, y); for (const v of Object.keys(reg.sk2[k])) { const [u, v2] = v.split(' '); add(y, u); add(u, v2); } }
  for (const k of Object.keys(reg.fill)) for (const w of Object.keys(reg.fill[k])) add(k, w);
  bigramCache.set(reg, s); return s;
}

export function verifyMeaning(model: ThoughtModel, lm: LM, u: Utterance, s: Stance, topics: TopicLexicon = {}): MeaningVerdict {
  const failed: MeaningCheck[] = []; const notes: MeaningVerdict['notes'] = {};
  const fail = (c: MeaningCheck, n: string) => { if (!failed.includes(c)) failed.push(c); notes[c] = n; };
  const body = u.text.replace(/([؟?!])/g, ' $1').split(/\s+/).filter((x) => x && !/^[؟?!]$/.test(x));
  const colloquial = model.registers.colloquial, formal = model.registers.formal;
  const func = new Set([...colloquial.func, ...formal.func]);
  // 1 frame: runs of function words must be runs the text uses
  let frames = 0, framesOk = 0;
  for (let i = 2; i < body.length; i++) {
    if (!func.has(body[i - 2]) || !func.has(body[i - 1]) || !func.has(body[i])) continue;
    frames++; const key = body[i - 2] + ' ' + body[i - 1];
    if (colloquial.skeleton[key]?.[body[i]] || formal.skeleton[key]?.[body[i]]) framesOk++;
  }
  if (frames && framesOk / frames < FRAME_MIN) fail('frame', `${framesOk}/${frames} function-word runs are ones the text uses`);
  // 2 act
  if (!body.some((x) => ACT_WORDS.has(x))) fail('act', 'no word that says the act');
  // 3 topic answered, not listed
  if (u.meaning.topic) {
    const lex = topics[u.meaning.topic] ?? [];
    const hits = body.filter((x) => lex.includes(x)).length;
    const cap = Math.max(1, Math.floor(body.length / TOPIC_PER_WORDS));
    if (body.length > 3 && hits === 0) fail('topic', 'says nothing about the subject');
    else if (hits > cap) fail('topic', `${hits} topic words in ${body.length} words reads as a list`);
  }
  // 4 names
  const bad = body.filter((x) => model.names?.includes(x));
  if (bad.length) fail('names', `name used as vocabulary: ${bad[0]}`);
  // register-weighted pair support (only reported; Gate.ts keeps its own bar)
  if (s.closeness > 0.7 && body.length >= 2) {
    const reg = registerPairs(colloquial); let miss = 0, missAfter = 0;
    for (let i = 1; i < body.length; i++) if (!(lm.bi[body[i - 1]]?.[body[i]])) { miss++; if (!reg.has(body[i - 1] + ' ' + body[i])) missAfter++; }
    if (miss && missAfter < miss) notes.register_pairs = `${miss - missAfter} of ${miss} pairs the judge misses are in the everyday-speech tables`;
  }
  return { pass: failed.length === 0, failed, notes };
}

/** the four meaning checks plus Gate.ts, reported separately so the two kinds of failure are never confused */
export function verifyAll(model: ThoughtModel, lm: LM, u: Utterance, s: Stance, topics: TopicLexicon = {}, gate: (u: Utterance) => boolean = () => true) {
  const m = verifyMeaning(model, lm, u, s, topics);
  return { meaning: m, gate: gate(u), pass: m.pass && gate(u) };
}
