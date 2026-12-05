import { readFileSync } from 'node:fs';
import { think } from './src/ai/noor-brain/Thought';
import { planLine } from './src/ai/noor-brain/Plan';
import { registerOf, pairSupport } from './src/ai/noor-brain/Judge';
import { verifyMeaning } from './src/ai/noor-brain/GateMeaning';
import { verify } from './src/ai/noor-brain/Gate';
const rd = (p: string) => JSON.parse(readFileSync(p, 'utf8'));
const topics = rd('./src/ai/noor-brain/data/topic-lexicon.json');
const everyday = rd('/tmp/egy-lm-clean4.json'), F = rd('./src/ai/noor-brain/data/egy-lm-formal.json');
const calm: any = { urgency: 0.3, fear: 0.1, closeness: 0.3, rank: 0.3, need: 0.3 };
const states: [string, any][] = [
  ['calm', calm],
  ['king', { ...calm, fear: 0.9, need: 0.8, rank: 0.9, toKing: true }],
  ['friend', { ...calm, closeness: 0.95, urgency: 0.5, rank: 0 }],
  ['hurried', { ...calm, urgency: 0.95 }],
];
const acts: any[] = ['agree', 'refuse', 'ask', 'plead', 'warn', 'tell'];
const models: [string, string][] = [['shipped tables', './src/ai/noor-brain/data/thought.json'], ['next top 64', '/tmp/m-next64.json']];
for (const [mlabel, mp] of models) {
  const m = rd(mp);
  for (const [blabel, gen] of [['shipped builder', (s: any, k: number) => think(m, { act: acts[k % 6], topic: 'tax', stance: -0.5 }, s, 81000 + k, topics.tax)], ['plan builder', (s: any, k: number) => planLine(m, { act: acts[k % 6], topic: 'tax', stance: -0.5 }, s, 81000 + k, topics.tax)]] as [string, any][]) {
    let tot = 0, gate = 0, parts: string[] = [];
    for (const [sn, s] of states) {
      let ok = 0, gp = 0, pairs = 0, words = 0, cnt = 0;
      for (let k = 0; k < 200; k++) {
        const u = gen(s, k); if (!u) continue; cnt++; words += u.words;
        if (verifyMeaning(m, F, u, s, topics).pass) ok++;
        const reg = registerOf(u.text) === 'everyday' ? everyday : F;
        pairs += pairSupport(reg, u.text);
        if (verify(reg, u, s, topics).pass) gp++;
      }
      tot += ok; gate += gp;
      parts.push(`${sn} meaning ${ok}/200 pairs ${(pairs / cnt).toFixed(3)} words ${(words / cnt).toFixed(1)} gate ${gp}`);
    }
    console.log(`${mlabel} | ${blabel}: meaning ${tot}/800 gate ${gate}/800\n   ` + parts.join('\n   '));
  }
}
