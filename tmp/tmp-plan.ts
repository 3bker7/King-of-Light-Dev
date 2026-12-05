import { readFileSync } from 'node:fs';
import { think } from './src/ai/noor-brain/Thought';
import { planLine } from './src/ai/noor-brain/Plan';
import { registerOf, pairSupport } from './src/ai/noor-brain/Judge';
import { verifyMeaning } from './src/ai/noor-brain/GateMeaning';
import { verify } from './src/ai/noor-brain/Gate';
const rd = (p: string) => JSON.parse(readFileSync(p, 'utf8'));
const topics = rd('./src/ai/noor-brain/data/topic-lexicon.json');
const everyday = rd('/tmp/egy-lm-clean4.json'), F = rd('./src/ai/noor-brain/data/egy-lm-formal.json');
const m = rd('./src/ai/noor-brain/data/thought.json');
const calm = { urgency: 0.3, fear: 0.1, closeness: 0.3, rank: 0.3, need: 0.3 };
const states: [string, any, number][] = [
  ['calm', calm, 200],
  ['frightened to the king', { ...calm, fear: 0.9, need: 0.8, rank: 0.9, toKing: true }, 200],
  ['close friend', { ...calm, closeness: 0.95, urgency: 0.5, rank: 0 }, 200],
  ['hurried', { ...calm, urgency: 0.95 }, 200],
];
const acts: any[] = ['agree', 'refuse', 'ask', 'plead', 'warn', 'tell'];
for (const [label, gen] of [['shipped', (s: any, k: number) => think(m, { act: acts[k % 6], topic: 'tax', stance: -0.5 }, s, 81000 + k, topics.tax)], ['plan', (s: any, k: number) => planLine(m, { act: acts[k % 6], topic: 'tax', stance: -0.5 }, s, 81000 + k, topics.tax)]] as [string, any][]) {
  let total = 0, totWords = 0, totPairs = 0, totGate = 0, n = 0;
  const parts: string[] = [];
  for (const [sn, s, N] of states) {
    let ok = 0, words = 0, pairs = 0, formal = 0, gatePass = 0, cnt = 0;
    for (let k = 0; k < N; k++) {
      const u = gen(s, k); if (!u) continue; cnt++;
      words += u.words;
      if (verifyMeaning(m, F, u, s, topics).pass) ok++;
      const reg = registerOf(u.text);
      if (reg === 'formal') formal++;
      pairs += pairSupport(reg === 'everyday' ? everyday : F, u.text);
      if (verify(reg === 'everyday' ? everyday : F, u, s, topics).pass) gatePass++;
    }
    parts.push(`${sn}: n=${cnt} meaning ${ok}/${cnt} words ${(words / cnt).toFixed(1)} formal ${(100 * formal / cnt).toFixed(0)}% pairs ${(pairs / cnt).toFixed(3)} gate ${gatePass}/${cnt}`);
    total += ok; totWords += words / cnt; totPairs += pairs / cnt; totGate += gatePass; n++;
  }
  console.log(`== ${label}: meaning ${total}/800, words ${(totWords / n).toFixed(1)}, pairs ${(totPairs / n).toFixed(3)}, gate ${totGate}/800\n  ` + parts.join('\n  '));
}
