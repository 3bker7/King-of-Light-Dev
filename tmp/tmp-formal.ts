import { readFileSync } from 'node:fs';
import { think } from './src/ai/noor-brain/Thought';
import { verifyMeaning } from './src/ai/noor-brain/GateMeaning';
const rd = (p: string) => JSON.parse(readFileSync(p, 'utf8'));
const B = rd(process.env.JUDGE ?? '/tmp/egy-lm-clean4.json'); const topics = rd('./src/ai/noor-brain/data/topic-lexicon.json');
const calm = { urgency: 0.3, fear: 0.1, closeness: 0.3, rank: 0.3, need: 0.3 };
const states: [string, any][] = [['calm', calm], ['hurried', { ...calm, urgency: 0.95 }], ['frightened to the king', { ...calm, fear: 0.9, need: 0.8, rank: 0.9 }], ['close friend', { ...calm, closeness: 0.95, urgency: 0.5, rank: 0 }]];
for (const f of process.argv.slice(2)) {
  const m = rd(f);
  const funcC = new Set(m.registers.colloquial.func);
  const out: string[] = [];
  for (const [sn, s] of states) {
    let n = 0, mean = 0, ok = 0, sup = 0, nF = 0, supF = 0;
    for (let k = 0; k < 60; k++) {
      const u = think(m, { act: 'refuse', topic: 'tax', stance: -0.5 } as any, s, 81000 + k, topics.tax); if (!u) continue; n++;
      mean += u.words; if (verifyMeaning(m, B, u, s, topics).pass) ok++;
      const body = u.text.split(/\s+/).filter(Boolean);
      const isColl = body.some((x: string) => funcC.has(x) && /^(مش|ده|دي|دا|ايه|إيه|ازاي|كده|بقى|عايز|عشان|خلاص|يعني|ماشي)$/.test(x));
      let seen = 0; for (let i = 1; i < body.length; i++) if (B.bi[body[i - 1]]?.[body[i]]) seen++;
      const r = body.length > 1 ? seen / (body.length - 1) : 1; sup += r;
      if (!isColl) { nF++; supF += r; }
    }
    out.push(`${sn}: words ${(mean / n).toFixed(1)} | meaning ${ok}/${n} | support all ${(sup / n).toFixed(2)} | formal lines ${nF}/${n}, support ${(supF / Math.max(1, nF)).toFixed(2)}`);
  }
  console.log(`\n== ${f}\n  ` + out.join('\n  '));
}
