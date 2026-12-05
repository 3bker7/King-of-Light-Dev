import { readFileSync } from 'node:fs';
import { think, type ThoughtModel } from './src/ai/noor-brain/Thought';
import { verify } from './src/ai/noor-brain/Gate';
import { verifyMeaning } from './src/ai/noor-brain/GateMeaning';
import type { LM, Stance } from './src/ai/noor-brain/Generator';
const rd = (p: string) => JSON.parse(readFileSync(new URL(p, import.meta.url), 'utf8'));
const judge: LM = rd('./src/ai/noor-brain/data/egy-lm.json'); const topics = rd('./src/ai/noor-brain/data/topic-lexicon.json');
const models: [string, ThoughtModel][] = [['current', rd('./src/ai/noor-brain/data/thought.json')], ['with guest lines', rd('/tmp/thought-guest.json')]];
const calm: Stance = { urgency: 0.3, fear: 0.1, closeness: 0.3, rank: 0.3, need: 0.3 };
const close: Stance = { ...calm, closeness: 0.95, urgency: 0.5, rank: 0 };
for (const [name, m] of models) {
  for (const [sn, s] of [['close friend', close], ['calm', calm]] as [string, Stance][]) {
    let n = 0, w = 0, g = 0, mn = 0, sup = 0; const L: number[] = [];
    for (let k = 0; k < 100; k++) { const u = think(m, { act: 'refuse', topic: 'tax', stance: -0.5 }, s, 71000 + k, topics.tax); if (!u) continue; n++; w += u.words; L.push(u.words); if (verify(judge, u, s, topics).pass) g++; if (verifyMeaning(m, judge, u, s, topics).pass) mn++;
      const b = u.text.split(' ').filter((x) => !/^[؟?!]$/.test(x)); const seq = ['<s>', ...b]; let c = 0; for (let i = 1; i < seq.length; i++) if (judge.bi[seq[i - 1]]?.[seq[i]]) c++; sup += c / (seq.length - 1); }
    L.sort((a, b) => a - b);
    console.log(`${name} / ${sn}: mean ${(w / n).toFixed(1)} words, median ${L[Math.floor(n / 2)]}, gate ${g}/${n}, meaning ${mn}/${n}, pair support ${(sup / n).toFixed(2)}`);
  }
}
