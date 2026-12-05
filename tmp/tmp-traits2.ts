import { decide, throughEvents, afterEvent, dispositionsOf, type Dispositions, type Situation, type TraitEvent, type Act } from './src/ai/noor-brain/Self';
const makeRng = (seed: number) => { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; };
const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
const d0: Dispositions = { fear: 0.5, greed: 0.5, loyalty: 0.5, pride: 0.5, patience: 0.5, anger: 0.5 };
const r = makeRng(777);
const sits: Situation[] = Array.from({ length: 10000 }, () => ({ pressure: r(), gain: r(), insult: r(), risk: r() }));
const tallyOf = (a: Act[]) => a.reduce((m: Record<string, number>, k) => ((m[k] = (m[k] ?? 0) + 1), m), {});
const waited = (n: number): TraitEvent[] => Array.from({ length: n }, (_, i) => ({ id: i + 1, kind: 'waitedAndGained' as const, month: 10 + i * 3, cause: 'the grain held' }));
const plain = sits.map((s) => decide(d0, s));
console.log('no events:', JSON.stringify(d0), '| identical after an empty run:', JSON.stringify(throughEvents(d0, []).d) === JSON.stringify(d0));
for (const n of [1, 3, 10]) {
  const run = throughEvents(d0, waited(n));
  const acts = sits.map((s) => decide(run.d, s));
  let changed = 0, toAsk = 0;
  for (let i = 0; i < sits.length; i++) if (acts[i] !== plain[i]) { changed++; if (acts[i] === 'ask') toAsk++; }
  console.log(`after ${n} waits that paid: patience ${run.d.patience.toFixed(3)} (from ${d0.patience}) | decisions changed ${changed} of 10000, of them ${toAsk} became asking`, JSON.stringify(tallyOf(acts)));
  if (n === 1) console.log('  the change it wrote down:', JSON.stringify(run.changes[0]));
}
// what does not touch patience, does not move it
for (const kind of ['betrayed', 'humiliated', 'provoked', 'windfall', 'protected'] as const) {
  const one = afterEvent(d0, { id: 1, kind, month: 10, cause: 'x' });
  const moved = Object.keys(d0).filter((k) => (one.d as any)[k] !== (d0 as any)[k]);
  console.log(`${kind}: moves ${moved.join(',')} by ${one.change.points.toFixed(2)} points, capped at 5: ${Math.abs(one.change.points) <= 5}`);
}
// the cap bites: ten events in one month still cannot move a man more than the table allows per event
const many = throughEvents(d0, waited(40));
console.log('40 waits: patience', many.d.patience.toFixed(3), '| largest single move in points:', Math.max(...many.changes.map((c) => Math.abs(c.points))).toFixed(2));
// a man at the ceiling stops, does not wrap
const high = throughEvents({ ...d0, patience: 0.99 }, waited(3));
console.log('a patient man of 0.99 after 3 more: ', high.d.patience.toFixed(3), '| recorded moves', high.changes.map((c) => c.points.toFixed(2)).join(' '));
