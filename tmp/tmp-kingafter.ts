import { readFileSync } from 'node:fs';
import { think } from './src/ai/noor-brain/Thought';
import { registerOf } from './src/ai/noor-brain/Judge';
import { newMind, KING, respond, type Context } from './src/ai/noor-brain/Dialogue';
import { fearOf, respectFor, taboo } from './src/ai/noor-brain/Morals';
import { deferenceOf, standingTo } from './src/ai/noor-brain/Deference';
const rd = (p: string) => JSON.parse(readFileSync(p, 'utf8'));
const m = rd('./src/ai/noor-brain/data/thought.json'); const topics = rd('./src/ai/noor-brain/data/topic-lexicon.json');
console.log('--- 1. register to the king by closeness');
for (const cl of [0.2, 0.6, 0.95]) {
  const s = { urgency: 0.4, fear: 0.4, closeness: cl, rank: 0.95, need: 0.5, toKing: true };
  let n = 0, form = 0, words = 0;
  for (let k = 0; k < 100; k++) { const u = think(m, { act: 'plead', topic: 'tax', stance: -0.4 } as any, s as any, 71000 + k, topics.tax); if (!u) continue; n++; if (registerOf(u.text) === 'formal') form++; words += u.words; }
  console.log(`closeness ${cl}: ${form}/${n} formal (${(100*form/n).toFixed(0)}%), mean ${(words/n).toFixed(1)} words`);
}
console.log('--- 2. fear and respect for the player');
const mind = newMind(5, 1);
for (const st of [0.4, 0.7, 1.0]) console.log(`kingdom standing ${st}: standing used ${standingTo(KING, st).toFixed(2)} | fear ${fearOf(0.7, standingTo(KING, st), 0.3).toFixed(2)} | respect ${respectFor(mind.moral, undefined, standingTo(KING, st)).toFixed(2)} | deference ${deferenceOf(mind, st).toFixed(2)}`);
console.log('--- 3. may he insult the player?');
for (const st of [0.4, 0.79, 1.0]) console.log(`standing ${st}: is-player ${JSON.stringify(taboo({ ...mind.moral, authority: 0.9 }, 'insult', 'tax', st, mind.standing, true))} | not-player ${JSON.stringify(taboo({ ...mind.moral, authority: 0.9 }, 'insult', 'tax', st, mind.standing, false))}`);
console.log('--- 4. contempt in what he does');
for (const st of [0.3, 1.0]) {
  const ctx: Context = { month: 30, seed: 7, listenerStanding: st, watched: 0 };
  const acts: Record<string, number> = {};
  for (let k = 0; k < 200; k++) { const p = newMind(100 + k, 7); const r = respond(p, KING, null, ctx); acts[r.act] = (acts[r.act] ?? 0) + 1; }
  console.log(`kingdom standing ${st}: acts ${JSON.stringify(acts)}`);
}
