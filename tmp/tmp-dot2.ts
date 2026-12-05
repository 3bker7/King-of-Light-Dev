import { readFileSync } from 'node:fs';
import { think } from './src/ai/noor-brain/Thought';
const rd = (p: string) => JSON.parse(readFileSync(p, 'utf8'));
const B = rd('/tmp/egy-lm-clean4.json'); const topics = rd('./src/ai/noor-brain/data/topic-lexicon.json'); const m = rd('./src/ai/noor-brain/data/thought.json');
const calm = { urgency: 0.3, fear: 0.1, closeness: 0.3, rank: 0.3, need: 0.3 };
const st: [string, any][] = [['calm', calm], ['frightened', { ...calm, fear: 0.9, need: 0.8, rank: 0.9 }], ['close', { ...calm, closeness: 0.95, urgency: 0.5, rank: 0 }]];
const strip = (x: string) => x.replace(/[.،,;:]+$/g, '');
for (const [sn, s] of st) {
  let any = 0, anyClean = 0, n = 0, punct = 0;
  for (let k = 0; k < 60; k++) {
    const u = think(m, { act: 'refuse', topic: 'tax', stance: -0.5 } as any, s, 81000 + k, topics.tax); if (!u) continue; n++;
    const body = u.text.replace(/([؟?!])/g, ' $1').split(/\s+/).filter((x) => x && !/^[؟?!]$/.test(x));
    const bad = (ws: string[]) => { let c = 0; for (let i = 1; i < ws.length; i++) if (!B.bi[ws[i - 1]]?.[ws[i]]) c++; return c; };
    if (bad(body)) any++;
    if (body.some((x) => x !== strip(x))) punct++;
    if (bad(body.map(strip))) anyClean++;
  }
  console.log(`${sn}: n=${n} any unseen pair ${any} | lines carrying attached punctuation ${punct} | unseen pairs with punctuation stripped ${anyClean}`);
}
