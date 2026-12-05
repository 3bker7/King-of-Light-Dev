import { readFileSync } from 'node:fs';
import { think } from './src/ai/noor-brain/Thought';
const rd = (p: string) => JSON.parse(readFileSync(p, 'utf8'));
const B = rd('/tmp/egy-lm-clean4.json'); const topics = rd('./src/ai/noor-brain/data/topic-lexicon.json'); const m = rd('./src/ai/noor-brain/data/thought.json');
const calm = { urgency: 0.3, fear: 0.1, closeness: 0.3, rank: 0.3, need: 0.3 };
const funcC = new Set(m.registers.colloquial.func);
const st: [string, any][] = [['calm', calm], ['frightened', { ...calm, fear: 0.9, need: 0.8, rank: 0.9 }], ['close', { ...calm, closeness: 0.95, urgency: 0.5, rank: 0 }]];
for (const [sn, s] of st) {
  let n = 0, coll = 0, sup = 0, supC = 0, nC = 0, supF = 0, nF = 0;
  for (let k = 0; k < 60; k++) {
    const u = think(m, { act: 'refuse', topic: 'tax', stance: -0.5 } as any, s, 81000 + k, topics.tax); if (!u) continue; n++;
    const body = u.text.split(/\s+/).filter(Boolean);
    const isColl = body.some((x) => funcC.has(x) && /^(مش|ده|دي|دا|ايه|إيه|ازاي|كده|بقى|عايز|عشان|خلاص|يعني|ماشي)$/.test(x));
    let seen = 0; for (let i = 1; i < body.length; i++) if (B.bi[body[i - 1]]?.[body[i]]) seen++;
    const r = body.length > 1 ? seen / (body.length - 1) : 1; sup += r;
    if (isColl) { coll++; supC += r; nC++; } else { supF += r; nF++; }
  }
  console.log(`${sn}: n=${n} colloquial-looking ${coll} (${(100*coll/n).toFixed(0)}%) | pair support all ${(sup/n).toFixed(2)} | colloquial ${(supC/Math.max(1,nC)).toFixed(2)} | formal ${(supF/Math.max(1,nF)).toFixed(2)}`);
}
