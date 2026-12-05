import { readFileSync } from 'node:fs';
import { think } from './src/ai/noor-brain/Thought';
import { verifyMeaning } from './src/ai/noor-brain/GateMeaning';
import type { LM, Stance } from './src/ai/noor-brain/Generator';
const rd = (p: string) => JSON.parse(readFileSync(p, 'utf8'));
const B: LM = rd('/tmp/egy-lm-clean4.json');
const topics = rd('./src/ai/noor-brain/data/topic-lexicon.json');
const m = rd('/tmp/thought-big.json');
const calm: Stance = { urgency: 0.3, fear: 0.1, closeness: 0.3, rank: 0.3, need: 0.3 };
const states: [string, Stance][] = [['calm', calm], ['hurried', { ...calm, urgency: 0.95 }], ['frightened to the king', { ...calm, fear: 0.9, need: 0.8, rank: 0.9 }], ['close friend', { ...calm, closeness: 0.95, urgency: 0.5, rank: 0 }]];
for (const [sn, s] of states) {
  const fails: Record<string, number> = {}; const ex: string[] = [];
  for (let k = 0; k < 60; k++) {
    const u = think(m, { act: 'refuse', topic: 'tax', stance: -0.5 }, s, 81000 + k, topics.tax); if (!u) continue;
    const r: any = verifyMeaning(m, B, u, s, topics);
    if (!r.pass) for (const c of r.failed ?? []) fails[c] = (fails[c] ?? 0) + 1;
    if (ex.length < 2 && r.failed?.length) ex.push(`${u.text}  <<${r.failed.join(',')}>>`);
  }
  console.log(`${sn}: ${JSON.stringify(fails)}`);
  for (const e of ex) console.log('   ' + e);
}
