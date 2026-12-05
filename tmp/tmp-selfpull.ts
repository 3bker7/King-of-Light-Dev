import { readFileSync } from 'node:fs';
import { decide, decideWithSelf, fitOf, dreamOf, agendaOf, dispositionsOf, type Dispositions, type Situation } from './src/ai/noor-brain/Self';
const rd = (p: string) => JSON.parse(readFileSync(p, 'utf8'));
const makeRng = (seed: number) => { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; };
const base: Dispositions = { fear: 0.5, greed: 0.5, loyalty: 0.5, pride: 0.5, patience: 0.5, anger: 0.5 };
const rng = makeRng(777);
const sits: Situation[] = Array.from({ length: 2000 }, () => ({ pressure: rng(), gain: rng(), insult: rng(), risk: rng() }));
// a man with a dream about land, one about trade, and one carrying nothing
const mind = (id: number) => ({ id, traits: { ambition: 0.3, generosity: 0.2, honesty: 0.5, piety: 0.6, sociability: 0.5 }, wealth: 300, standing: 0.2, age: 32 } as any);
const d = dispositionsOf(mind(1), 99);
const landDream = { kind: 'land' as const, target: 500, since: 100, progress: 0.1 };
const tradeDream = { kind: 'trade' as const, target: 900, since: 100, progress: 0.1 };
const agenda = agendaOf(landDream, 100);
const landPull = fitOf(landDream, agenda, 'land');
const tradePull = fitOf(tradeDream, agenda, 'land');
const noPull = null;
let changed = 0, changedTrade = 0, diffKinds = 0;
const tally: Record<string, number> = {};
for (const s of sits) {
  const a = decide(d, s), b = decideWithSelf(d, s, landPull), c = decideWithSelf(d, s, tradePull), n = decideWithSelf(d, s, noPull);
  if (a !== b) changed++;
  if (a !== c) changedTrade++;
  if (b !== c) diffKinds++;
  tally[b] = (tally[b] ?? 0) + 1;
  if (n !== a) throw new Error('no pull must equal the plain decision');
}
console.log(`a dream that fits this situation changes the decision in ${changed} of 2000; a dream about something else changes it in ${changedTrade}; two men with different dreams decide differently in ${diffKinds}`);
console.log('decisions with a fitting dream:', JSON.stringify(tally));
console.log('land pull', JSON.stringify(landPull), 'trade pull', JSON.stringify(tradePull));
