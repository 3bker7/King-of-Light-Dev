/**
 * Generator.ts - new Egyptian utterances sampled from a small word n-gram model trained on real text.
 *
 * Research: n-gram language models with back-off (Katz 1987; Kneser and Ney 1995) sample new word sequences
 * from counts of what real speakers wrote. Nothing here is a stored line. The model file holds counts and
 * hashes, never sentences (see scripts/noor-brain/train-lm.py). The training text stays outside the repo.
 *
 * What is done differently from a phrase list: the words are sampled one at a time, and the STATE of the speaker
 * shapes the sampling. Length is not picked from a template: a target length comes out of urgency, fear,
 * closeness and rank, and the chance of stopping rises as the sentence passes it. Fragments are allowed:
 * a hurried man may stop after any word and a nervous one may restart. The meaning is NOT parsed out of the
 * words: it is the intent that produced them, carried beside them, so a one-word grunt still carries what it
 * agrees to or refuses.
 *
 * Authored (design choices, not measured): LENGTH_BASE, the exponents in targetLength, RESTART_AT.
 * Honest limit: the model knows only the text it was trained on. Trained on 1,607 everyday sentences it speaks
 * everyday Egyptian, not a farmer's complaint about tax. More real text in the training folder is the fix.
 */
import { makeRng, hashInts } from './NoorBrain';
import { clamp01 } from './Util';

export interface LM { n: number; uni: Record<string, number>; bi: Record<string, Record<string, number>>; tri: Record<string, Record<string, number>>; lens: Record<string, number>; seen: string[]; bloom6?: string }

/** What he wants to get across. This is the meaning; the words are only its surface. */
export interface Intent { act: 'agree' | 'refuse' | 'ask' | 'plead' | 'warn' | 'tease' | 'tell'; topic?: string; stance: number; amount?: number }
/** The speaker's state at this moment, each 0..1. */
export interface Stance { urgency: number; fear: number; closeness: number; /** how senior the listener is to him */ rank: number; /** how much he wants to be understood */ need: number;
  /** the listener is the player-king: register is formal whatever the closeness (Deference.ts) */
  toKing?: boolean;
  /** how much deference he actually gives the king, 0..1; low deference shortens what he says to him and never changes the register */
  deference?: number }
export interface Utterance { text: string; words: number; meaning: Intent; target: number; fragment: boolean }

const seenSets = new WeakMap<LM, Set<string>>();
/** The hashes of training sentences, built once per model. */
export function seenSet(lm: LM): Set<string> { let s = seenSets.get(lm); if (!s) { s = new Set(lm.seen); seenSets.set(lm, s); } return s; }
const TOPIC_PULL = 25; // authored: how strongly learned topic words are favoured
const LENGTH_BASE = 4.2; // authored: set from the 4.05-word mean of the Tatoeba Egyptian sample, a floor, not truth

/** Length comes out of the state. Hurry cuts it, fear and need to be understood stretch it, closeness cuts it (shared context), a senior listener stretches it. */
export function targetLength(s: Stance): number {
  // Length comes from what is pressing on him and from who he is talking to. Haste shortens; fear and the need to be understood
  // lengthen; a close listener lengthens too, because a man has more to say to someone he knows and less to explain to a stranger.
  // and a hurried man does not linger even with a friend, so haste takes most of the closeness term away
  // a man who gives the king no deference does not spend words on him: contempt is heard as brevity, not as slang
  const deference = s.deference === undefined ? 1 : Math.max(0, Math.min(1, s.deference));
  return Math.max(1, LENGTH_BASE * (1 - 0.82 * s.urgency) * (1 + 2.2 * s.fear) * (1 + 1.2 * s.need) * (1 + 0.6 * s.closeness * (1 - 0.7 * s.urgency)) * (1 + 0.6 * s.rank) * (1 - 0.35 * (1 - deference)));
}

const norm = (s: string) => s.replace(/[\u064B-\u0652\u0640]/g, '').trim();
function hash(s: string): string { let a = 0x811c9dc5, b = 0x01000193; for (let i = 0; i < s.length; i++) { a = Math.imul(a ^ s.charCodeAt(i), b) >>> 0; } return a.toString(16); }

function pick(counts: Record<string, number>, rng: () => number, boost: (w: string) => number): string | null {
  let total = 0; for (const w in counts) total += counts[w] * boost(w);
  if (total <= 0) return null; // everything he could say here is ruled out (e.g. the only continuation is to stop): back off
  let r = rng() * total;
  for (const w in counts) { r -= counts[w] * boost(w); if (r <= 0) return w; }
  return null;
}

/** Back-off: the trigram if it has been seen, else the bigram, else the whole vocabulary. */
function next(lm: LM, a: string, b: string, rng: () => number, boost: (w: string) => number): string {
  const t = lm.tri[a + ' ' + b]; if (t && rng() < 0.8) { const w = pick(t, rng, boost); if (w) return w; }
  const bi = lm.bi[b]; if (bi && rng() < 0.9) { const w = pick(bi, rng, boost); if (w) return w; }
  return pick(lm.uni, rng, boost) ?? '</s>';
}

/** One utterance. Deterministic for the same model, intent, state and seed. Returns null only if no novel text came out in 40 tries. */
export function speak(lm: LM, intent: Intent, s: Stance, seed: number, hold: Set<string> = new Set(), topicWords: string[] = []): Utterance | null {
  const seen = seenSet(lm);
  const tw = new Set(topicWords); // words learned to belong to the topic he means to speak about; they are favoured, not forced
  for (let attempt = 0; attempt < 40; attempt++) {
    const rng = makeRng(hashInts(seed, attempt, 77));
    const target = Math.max(1, Math.round(targetLength(s) * Math.exp((rng() - 0.5) * 0.7))); // people vary around their own state
    const out: string[] = []; let a = '<s>', b = '<s>';
    while (out.length < 40) {
      const len = out.length;
      // stop chance rises as he passes his target; he cannot stop before one word
      const stopBoost = len === 0 ? 0 : len < target ? 0 : Math.exp(0.9 * (len - target + 1));
      const boost = (w: string) => (w === '</s>' ? stopBoost : w === a || w === b ? 0.2 : 1) * (w === '?' || w === '؟' ? 0.5 + intentAsk(intent) : 1) * (tw.has(w) ? TOPIC_PULL : 1);
      const w = next(lm, a, b, rng, boost);
      if (w === '</s>') break;
      out.push(w); a = b; b = w;
      if (len + 1 >= target && s.urgency > 0.7 && rng() < 0.5) break; // a hurried man cuts himself off mid-thought
    }
    if (out.length === 0) continue;
    const text = out.join(' ').replace(/ ([؟?!])/g, '$1');
    if (seen.has(hash(norm(out.join(' ')))) || hold.has(text)) continue; // never repeat a training sentence or his last line
    return { text, words: out.length, meaning: intent, target, fragment: out[out.length - 1] !== '؟' && out[out.length - 1] !== '.' && out.length < target };
  }
  return null;
}
const intentAsk = (i: Intent) => (i.act === 'ask' || i.act === 'plead' ? 3 : 0);
export { clamp01 };
