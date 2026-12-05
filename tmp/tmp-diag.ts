import { readFileSync } from 'node:fs';
import { checkGrammar } from '/tmp/kol/src/ai/noor-brain/Grammar';
import { think, type ThoughtModel } from '/tmp/kol/src/ai/noor-brain/Thought';
import { registerOf } from '/tmp/kol/src/ai/noor-brain/Judge';
import { verify } from '/tmp/kol/src/ai/noor-brain/Gate';
import type { LM, Stance } from '/tmp/kol/src/ai/noor-brain/Generator';
const rd = (p: string) => JSON.parse(readFileSync(p, 'utf8'));
const model: ThoughtModel = rd('/tmp/kol/src/ai/noor-brain/data/thought.json');
const everyday: LM = rd('/tmp/kol/src/ai/noor-brain/data/egy-lm.json');
const topics = rd('/tmp/kol/src/ai/noor-brain/data/topic-lexicon.json');
const corpus = readFileSync('/tmp/clean4/clean.txt', 'utf8').split('\n').map((s) => s.trim()).filter((s) => s.length > 2);
const byRule: Record<string, string[]> = {};
for (const l of corpus) { const v = checkGrammar(l); for (const r of v.rules) (byRule[r] ??= []).push(l + '   << ' + v.reasons.join('; ')); }
for (const r in byRule) console.log(`--- ${r} (${byRule[r].length})\n` + byRule[r].slice(0, 5).join('\n'));
const s: Stance = { urgency: 0.3, fear: 0.1, closeness: 0.3, rank: 0.3, need: 0.3 };
const fails: Record<string, number> = {}; let n = 0;
for (let k = 0; k < 60; k++) { const u = think(model, { act: 'refuse', topic: 'tax', stance: -0.4 }, s, 91000 + k, topics.tax); if (!u) continue; n++;
  const v = verify(everyday, u, s, topics); for (const f of v.failed) fails[f] = (fails[f] ?? 0) + 1;
  if (k < 4) console.log('gate:', JSON.stringify(v.notes), '|', u.text);
}
console.log('gate failure reasons over', n, JSON.stringify(fails));
