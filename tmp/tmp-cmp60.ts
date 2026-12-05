import { readFileSync } from 'node:fs';
import { think } from './src/ai/noor-brain/Thought';
import { registerOf, pairSupport } from './src/ai/noor-brain/Judge';
import { verifyMeaning } from './src/ai/noor-brain/GateMeaning';
const rd = (p: string) => JSON.parse(readFileSync(p, 'utf8'));
const topics = rd('./src/ai/noor-brain/data/topic-lexicon.json');
const everyday = rd('/tmp/egy-lm-clean4.json');
const calm = { urgency: 0.3, fear: 0.1, closeness: 0.3, rank: 0.3, need: 0.3 };
const states: [string, any, number][] = [
  ['calm', calm, 200],
  ['frightened to the king', { ...calm, fear: 0.9, need: 0.8, rank: 0.9, toKing: true }, 200],
  ['close friend', { ...calm, closeness: 0.95, urgency: 0.5, rank: 0 }, 200],
  ['hurried', { ...calm, urgency: 0.95 }, 200],
];
function run(label: string, modelPath: string, formalPath: string) {
  const m = rd(modelPath), F = rd(formalPath);
  console.log(`\n== ${label}`);
  for (const [sn, s, N] of states) {
    let n = 0, words = 0, ok = 0, formal = 0, supV = 0, supF = 0, nF = 0;
    for (let k = 0; k < N; k++) {
      const u = think(m, { act: 'refuse', topic: 'tax', stance: -0.5 } as any, s, 81000 + k, topics.tax); if (!u) continue; n++;
      words += u.words; if (verifyMeaning(m, F, u, s, topics).pass) ok++;
      const reg = registerOf(u.text);
      if (reg === 'formal') { formal++; nF++; supF += pairSupport(F, u.text); }
      supV += pairSupport(reg === 'everyday' ? everyday : F, u.text);
    }
    console.log(`  ${sn} (n=${n}): words ${(words / n).toFixed(1)} | meaning ${ok}/${n} | formal ${formal}/${n} (${(100 * formal / n).toFixed(0)}%) | pairs on its own judge ${(supV / n).toFixed(3)} | pairs of the formal lines on the formal judge ${(supF / Math.max(1, nF)).toFixed(3)}`);
  }
}
run('A: 44-scene tables, 44-scene judge', './src/ai/noor-brain/data/thought.json', './src/ai/noor-brain/data/egy-lm-formal.json');
run('B: 44-scene tables, 60-scene judge', './src/ai/noor-brain/data/thought.json', '/tmp/egy-lm-formal60.json');
run('C: 60-scene tables, 60-scene judge', '/tmp/m-formalplus60.json', '/tmp/egy-lm-formal60.json');
run('D: 60-scene tables, 44-scene judge', '/tmp/m-formalplus60.json', './src/ai/noor-brain/data/egy-lm-formal.json');
