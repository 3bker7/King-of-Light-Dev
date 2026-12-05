import { readFileSync } from 'node:fs';
import { think } from './src/ai/noor-brain/Thought';
import { registerOf } from './src/ai/noor-brain/Judge';
import { newMind, KING } from './src/ai/noor-brain/Dialogue';
import { fearOf, respectFor } from './src/ai/noor-brain/Morals';
import { distanceOf, noteExchange } from './src/ai/noor-brain/Closeness';
const rd = (p: string) => JSON.parse(readFileSync(p, 'utf8'));
const m = rd('./src/ai/noor-brain/data/thought.json'); const topics = rd('./src/ai/noor-brain/data/topic-lexicon.json');
for (const cl of [0.2, 0.6, 0.95]) {
  const s = { urgency: 0.4, fear: 0.4, closeness: cl, rank: 0.95, need: 0.5 };
  let n = 0, form = 0, words = 0;
  for (let k = 0; k < 100; k++) { const u = think(m, { act: 'plead', topic: 'tax', stance: -0.4 } as any, s, 71000 + k, topics.tax); if (!u) continue; n++; if (registerOf(u.text) === 'formal') form++; words += u.words; }
  console.log(`closeness ${cl} to the king: ${form}/${n} formal lines (${(100*form/n).toFixed(0)}%), mean ${(words/n).toFixed(1)} words`);
}
const mind = newMind(5, 1);
for (const st of [0.4, 0.7, 1.0]) console.log(`king standing ${st}: fear ${fearOf(0.7, st, 0.3).toFixed(2)}, respect ${respectFor(mind.moral, undefined, st).toFixed(2)}`);
console.log('distance to the king before any history:', distanceOf(mind, KING).toFixed(2));
