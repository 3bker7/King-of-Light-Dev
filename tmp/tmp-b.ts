import { readFileSync } from 'node:fs';
import { think, type ThoughtModel } from './src/ai/noor-brain/Thought';
import { verifyMeaning } from './src/ai/noor-brain/GateMeaning';
import type { LM, Stance } from './src/ai/noor-brain/Generator';
const rd = (p: string) => JSON.parse(readFileSync(new URL(p, import.meta.url), 'utf8'));
const model: ThoughtModel = rd('./src/ai/noor-brain/data/thought.json'); const judge: LM = rd('./src/ai/noor-brain/data/egy-lm.json');
const topics = rd('./src/ai/noor-brain/data/topic-lexicon.json');
const calm: Stance = { urgency: 0.3, fear: 0.1, closeness: 0.3, rank: 0.3, need: 0.3 };
const states: [string, Stance][] = [['calm to a stranger', calm], ['hurried', { ...calm, urgency: 0.95 }], ['frightened, to the king', { ...calm, fear: 0.9, need: 0.8, rank: 0.9 }], ['close friend', { ...calm, closeness: 0.95, urgency: 0.5, rank: 0 }]];
for (const [name, s] of states) {
  let n = 0, sup = 0, m = 0; const f: Record<string, number> = {}; const samples: string[] = [];
  for (let k = 0; k < 40; k++) { const u = think(model, { act: 'refuse', topic: 'tax', stance: -0.6 }, s, 51000 + k, topics.tax); if (!u) continue; n++;
    const body = u.text.split(' ').filter((x) => !/^[؟?!.،]$/.test(x)); const seq = ['<s>', ...body]; let b = 0; for (let i = 1; i < seq.length; i++) if (judge.bi[seq[i - 1]]?.[seq[i]]) b++; sup += b / (seq.length - 1);
    const mv = verifyMeaning(model, judge, u, s, topics); if (mv.pass) m++; mv.failed.forEach((x) => (f[x] = (f[x] ?? 0) + 1));
    if (samples.length < 4) samples.push(u.text); }
  console.log(`${name}: pair support ${(sup / n).toFixed(2)}, meaning ${m}/${n}, ${JSON.stringify(f)}`);
  samples.forEach((t) => console.log('   ', t));
}
