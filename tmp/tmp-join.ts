import { readFileSync } from 'node:fs';
import { speak, targetLength, type LM, type Intent, type Stance, type Utterance } from '/tmp/kol/src/ai/noor-brain/Generator';
import { pairSupport, registerOf } from '/tmp/kol/src/ai/noor-brain/Judge';
import { verify } from '/tmp/kol/src/ai/noor-brain/Gate';
const rd = (p: string) => JSON.parse(readFileSync(p, 'utf8'));
const everyday: LM = rd('/tmp/kol/src/ai/noor-brain/data/egy-lm.json');
const topics = rd('/tmp/kol/src/ai/noor-brain/data/topic-lexicon.json');
const makeRng = (seed: number) => { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; };

/** hard join: only a word that has followed the previous word in real text. A dead end ends the sentence. */
function speakJoined(lm: LM, intent: Intent, s: Stance, seed: number): Utterance | null {
  const rng = makeRng(seed * 2654435761 >>> 0);
  const target = Math.max(1, Math.round(targetLength(s) * Math.exp((rng() - 0.5) * 0.7)));
  const out: string[] = []; let prev = '<s>';
  while (out.length < 40) {
    const cont = lm.bi[prev]; if (!cont) break;
    let total = 0; for (const w in cont) if (w !== '</s>') total += cont[w];
    if (total <= 0) break;
    const stop = out.length >= target ? cont['</s>'] ?? 0 : 0;
    let r = rng() * (total + stop);
    if (r >= total) break;
    for (const w in cont) { if (w === '</s>') continue; r -= cont[w]; if (r <= 0) { out.push(w); prev = w; break; } }
  }
  if (!out.length) return null;
  return { text: out.join(' '), words: out.length, meaning: intent, target, fragment: out.length < target };
}

const stances: [string, Stance][] = [
  ['calm', { urgency: 0.3, fear: 0.1, closeness: 0.3, rank: 0.3, need: 0.3 }],
  ['hurried', { urgency: 0.9, fear: 0.2, closeness: 0.4, rank: 0.2, need: 0.2 }],
  ['king', { urgency: 0.4, fear: 0.7, closeness: 0.3, rank: 0.95, need: 0.7, toKing: true, deference: 0.7 }],
  ['friend', { urgency: 0.4, fear: 0.1, closeness: 0.95, rank: 0.05, need: 0.4 }],
];
const avg = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length);
for (const [nm, s] of stances) {
  const plain: Utterance[] = [], joined: Utterance[] = [];
  for (let k = 0; k < 100; k++) {
    const a = speak(everyday, { act: 'tell', topic: 'tax', stance: 0 }, s, 5000 + k, new Set(), topics.tax); if (a) plain.push(a);
    const b = speakJoined(everyday, { act: 'tell', topic: 'tax', stance: 0 }, s, 5000 + k); if (b) joined.push(b);
  }
  const ps = (xs: Utterance[]) => avg(xs.map((u) => pairSupport(everyday, u.text)));
  const coh = (xs: Utterance[]) => avg(xs.map((u) => (verify(everyday, u, s, topics).failed.includes('coherence') ? 0 : 1)));
  const pass = (xs: Utterance[]) => avg(xs.map((u) => (verify(everyday, u, s, topics).pass ? 1 : 1 * 0)));
  console.log(`${nm}: plain n=${plain.length} join ${ps(plain).toFixed(3)} words ${avg(plain.map((u) => u.words)).toFixed(1)} coherence-pass ${(100 * coh(plain)).toFixed(0)}% gate-pass ${(100 * pass(plain)).toFixed(0)}% | joined n=${joined.length} join ${ps(joined).toFixed(3)} words ${avg(joined.map((u) => u.words)).toFixed(1)} coherence-pass ${(100 * coh(joined)).toFixed(0)}% gate-pass ${(100 * pass(joined)).toFixed(0)}%`);
  if (nm === 'calm') { console.log('  plain samples: ' + plain.slice(0, 5).map((u) => u.text).join(' | ')); console.log('  joined samples: ' + joined.slice(0, 5).map((u) => u.text).join(' | ')); }
}
