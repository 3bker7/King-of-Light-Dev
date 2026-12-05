/**
 * Gate.ts - checks every generated line before it can reach the game. A line failing any check is not shown.
 *
 * Six checks, each measured, none a vibe. Thresholds are fixed here and are NOT to be loosened to raise the pass rate.
 *  1 completeness: the line ends on a word that real training sentences end on, begins with a word they begin with,
 *    and a one-word line is a word real sentences consist of alone. (Measured from the model's own counts.)
 *  2 register: Egyptian colloquial marker words present, formal-Arabic marker words absent. (The two lists are AUTHORED, a native
 *    speaker should correct them; there is no formal-Arabic text in the training data to learn the contrast from.)
 *  3 relevance: if the line carries a topic it must contain a word tied to that topic. The tie has to be learned from text labelled
 *    by topic. No such data exists yet, so with a topic and no lexicon this check fails closed: it will not claim relevance it cannot measure.
 *  4 state fit: length consistent with the state (a hurried man not long, a frightened or needy man not curt).
 *  5 coherence: no repeated neighbours, no word used three times, and nearly every neighbouring pair and triple was seen in real text.
 *  6 novelty: not a training sentence.
 */
import type { LM, Intent, Stance, Utterance } from './Generator';
import { speak, seenSet } from './Generator';

const COLLOQUIAL = new Set('مش ده دي دا ايه إيه ازاي إزاي كده كدا عايز عاوز بقى بقا اللي اللى الي دلوقتي لسه فين ليه امتى بتاع اهو أهو خالص قوي اوي يلا خلاص برضه برده كمان مفيش فيه عشان علشان بس ماشي طيب يعني'.split(' '));
const FORMAL = new Set('ذلك هذا هذه التي الذي الذين لقد سوف لن لم إن أن حيث كما أيضا إذ إلا لكن غير نحو لدى بينما'.split(' '));
const CLOSE = 0.7; // authored: closeness above which colloquial is required
export const THRESHOLDS = { endSeen: 1, bigramSeen: 0.9, trigramSeen: 0.3, maxRepeat: 2 };

export type CheckName = 'completeness' | 'register' | 'relevance' | 'state_fit' | 'coherence' | 'novelty';
export interface Verdict { pass: boolean; failed: CheckName[]; notes: Partial<Record<CheckName, string>> }
export type TopicLexicon = Record<string, string[]>;

function hash(s: string): string { let a = 0x811c9dc5; for (let i = 0; i < s.length; i++) a = Math.imul(a ^ s.charCodeAt(i), 0x01000193) >>> 0; return a.toString(16); }

const blooms = new WeakMap<LM, Uint8Array>();
function fnv(s: string, seed: number): number { let a = (0x811c9dc5 ^ seed) >>> 0; for (let i = 0; i < s.length; i++) a = Math.imul(a ^ s.charCodeAt(i), 0x01000193) >>> 0; return a; }
/** Does the line contain a six-word run that occurs in the training text? (Bloom filter: a tiny chance of a false alarm, never a miss.) */
function copiesARun(lm: LM, body: string[]): boolean {
  if (!lm.bloom6 || body.length < 6) return false;
  let bits = blooms.get(lm); if (!bits) { const bin = atob(lm.bloom6); bits = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) bits[i] = bin.charCodeAt(i); blooms.set(lm, bits); }
  const B = bits.length * 8;
  for (let i = 0; i + 6 <= body.length; i++) { const g = body.slice(i, i + 6).join(' '); if ([0, 7919, 104729].every((sd) => { const b = fnv(g, sd) % B; return (bits![b >> 3] >> (b & 7)) & 1; })) return true; }
  return false;
}

