// Self-check for intent-driven speech. Run: N=150 npx tsx tests/noor-brain-thought-test.ts
import { readFileSync } from 'node:fs';
import { think, type ThoughtModel } from '../src/ai/noor-brain/Thought';
import { verify } from '../src/ai/noor-brain/Gate';
import type { LM, Stance, Intent } from '../src/ai/noor-brain/Generator';
const rd = (p: string) => JSON.parse(readFileSync(new URL(p, import.meta.url), 'utf8'));
const model: ThoughtModel = rd('../src/ai/noor-brain/data/thought.json'), judge: LM = rd('../src/ai/noor-brain/data/egy-lm.json'), topics = rd('../src/ai/noor-brain/data/topic-lexicon.json');
let pass = 0, fail = 0; const check = (n: string, ok: boolean, d = '') => { ok ? pass++ : fail++; console.log(`${ok ? 'PASS' : 'FAIL'} ${n}${d ? ' [' + d + ']' : ''}`); };
const N = Number(process.env.N ?? 150);
const calm: Stance = { urgency: 0.3, fear: 0.1, closeness: 0.3, rank: 0.3, need: 0.3 };
const states: [string, Stance][] = [['calm, to a stranger', calm], ['hurried', { ...calm, urgency: 0.95 }], ['frightened, to the king', { ...calm, fear: 0.9, need: 0.8, rank: 0.9 }], ['close friend', { ...calm, closeness: 0.95, urgency: 0.5, rank: 0 }]];
const mean = (x: number[]) => x.reduce((a, b) => a + b, 0) / (x.length || 1);
const lens: Record<string, number[]> = {};
for (const topic of [undefined, 'tax']) {
  console.log(`\n=== topic ${topic ?? 'none'}: ${N} lines per state, through the unchanged gate ===`);
  for (const [name, s] of states) {
    const intent: Intent = { act: topic ? 'refuse' : 'tell', topic, stance: -0.5 };
    let ok = 0, n = 0; const failBy: Record<string, number> = {}; const good: string[] = [], bad: string[] = []; const L: number[] = [];
    for (let k = 0; k < N; k++) {
      const u = think(model, intent, s, 31000 + k, topic ? topics[topic] : []); if (!u) continue; n++; L.push(u.words);
      const v = verify(judge, u, s, topics);
      if (v.pass) { ok++; if (good.length < 10) good.push(u.text); } else { v.failed.forEach((f) => (failBy[f] = (failBy[f] ?? 0) + 1)); if (bad.length < 2) bad.push(`${u.text} <- ${v.failed.join('+')}`); }
    }
    if (!topic) lens[name] = L;
    console.log(`${name}: ${ok}/${n} pass (${(100 * ok / n).toFixed(1)}%), mean ${mean(L).toFixed(1)} words; failures ${JSON.stringify(failBy)}`);
    good.forEach((t) => console.log('   OK  ', t)); bad.forEach((t) => console.log('   FAIL', t));
  }
}
const [calmL, hurL, frL, clL] = Object.values(lens);
console.log(`\nmean words: calm ${mean(calmL).toFixed(1)}, hurried ${mean(hurL).toFixed(1)}, frightened to the king ${mean(frL).toFixed(1)}, close friend ${mean(clL).toFixed(1)}`);
check('urgency shortens speech', mean(hurL) < mean(calmL) - 0.5);
check('fear and need lengthen speech', mean(frL) > mean(calmL) + 1);
// the state changes WHAT is said, not only how much: compare the words used in two states for the same seeds
const words = (s: Stance, seed0: number) => { const set = new Set<string>(); for (let k = 0; k < 120; k++) { const u = think(model, { act: 'tell', stance: 0 }, s, seed0 + k); u?.text.split(' ').forEach((w) => set.add(w)); } return set; };
const A = words(calm, 1), B = words(states[2][1], 1), C = words(states[3][1], 1);
const jac = (x: Set<string>, y: Set<string>) => [...x].filter((w) => y.has(w)).length / new Set([...x, ...y]).size;
console.log(`word overlap (Jaccard): calm vs frightened-to-king ${jac(A, B).toFixed(2)}, calm vs close friend ${jac(A, C).toFixed(2)}`);
check('a different state uses different words, not only a different length', jac(A, B) < 0.6 && jac(A, C) < 0.6);
const near = think(model, { act: 'tell', stance: 0 }, calm, 5)!, far = think(model, { act: 'tell', stance: 0 }, { ...calm, fear: 0.9 }, 5)!;
check('the same seed with one thing changed in the state gives a different utterance', near.text !== far.text, `${near.text} | ${far.text}`);
check('deterministic: same state and seed gives the same utterance', think(model, { act: 'tell', stance: 0 }, calm, 5)!.text === near.text);
const g = think(model, { act: 'refuse', topic: 'tax', stance: -0.8, amount: 0.7 }, { urgency: 1, fear: 0, closeness: 1, rank: 0, need: 0 }, 9)!;
check('a grunt still carries what it refuses', g.words <= 3 && g.meaning.act === 'refuse' && g.meaning.topic === 'tax', `${g.text} -> ${JSON.stringify(g.meaning)}`);
let withTopic = 0, tot = 0; for (let k = 0; k < 200; k++) { const u = think(model, { act: 'refuse', topic: 'tax', stance: -1 }, { ...calm, need: 0.6 }, 800 + k, topics.tax); if (u && u.words >= 3) { tot++; if (u.text.split(' ').some((w) => topics.tax.includes(w))) withTopic++; } }
check('a line of three words or more carries a tax word when he means tax', withTopic / tot > 0.8, `${withTopic}/${tot}`);
console.log(`RESULT: ${pass} passed, ${fail} failed`);
