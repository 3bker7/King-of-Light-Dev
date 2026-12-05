import { readFileSync } from 'node:fs';
import { think } from './src/ai/noor-brain/Thought';
import { registerOf } from './src/ai/noor-brain/Judge';
import { deferenceOf } from './src/ai/noor-brain/Deference';
import { newMind } from './src/ai/noor-brain/Dialogue';
const rd = (p: string) => JSON.parse(readFileSync(p, 'utf8'));
const m = rd('./src/ai/noor-brain/data/thought.json'); const topics = rd('./src/ai/noor-brain/data/topic-lexicon.json');
for (const st of [0.2, 0.5, 1.0]) {
  const d = deferenceOf(newMind(5, 1), st);
  const s = { urgency: 0.4, fear: 0.4, closeness: 0.5, rank: 0.95, need: 0.5, toKing: true, deference: d };
  let n = 0, form = 0, words = 0;
  for (let k = 0; k < 200; k++) { const u = think(m, { act: 'plead', topic: 'tax', stance: -0.4 } as any, s as any, 72000 + k, topics.tax); if (!u) continue; n++; if (registerOf(u.text) === 'formal') form++; words += u.words; }
  console.log(`kingdom standing ${st} (deference ${d.toFixed(2)}): ${form}/${n} formal, mean ${(words/n).toFixed(1)} words`);
}
