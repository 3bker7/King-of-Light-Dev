import { readFileSync } from 'node:fs';
import { think } from './src/ai/noor-brain/Thought';
import { verify } from './src/ai/noor-brain/Gate';
import { verifyMeaning } from './src/ai/noor-brain/GateMeaning';
const rd = (p: string) => JSON.parse(readFileSync(p, 'utf8'));
const A = rd('./src/ai/noor-brain/data/egy-lm.json'), B = rd('/tmp/egy-lm-clean4.json');
const topics = rd('./src/ai/noor-brain/data/topic-lexicon.json');
const m = rd('./src/ai/noor-brain/data/thought.json');
const calm = { urgency: 0.3, fear: 0.1, closeness: 0.3, rank: 0.3, need: 0.3 };
const states: [string, any][] = [['calm', calm], ['hurried', { ...calm, urgency: 0.95 }], ['frightened to the king', { ...calm, fear: 0.9, need: 0.8, rank: 0.9 }], ['close friend', { ...calm, closeness: 0.95, urgency: 0.5, rank: 0 }]];
for (const [sn, s] of states) {
  let n = 0, mean = 0, ga = 0, gb = 0, ma = 0, mb = 0, fr = 0; const fails: Record<string, number> = {}; const ex: string[] = [];
  for (let k = 0; k < 60; k++) {
    const u = think(m, { act: 'refuse', topic: 'tax', stance: -0.5 } as any, s, 81000 + k, topics.tax); if (!u) continue; n++;
    mean += u.words; if (verify(A, u, s, topics).pass) ga++; if (verify(B, u, s, topics).pass) gb++;
    const va = verifyMeaning(m, A, u, s, topics), vb = verifyMeaning(m, B, u, s, topics);
    if (va.pass) ma++; if (vb.pass) mb++;
    if (!va.pass) for (const c of va.failed) fails[c] = (fails[c] ?? 0) + 1;
    if (k < 3) ex.push(u.text);
  }
  console.log(`${sn}: words ${(mean / n).toFixed(1)} | meaning old ${ma}/${n} new ${mb}/${n} | gate old ${ga} new ${gb} | fails(old) ${JSON.stringify(fails)}`);
  ex.forEach((e) => console.log('    ' + e));
}