export function verify(lm: LM, u: Utterance, s: Stance, topics: TopicLexicon = {}): Verdict {
  const w = u.text.replace(/([؟?!])/g, ' $1').split(/\s+/).filter(Boolean);
  const body = w.filter((x) => !/^[؟?!]$/.test(x));
  const failed: CheckName[] = []; const notes: Verdict['notes'] = {};
  const fail = (c: CheckName, n: string) => { if (!failed.includes(c)) failed.push(c); notes[c] = n; };
  // 1 completeness
  const last = w[w.length - 1], first = w[0];
  const ends = (lm.bi[last]?.['</s>'] ?? 0), starts = (lm.bi['<s>']?.[first] ?? 0);
  if (ends < THRESHOLDS.endSeen) fail('completeness', `"${last}" never ends a real sentence`);
  else if (starts < 1) fail('completeness', `"${first}" never starts one`);
  else if (w.length === 1 && !(lm.tri['<s> <s>'] && (lm.tri['<s> ' + first]?.['</s>'] ?? 0) > 0)) fail('completeness', 'one word that never stands alone');
  // 2 register
  const col = body.filter((x) => COLLOQUIAL.has(x)).length, formal = body.filter((x) => FORMAL.has(x)).length;
  // register follows the listener (owner, 10:07): colloquial is required only for a close listener; plain formal Arabic is fine otherwise
  if (s.closeness > CLOSE) {
    if (formal > 0) fail('register', 'formal-Arabic word to a close listener');
    else if (body.length >= 4 && col === 0) fail('register', 'no colloquial marker to a close listener');
  }
  // 3 relevance
  if (u.meaning.topic) {
    const lex = topics[u.meaning.topic];
    const hits = lex ? body.filter((x) => lex.includes(x)).length : 0;
    if (!lex) fail('relevance', 'no topic vocabulary learned yet: cannot show it answers the topic');
    else if (hits === 0) fail('relevance', 'no word tied to the topic');
    else if (body.length >= 6 && new Set(body.filter((x) => lex.includes(x))).size < 2) fail('relevance', 'a long line with only one topic word');
  }
  // 4 state fit
  if (s.urgency > 0.8 && body.length > 4) fail('state_fit', 'hurried but long');
  if ((s.fear > 0.7 || s.need > 0.8) && body.length < 6) fail('state_fit', 'frightened or desperate to be understood but curt');
  // 5 coherence
  const cnt: Record<string, number> = {}; for (const x of body) cnt[x] = (cnt[x] ?? 0) + 1;
  if (body.some((x, i) => i > 0 && x === body[i - 1])) fail('coherence', 'a word repeated next to itself');
  else if (Object.values(cnt).some((c) => c > THRESHOLDS.maxRepeat)) fail('coherence', 'a word used three times');
  else if (body.length >= 2) {
    const seq = ['<s>', ...body]; let b = 0, t = 0, tn = 0;
    for (let i = 1; i < seq.length; i++) if (lm.bi[seq[i - 1]]?.[seq[i]]) b++;
    const s3 = ['<s>', '<s>', ...body]; for (let i = 2; i < s3.length; i++) { tn++; if (lm.tri[s3[i - 2] + ' ' + s3[i - 1]]?.[s3[i]]) t++; }
    if (b / (seq.length - 1) < THRESHOLDS.bigramSeen) fail('coherence', 'word pairs real speakers do not use');
    else if (body.length >= 6 && t / tn < THRESHOLDS.trigramSeen) fail('coherence', 'a run-on stitched from unrelated pieces');
  }
  // 6 novelty
  if (seenSet(lm).has(hash(body.join(' ') + (w.length > body.length ? ' ' + w[w.length - 1] : '')))) fail('novelty', 'a training sentence');
  if (copiesARun(lm, body)) fail('novelty', 'repeats a six-word run from the training text');
  return { pass: failed.length === 0, failed, notes };
}

/** Speak, and show only a line that passes every check; up to `tries` lines are drawn. Returns null if none passes (the game then says nothing rather than something wrong). */
export function speakChecked(lm: LM, intent: Intent, s: Stance, seed: number, topics: TopicLexicon = {}, tries = 30): { utterance: Utterance; drawn: number } | null {
  for (let k = 0; k < tries; k++) { const u = speak(lm, intent, s, seed * 131 + k, new Set(), intent.topic ? topics[intent.topic] ?? [] : []); if (u && verify(lm, u, s, topics).pass) return { utterance: u, drawn: k + 1 }; }
  return null;
}
