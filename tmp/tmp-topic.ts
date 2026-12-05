import { readFileSync } from 'node:fs';
import { think } from './src/ai/noor-brain/Thought';
import { verify } from './src/ai/noor-brain/Gate';
import { registerOf } from './src/ai/noor-brain/Judge';
const rd = (p: string) => JSON.parse(readFileSync(p, 'utf8'));
const topics = rd('./src/ai/noor-brain/data/topic-lexicon.json');
const m = rd('./src/ai/noor-brain/data/thought.json');
const everyday = rd('/tmp/egy-lm-clean4.json'), F = rd('./src/ai/noor-brain/data/egy-lm-formal.json');
const calm = { urgency: 0.3, fear: 0.1, closeness: 0.3, rank: 0.3, need: 0.3 };
const king: any = { ...calm, fear: 0.9, need: 0.8, rank: 0.9, toKing: true };
const friend: any = { ...calm, closeness: 0.95, urgency: 0.5, rank: 0 };
for (const [nm, s] of [['king', king], ['friend', friend], ['calm', calm]] as [string, any][]) {
  const notes: Record<string, number> = {}; let n = 0;
  for (let k = 0; k < 200; k++) {
    const u = think(m, { act: 'refuse', topic: 'tax', stance: -0.5 } as any, s, 81000 + k, topics.tax); if (!u) continue; n++;
    const v = verify(registerOf(u.text) === 'everyday' ? everyday : F, u, s, topics);
    for (const f of v.failed) { const key = f + ': ' + (v.notes[f] ?? ''); notes[key] = (notes[key] ?? 0) + 1; }
  }
  console.log(nm, n, JSON.stringify(notes));
}
