import { readFileSync } from 'node:fs';
import { planLine } from './src/ai/noor-brain/Plan';
import { registerOf } from './src/ai/noor-brain/Judge';
import { verify } from './src/ai/noor-brain/Gate';
const rd = (p: string) => JSON.parse(readFileSync(p, 'utf8'));
const topics = rd('./src/ai/noor-brain/data/topic-lexicon.json');
const everyday = rd('/tmp/egy-lm-clean4.json'), F = rd('./src/ai/noor-brain/data/egy-lm-formal.json');
const m = rd('./src/ai/noor-brain/data/thought.json');
const calm: any = { urgency: 0.3, fear: 0.1, closeness: 0.3, rank: 0.3, need: 0.3 };
const agg: Record<string, number> = {}; const samples: string[] = [];
for (let k = 0; k < 200; k++) {
  const u = planLine(m, { act: 'refuse', topic: 'tax', stance: -0.5 } as any, calm, 81000 + k, topics.tax); if (!u) continue;
  const lm = registerOf(u.text) === 'everyday' ? everyday : F;
  const v = verify(lm, u, calm, topics);
  for (const f of v.failed) { const key = f + ': ' + (v.notes[f] ?? ''); agg[key] = (agg[key] ?? 0) + 1; }
  if (samples.length < 8) samples.push(u.text);
}
console.log(JSON.stringify(Object.entries(agg).sort((a, b) => b[1] - a[1]).slice(0, 10)));
console.log(samples.join(' | '));
