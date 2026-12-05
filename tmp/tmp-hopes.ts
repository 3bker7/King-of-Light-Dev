import { hopesOf, reconsider, pullFromHopes, decide, decideWithSelf, agendaOf, dreamOf, newTraitBook, throughEventsInto, changesOf, type Situation } from './src/ai/noor-brain/Self';
import { newMind } from './src/ai/noor-brain/Dialogue';
const rng = (seed: number) => { let x = seed >>> 0 || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; };
const r2 = rng(777);
const sits: Situation[] = Array.from({ length: 10000 }, () => ({ pressure: r2(), gain: r2(), insult: r2(), risk: r2() }));
const SEED = 4242;
const counts = { active: 0, total: 0, overThree: 0, belowFloor: 0 };
for (let id = 1; id <= 200; id++) {
  const m = newMind(id, SEED);
  const hs = hopesOf(m, SEED, 100);
  counts.total += hs.length;
  const act = hs.filter((h) => h.active);
  counts.active += act.length;
  if (act.length > 3) counts.overThree++;
  if (act.some((h) => h.strength < 20)) counts.belowFloor++;
}
console.log(`200 men: ${counts.total} hopes carried, ${counts.active} active, never more than three at once: ${counts.overThree === 0}, never an active hope under 20: ${counts.belowFloor === 0}`);
const m = newMind(7, SEED);
const hs = hopesOf(m, SEED, 100);
console.log('one man\'s hopes:', hs.map((h) => `${h.kind} s${h.strength} u${h.urgency} f${h.feasibility} ${h.active ? 'active' : 'quiet'}`).join(' | '));
const dream = dreamOf(m, SEED, 100);
const agenda = agendaOf(dream, 100);
const topic = (['land', 'trade', 'faith', 'king', 'kin', 'general'] as const).find((t) => t === 'land')!;
// pull with three hopes, then with one: same cap
const p3 = pullFromHopes(hs, agenda, 'land', 100, false);
const p1 = pullFromHopes(hs.slice(0, 1), agenda, 'land', 100, false);
console.log('pull with three hopes:', JSON.stringify(p3), '| with one:', JSON.stringify(p1));
// survival: a non-urgent hope does not pull, an urgent one does
const soft = [{ ...hs[0], kind: 'land' as const, strength: 90, urgency: 40, lastConsidered: 0, active: true }];
const hard = [{ ...soft[0], urgency: 80 }];
console.log('survival situation, hope urgency 40:', JSON.stringify(pullFromHopes(soft, agenda, 'land', 100, true)), '| urgency 80:', JSON.stringify(pullFromHopes(hard, agenda, 'land', 100, true)));
// reconsideration: not twice inside three months
let h2 = hs;
const a1 = reconsider(h2, hs[0].id, 100); h2 = a1.hopes;
const a2 = reconsider(h2, hs[0].id, 102); h2 = a2.hopes;
const a3 = reconsider(h2, hs[0].id, 103); h2 = a3.hopes;
console.log('comes back to the same hope at month 100:', a1.allowed, '| at 102:', a2.allowed, '| at 103:', a3.allowed);
console.log('and while he has just been on it, it does not pull:', JSON.stringify(pullFromHopes(h2, agenda, 'land', 102, false)));
// what the cap does to decisions: three fitting hopes against none
const plain = sits.map((s) => decide({ fear: 0.5, greed: 0.5, loyalty: 0.5, pride: 0.5, patience: 0.5, anger: 0.5 }, s));
const withPull = sits.map((s) => decideWithSelf({ fear: 0.5, greed: 0.5, loyalty: 0.5, pride: 0.5, patience: 0.5, anger: 0.5 }, s, p3));
let ch = 0, away = 0;
for (let i = 0; i < sits.length; i++) if (withPull[i] !== plain[i]) { ch++; if (withPull[i] !== 'agree' && withPull[i] !== 'ask') away++; }
console.log(`three hopes at once change ${ch} of 10000 decisions, ${away} away from agreeing or asking`);
// the book keeps every change and can answer why
const book = newTraitBook();
const evs = Array.from({ length: 4 }, (_, i) => ({ id: i + 1, kind: 'waitedAndGained' as const, month: 10 + i * 3, cause: 'the grain held' }));
const run = throughEventsInto(book, { fear: 0.5, greed: 0.5, loyalty: 0.5, pride: 0.5, patience: 0.5, anger: 0.5 }, evs);
console.log(`book holds ${book.entries.length} changes; the patience ones: ${changesOf(book, 'patience').length}, reasons: ${changesOf(book, 'patience').map((c) => c.reason).join(' / ')}; patience now ${run.d.patience.toFixed(3)}`);
