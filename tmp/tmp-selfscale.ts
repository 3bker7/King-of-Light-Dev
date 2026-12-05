import { newMind } from './src/ai/noor-brain/Dialogue';
import { dispositionsOf, dreamOf, decide, agendaOf } from './src/ai/noor-brain/Self';
const SEED = 4242;
const kinds: Record<string, number> = {};
let n = 0, diff = 0;
const sum = { fear: 0, greed: 0, loyalty: 0, pride: 0, patience: 0, anger: 0 };
const situations = [
  { pressure: 0.7, gain: 0.25, insult: 0.1, risk: 0.3 },
  { pressure: 0.5, gain: 0.6, insult: 0.0, risk: 0.2 },
  { pressure: 0.3, gain: 0.2, insult: 0.7, risk: 0.4 },
  { pressure: 0.9, gain: 0.1, insult: 0.2, risk: 0.8 },
];
for (let id = 1; id <= 400; id++) {
  const m = newMind(id, SEED); const d = dispositionsOf(m, SEED); n++;
  for (const k of Object.keys(sum) as (keyof typeof sum)[]) sum[k] += d[k];
  const dr = dreamOf(m, SEED, 100); kinds[dr.kind] = (kinds[dr.kind] ?? 0) + 1;
  for (const s of situations) if (decide(d, s) !== decide({ ...d, patience: d.patience > 0.5 ? 0.05 : 0.95 }, s)) diff++;
  const ag = agendaOf(dr, 100); if (ag.length !== 3) throw new Error('bad agenda');
}
for (const k of Object.keys(sum) as (keyof typeof sum)[]) console.log(`${k}: mean ${(sum[k] / n).toFixed(2)}`);
console.log('dreams', JSON.stringify(kinds));
console.log(`decisions that change when only patience is flipped: ${diff} of ${n * situations.length}`);
