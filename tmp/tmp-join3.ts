import { readFileSync } from 'node:fs';
import { think, type ThoughtModel, type Register } from '/tmp/kol/src/ai/noor-brain/Thought';
import { pairSupport, registerOf } from '/tmp/kol/src/ai/noor-brain/Judge';
import { verify } from '/tmp/kol/src/ai/noor-brain/Gate';
import type { LM, Stance } from '/tmp/kol/src/ai/noor-brain/Generator';
const rd = (p: string) => JSON.parse(readFileSync(p, 'utf8'));
const model: ThoughtModel = rd('/tmp/kol/src/ai/noor-brain/data/thought.json');
const everyday: LM = rd('/tmp/kol/src/ai/noor-brain/data/egy-lm.json');
const formal: LM = rd('/tmp/kol/src/ai/noor-brain/data/egy-lm-formal.json');
const topics = rd('/tmp/kol/src/ai/noor-brain/data/topic-lexicon.json');
const regOf = (m: ThoughtModel, reg: 'everyday' | 'formal'): Register => reg === 'everyday' ? m.registers.colloquial : (m.registers.plain ?? m.registers.formal);
const makeRng = (seed: number) => { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; };
function repairSurface(m: ThoughtModel, lm: LM, text: string, seed: number) {
  const reg = regOf(m, registerOf(text));
  const join = reg.join ?? {};
  const w = text.split(/\s+/).filter(Boolean);
  let dropped = 0, swapped = 0;
  const rng = makeRng(seed);
  const out: string[] = [];
  for (let i = 0; i < w.length; i++) {
    const a = out.length ? out[out.length - 1] : null;
    if (a && !lm.bi[a]?.[w[i]]) {
      const alt = lm.bi[a] ?? join[a];
      if (alt) { const cand: [string, number][] = []; let t = 0; for (const k in alt) { if (k === '</s>') continue; const c = lm.bi[a]?.[k]; if (!c) continue; if (out.includes(k)) continue; cand.push([k, c]); t += c; } if (t > 0) { let r = rng() * t; for (const [k, c] of cand) { r -= c; if (r <= 0) { out.push(k); swapped++; break; } } if (out[out.length - 1] === w[i]) { dropped++; } continue; } }
      dropped++; continue;
    }
    out.push(w[i]);
  }
  return { text: out.join(' '), dropped, swapped };
}
const stances: [string, Stance][] = [
  ['calm', { urgency: 0.3, fear: 0.1, closeness: 0.3, rank: 0.3, need: 0.3 }],
  ['hurried', { urgency: 0.9, fear: 0.2, closeness: 0.4, rank: 0.2, need: 0.2 }],
  ['king', { urgency: 0.4, fear: 0.7, closeness: 0.3, rank: 0.95, need: 0.7, toKing: true, deference: 0.7 }],
  ['friend', { urgency: 0.4, fear: 0.1, closeness: 0.95, rank: 0.05, need: 0.4 }],
];
const avg = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length);
let tot = 0, rep = 0, sw = 0, dr = 0;
for (const [nm, s] of stances) {
  const before: any[] = [], after: any[] = [];
  for (let k = 0; k < 150; k++) {
    const u = think(model, { act: 'plead', topic: 'tax', stance: -0.4 }, s, 91000 + k, topics.tax); if (!u) continue;
    const lm = registerOf(u.text) === 'everyday' ? everyday : formal;
    before.push({ u, lm });
    const r = repairSurface(model, lm, u.text, 91000 + k);
    tot += u.words; rep += u.words - r.text.split(/\s+/).length; sw += r.swapped; dr += r.dropped;
    after.push({ u: { ...u, text: r.text, words: r.text.split(/\s+/).length }, lm });
  }
  const ps = (xs: any[]) => avg(xs.map((x) => pairSupport(x.lm, x.u.text)));
  const coh = (xs: any[]) => avg(xs.map((x) => (verify(x.lm, x.u as any, s, topics).failed.includes('coherence') ? 0 : 1)));
  console.log(`${nm}: n=${before.length} join ${ps(before).toFixed(3)} -> ${ps(after).toFixed(3)} | words ${avg(before.map((x) => x.u.words)).toFixed(1)} -> ${avg(after.map((x) => x.u.words)).toFixed(1)} | coherence-pass ${(100 * coh(before)).toFixed(0)}% -> ${(100 * coh(after)).toFixed(0)}%`);
  if (nm === 'calm') { console.log('  before: ' + before.slice(0, 4).map((x) => x.u.text).join(' | ')); console.log('  after:  ' + after.slice(0, 4).map((x) => x.u.text).join(' | ')); }
}
console.log(`words kept ${(100 * (tot - rep) / tot).toFixed(1)}%, swapped ${sw}, dropped ${dr}`);
