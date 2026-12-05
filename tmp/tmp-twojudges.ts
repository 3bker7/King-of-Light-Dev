import { readFileSync } from 'node:fs';
import { think, type ThoughtModel } from './src/ai/noor-brain/Thought';
import { verify } from './src/ai/noor-brain/Gate';
import type { LM, Stance } from './src/ai/noor-brain/Generator';
const rd = (p: string) => JSON.parse(readFileSync(p, 'utf8'));
const A: LM = rd('./src/ai/noor-brain/data/egy-lm.json');
const B: LM = rd('/tmp/egy-lm-clean4.json');
const topics = rd('./src/ai/noor-brain/data/topic-lexicon.json');
const models: [string, ThoughtModel][] = [['shipped tables', rd('./src/ai/noor-brain/data/thought.json')], ['tables with the 1,674 lines', rd('/tmp/thought-big.json')]];
const calm: Stance = { urgency: 0.3, fear: 0.1, closeness: 0.3, rank: 0.3, need: 0.3 };
const states: [string, Stance][] = [['calm', calm], ['hurried', { ...calm, urgency: 0.95 }], ['frightened to the king', { ...calm, fear: 0.9, need: 0.8, rank: 0.9 }], ['close friend', { ...calm, closeness: 0.95, urgency: 0.5, rank: 0 }]];
for (const [mname, m] of models) {
  console.log(`\n== ${mname}`);
  for (const [sn, s] of states) {
    let n = 0, ga = 0, gb = 0, sa = 0, sb = 0;
    for (let k = 0; k < 60; k++) {
      const u = think(m, { act: 'refuse', topic: 'tax', stance: -0.5 }, s, 81000 + k, topics.tax); if (!u) continue; n++;
      if (verify(A, u, s, topics).pass) ga++;
      if (verify(B, u, s, topics).pass) gb++;
      const body = u.text.split(' ').filter((x) => !/^[؟?!.،]$/.test(x)); const seq = ['<s>', ...body];
      let c = 0; for (let i = 1; i < seq.length; i++) if (A.bi[seq[i - 1]]?.[seq[i]]) c++; sa += c / (seq.length - 1);
      let d = 0; for (let i = 1; i < seq.length; i++) if (B.bi[seq[i - 1]]?.[seq[i]]) d++; sb += d / (seq.length - 1);
    }
    console.log(`${sn}: old judge ${ga}/${n} pass (support ${(sa / n).toFixed(2)}), new judge ${gb}/${n} pass (support ${(sb / n).toFixed(2)})`);
  }
}
