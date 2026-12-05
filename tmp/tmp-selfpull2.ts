import { decide, decideWithSelf, fitOf, agendaOf, dispositionsOf, type Dispositions, type Situation, type Act } from './src/ai/noor-brain/Self';
const makeRng = (seed: number) => { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; };
const base: Dispositions = { fear: 0.5, greed: 0.5, loyalty: 0.5, pride: 0.5, patience: 0.5, anger: 0.5 };
const rng = makeRng(777);
const sits: Situation[] = Array.from({ length: 2000 }, () => ({ pressure: rng(), gain: rng(), insult: rng(), risk: rng() }));
const mind = (id: number) => ({ id, traits: { ambition: 0.3, generosity: 0.2, honesty: 0.5, piety: 0.6, sociability: 0.5 }, wealth: 300, standing: 0.2, age: 32 } as any);
const d = dispositionsOf(mind(1), 99);
const landDream = { kind: 'land' as const, target: 500, since: 100, progress: 0.1 };
const agenda = agendaOf(landDream, 100);
const pull = fitOf(landDream, agenda, 'land');
const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
function score(d: Dispositions, s: Situation): Record<string, number> {
  const terms: Record<string, number[]> = {
    refuse: [s.pressure * (1 - d.patience) * 1.2, s.insult * (0.4 + d.anger), d.pride * 0.4 * s.pressure],
    ask: [s.pressure * d.patience * 1.4, s.risk * 0.3],
    agree: [s.gain * (0.3 + d.greed), (1 - s.pressure) * 0.3, (s.forWhom ?? 0) * (0.3 + d.loyalty)],
    plead: [s.risk * (0.4 + d.fear), s.pressure * d.fear * 0.5],
    warn: [s.insult * (0.3 + d.anger) * (0.5 + d.pride), (s.forWhom ?? 0) * d.loyalty * 0.6],
  };
  const out: Record<string, number> = {};
  for (const k of Object.keys(terms)) out[k] = terms[k].reduce((a, b) => a + b, 0) / terms[k].length;
  return out;
}
const pick = (o: Record<string, number>): Act => { let b: Act = 'agree', w = -1; for (const k of Object.keys(o)) if (o[k] > w) { w = o[k]; b = k as Act; } return b; };
const want = 0.15 * clamp01(pull.dreamStrength * pull.dreamFit * 0.6 + pull.taskFit * 0.4);
const variants: [string, (o: Record<string, number>) => Record<string, number>][] = [
  ['plain', (o) => o],
  ['absolute +0.15', (o) => ({ ...o, agree: clamp01(o.agree + want), ask: clamp01(o.ask + want) })],
  ['proportional x1.15', (o) => ({ ...o, agree: clamp01(o.agree * (1 + want)), ask: clamp01(o.ask * (1 + want)) })],
  ['proportional x1.5', (o) => ({ ...o, agree: clamp01(o.agree * 1.5), ask: clamp01(o.ask * 1.5) })],
];
const plainActs = sits.map((s) => pick(score(d, s)));
for (const [name, f] of variants) {
  const tally: Record<string, number> = {}; let changed = 0;
  for (let i = 0; i < sits.length; i++) { const a = pick(f(score(d, sits[i]))); tally[a] = (tally[a] ?? 0) + 1; if (a !== plainActs[i]) changed++; }
  console.log(name.padEnd(20), 'changed', String(changed).padStart(4), JSON.stringify(tally));
}
console.log('want =', want.toFixed(4), '| shipped decideWithSelf matches absolute variant:', sits.every((s) => decideWithSelf(d, s, pull) === pick({ ...score(d, s), agree: clamp01(score(d, s).agree + want), ask: clamp01(score(d, s).ask + want) })), '| no-pull equals plain:', sits.every((s) => decideWithSelf(d, s, null) === decide(d, s)));
