import { readFileSync } from 'node:fs';
import { think } from './src/ai/noor-brain/Thought';
import { verifyMeaning } from './src/ai/noor-brain/GateMeaning';
const rd = (p: string) => JSON.parse(readFileSync(p, 'utf8'));
const A = rd('./src/ai/noor-brain/data/egy-lm.json'); const topics = rd('./src/ai/noor-brain/data/topic-lexicon.json'); const m = rd('./src/ai/noor-brain/data/thought.json');
const func = new Set([...m.registers.colloquial.func, ...m.registers.formal.func]);
const s = { urgency: 0.3, fear: 0.9, closeness: 0.3, rank: 0.9, need: 0.8 };
for (let k = 0; k < 60; k++) {
  const u = think(m, { act: 'refuse', topic: 'tax', stance: -0.5 } as any, s as any, 81000 + k, topics.tax); if (!u) continue;
  const v = verifyMeaning(m, A, u, s as any, topics); if (v.pass) continue;
  const body = u.text.replace(/([؟?!])/g, ' $1').split(/\s+/).filter((x) => x && !/^[؟?!]$/.test(x));
  const bad: string[] = [];
  for (let i = 2; i < body.length; i++) if (func.has(body[i-2]) && func.has(body[i-1]) && func.has(body[i])) { const key = body[i-2]+' '+body[i-1]; if (!(m.registers.colloquial.skeleton[key]?.[body[i]] || m.registers.formal.skeleton[key]?.[body[i]])) bad.push(body.slice(i-2,i+1).join('/')); }
  if (bad.length) { console.log(u.text); console.log('   unseen triples:', bad.join('  '), '| note', v.notes.frame); break; }
}
