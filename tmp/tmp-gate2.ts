import { readFileSync } from 'node:fs';
import { think } from './src/ai/noor-brain/Thought';
import { verify } from './src/ai/noor-brain/Gate';
const rd = (p: string) => JSON.parse(readFileSync(p, 'utf8'));
const A = rd('./src/ai/noor-brain/data/egy-lm.json'), B = rd('/tmp/egy-lm-clean4.json');
const topics = rd('./src/ai/noor-brain/data/topic-lexicon.json'); const m = rd('./src/ai/noor-brain/data/thought.json');
const calm = { urgency: 0.3, fear: 0.1, closeness: 0.3, rank: 0.3, need: 0.3 };
const states: [string, any][] = [['calm', calm], ['hurried', { ...calm, urgency: 0.95 }], ['frightened', { ...calm, fear: 0.9, need: 0.8, rank: 0.9 }], ['close friend', { ...calm, closeness: 0.95, urgency: 0.5, rank: 0 }]];
for (const [sn, s] of states) {
  const fa: Record<string, number> = {}, fb: Record<string, number> = {}; let n = 0;
  for (let k = 0; k < 60; k++) { const u = think(m, { act: 'refuse', topic: 'tax', stance: -0.5 } as any, s, 81000 + k, topics.tax); if (!u) continue; n++;
    for (const f of verify(A, u, s, topics).failed) fa[f] = (fa[f] ?? 0) + 1;
    for (const f of verify(B, u, s, topics).failed) fb[f] = (fb[f] ?? 0) + 1; }
  console.log(`${sn} n=${n} old judge fails ${JSON.stringify(fa)} | new judge fails ${JSON.stringify(fb)}`);
}
