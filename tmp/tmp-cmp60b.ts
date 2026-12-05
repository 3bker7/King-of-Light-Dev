import { readFileSync } from 'node:fs';
import { think } from './src/ai/noor-brain/Thought';
import { verifyMeaning } from './src/ai/noor-brain/GateMeaning';
const rd = (p: string) => JSON.parse(readFileSync(p, 'utf8'));
const topics = rd('./src/ai/noor-brain/data/topic-lexicon.json');
const calm = { urgency: 0.3, fear: 0.1, closeness: 0.3, rank: 0.3, need: 0.3 };
const king: any = { ...calm, fear: 0.9, need: 0.8, rank: 0.9, toKing: true };
for (const [label, mp, fp] of [['A 44', './src/ai/noor-brain/data/thought.json', './src/ai/noor-brain/data/egy-lm-formal.json'], ['C 60', '/tmp/m-formalplus60.json', '/tmp/egy-lm-formal60.json']] as [string, string, string][]) {
  const m = rd(mp), F = rd(fp);
  const why: Record<string, number> = {}; let n = 0, ok = 0; const texts = new Set<string>(); let wsum = 0;
  for (let k = 0; k < 200; k++) {
    const u = think(m, { act: 'refuse', topic: 'tax', stance: -0.5 } as any, king, 81000 + k, topics.tax); if (!u) continue; n++;
    texts.add(u.text); wsum += u.words;
    const v: any = verifyMeaning(m, F, u, king, topics);
    if (v.pass) ok++; else for (const f of (v.failed ?? [])) why[f] = (why[f] ?? 0) + 1;
  }
  console.log(`${label}: n=${n} meaning ${ok}/${n} distinct ${texts.size} words ${(wsum / n).toFixed(1)} failures ${JSON.stringify(why)}`);
}
