// Length check: how long our characters talk against how long the owner actually types. Run: npx tsx tests/noor-brain-length-check.ts
import { readFileSync } from 'node:fs';
import { think, type ThoughtModel } from '../src/ai/noor-brain/Thought';
import type { Stance } from '../src/ai/noor-brain/Generator';
const rd = (p: string) => JSON.parse(readFileSync(new URL(p, import.meta.url), 'utf8'));
const model: ThoughtModel = rd('../src/ai/noor-brain/data/thought.json');
const topics = rd('../src/ai/noor-brain/data/topic-lexicon.json');
const own = rd('../docs/NOOR-BRAIN-OWN-VOICE-COUNTS.json').length_words;
const calm: Stance = { urgency: 0.3, fear: 0.1, closeness: 0.3, rank: 0.3, need: 0.3 };
const states: [string, Stance][] = [['calm, to a stranger', calm], ['hurried', { ...calm, urgency: 0.95 }], ['frightened, to the king', { ...calm, fear: 0.9, need: 0.8, rank: 0.9 }], ['close friend', { ...calm, closeness: 0.95, urgency: 0.5, rank: 0 }]];
const N = 200;
const stats = (xs: number[]) => { const s = [...xs].sort((a, b) => a - b); const mean = xs.reduce((a, b) => a + b, 0) / xs.length; return { n: xs.length, mean, median: s[Math.floor(s.length / 2)], le5: xs.filter((x) => x <= 5).length / xs.length, ge12: xs.filter((x) => x >= 12).length / xs.length, one: xs.filter((x) => x === 1).length }; };
console.log(`the owner's own typing: mean ${own.mean}, median ${own.median}, five words or fewer ${(100 * own.share_le5).toFixed(1)}%, twelve or more ${(100 * own.share_ge12).toFixed(1)}%`);
for (const [name, s] of states) {
  const L: number[] = [];
  for (let k = 0; k < N; k++) { const u = think(model, { act: 'refuse', topic: 'tax', stance: -0.5 }, s, 61000 + k, topics.tax); if (u) L.push(u.words); }
  const t = stats(L);
  console.log(`${name}: mean ${t.mean.toFixed(1)}, median ${t.median}, five or fewer ${(100 * t.le5).toFixed(1)}%, twelve or more ${(100 * t.ge12).toFixed(1)}%, one word ${t.one}/${t.n}`);
}
console.log('note: his numbers are written messages to an assistant, not spoken turns in a conversation. They are a ceiling on register, not a target for line length.');
