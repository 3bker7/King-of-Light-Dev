import { readFileSync } from 'node:fs';
import { think } from './src/ai/noor-brain/Thought';
const rd = (p: string) => JSON.parse(readFileSync(p, 'utf8'));
const B = rd('/tmp/egy-lm-clean4.json'); const topics = rd('./src/ai/noor-brain/data/topic-lexicon.json'); const m = rd('./src/ai/noor-brain/data/thought.json');
const calm = { urgency: 0.3, fear: 0.1, closeness: 0.3, rank: 0.3, need: 0.3 };
let shown = 0;
for (let k = 0; k < 12; k++) {
  const u = think(m, { act: 'refuse', topic: 'tax', stance: -0.5 } as any, calm as any, 81000 + k, topics.tax); if (!u) continue;
  const body = u.text.replace(/([؟?!])/g, ' $1').split(/\s+/).filter((x) => x && !/^[؟?!]$/.test(x));
  const bad: string[] = [];
  for (let i = 1; i < body.length; i++) if (!B.bi[body[i - 1]]?.[body[i]]) bad.push(body[i - 1] + '→' + body[i]);
  console.log(`${u.text}\n   unseen: ${bad.join('  ') || 'none'}`);
  if (++shown >= 6) break;
}
