import { readFileSync } from 'node:fs';
import { think, type ThoughtModel } from './src/ai/noor-brain/Thought';
import { verify } from './src/ai/noor-brain/Gate';
import { verifyMeaning } from './src/ai/noor-brain/GateMeaning';
import type { LM, Stance } from './src/ai/noor-brain/Generator';
const rd = (p: string) => JSON.parse(readFileSync(new URL(p, import.meta.url), 'utf8'));
const judge: LM = rd('./src/ai/noor-brain/data/egy-lm.json'); const topics = rd('./src/ai/noor-brain/data/topic-lexicon.json');
const models: [string, ThoughtModel][] = [['shipped tables', rd('./src/ai/noor-brain/data/thought.json')], ['with the 1,674 guest lines', rd('/tmp/thought-big.json')]];
const calm: Stance = { urgency: 0.3, fear: 0.1, closeness: 0.3, rank: 0.3, need: 0.3 };
const states: [string, Stance][] = [['calm', calm], ['hurried', { ...calm, urgency: 0.95 }], ['frightened to the king', { ...calm, fear: 0.9, need: 0.8, rank: 0.9 }], ['close friend', { ...calm, closeness: 0.95, urgency: 0.5, rank: 0 }]];
for (const [mname, m] of models) {
  for (const [sn, s] of states) {
    let n = 0, w = 0, g = 0, mn = 0, sup = 0; const samples: string[] = [];
    for (let k = 0; k < 60; k++) { const u = think(m, { act: 'refuse', topic: 'tax', stance: -0.5 }, s, 81000 + k, topics.tax); if (!u) continue; n++; w += u.words;
      if (verify(judge, u, s, topics).pass) g++; if (verifyMeaning(m, judge, u, s, topics).pass) mn++;
      const b = u.text.split(' ').filter((x) => !/^[؟?!.،]$/.test(x)); const seq = ['<s>', ...b]; let c = 0; for (let i = 1; i < seq.length; i++) if (judge.bi[seq[i - 1]]?.[seq[i]]) c++; sup += c / (seq.length - 1);
      if (samples.length < 2) samples.push(u.text); }
    console.log(`${mname} / ${sn}: mean ${(w / n).toFixed(1)} words, gate ${g}/${n}, meaning ${mn}/${n}, pair support ${(sup / n).toFixed(2)}`);
    samples.forEach((t) => console.log('    ', t));
  }
}
