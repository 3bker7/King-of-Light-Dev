import { readFileSync } from 'node:fs';
import { planLine } from './src/ai/noor-brain/Plan';
import { registerOf, pairSupport } from './src/ai/noor-brain/Judge';
import { verifyMeaning } from './src/ai/noor-brain/GateMeaning';
import { verify } from './src/ai/noor-brain/Gate';
const rd = (p: string) => JSON.parse(readFileSync(p, 'utf8'));
const topics = rd('./src/ai/noor-brain/data/topic-lexicon.json');
const everyday = rd('/tmp/egy-lm-clean4.json'), F = rd('./src/ai/noor-brain/data/egy-lm-formal.json');
const m = rd('./src/ai/noor-brain/data/thought.json');
const calm: any = { urgency: 0.3, fear: 0.1, closeness: 0.3, rank: 0.3, need: 0.3 };
const reach = (r: any, tw: string[]) => tw.filter((t) => Object.keys(r.next ?? {}).some((w) => r.next[w][t]));
const coll = reach(m.registers.colloquial, topics.tax), plain = reach(m.registers.plain ?? m.registers.formal, topics.tax);
console.log('reachable colloquial', coll.length, 'plain', plain.length, 'of', topics.tax.length);
const acts: any[] = ['agree', 'refuse', 'ask', 'plead', 'warn', 'tell'];
for (const [label, tw] of [['full lexicon', topics.tax], ['colloquial-reachable only', coll]] as [string, string[]][]) {
  let ok = 0, gp = 0, pairs = 0, n = 0;
  const lex = { tax: tw };
  for (let k = 0; k < 200; k++) {
    const u = planLine(m, { act: acts[k % 6], topic: 'tax', stance: -0.5 } as any, calm, 81000 + k, tw); if (!u) continue; n++;
    if (verifyMeaning(m, F, u, calm, lex as any).pass) ok++;
    const reg = registerOf(u.text) === 'everyday' ? everyday : F;
    pairs += pairSupport(reg, u.text); if (verify(reg, u, calm, lex as any).pass) gp++;
  }
  console.log(`${label}: meaning ${ok}/${n} pairs ${(pairs / n).toFixed(3)} gate ${gp}/${n}`);
}
