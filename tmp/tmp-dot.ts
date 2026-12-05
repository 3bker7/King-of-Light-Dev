import { readFileSync } from 'node:fs';
import { think } from './src/ai/noor-brain/Thought';
const rd = (p: string) => JSON.parse(readFileSync(p, 'utf8'));
const B = rd('/tmp/egy-lm-clean4.json'); const topics = rd('./src/ai/noor-brain/data/topic-lexicon.json'); const m = rd('./src/ai/noor-brain/data/thought.json');
const calm = { urgency: 0.3, fear: 0.1, closeness: 0.3, rank: 0.3, need: 0.3 };
const st: [string, any][] = [['calm', calm], ['frightened', { ...calm, fear: 0.9, need: 0.8, rank: 0.9 }], ['close', { ...calm, closeness: 0.95, urgency: 0.5, rank: 0 }]];
for (const [sn, s] of st) {
  let failAll = 0, failNoDot = 0, n = 0, dots = 0;
  for (let k = 0; k < 60; k++) {
    const u = think(m, { act: 'refuse', topic: 'tax', stance: -0.5 } as any, s, 81000 + k, topics.tax); if (!u) continue; n++;
    const body = u.text.replace(/([؟?!])/g, ' $1').split(/\s+/).filter((x) => x && !/^[؟?!]$/.test(x));
    const pairs = (ws: string[]) => { let bad = 0; for (let i = 1; i < ws.length; i++) if (!B.bi[ws[i - 1]]?.[ws[i]]) bad++; return bad; };
    if (pairs(body)) failAll++;
    if (body.includes('.')) dots++;
    if (pairs(body.filter((x) => x !== '.'))) failNoDot++;
  }
  console.log(`${sn}: n=${n} lines with any unseen pair ${failAll} | lines with a full stop ${dots} | unseen pairs ignoring the full stop ${failNoDot}`);
}
