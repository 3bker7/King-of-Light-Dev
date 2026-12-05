import { decide, fitOf, agendaOf, dispositionsOf, type Dispositions, type Situation, type Act } from './src/ai/noor-brain/Self';
const makeRng = (seed: number) => { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; };
const d: Dispositions = { fear: 0.5, greed: 0.5, loyalty: 0.5, pride: 0.5, patience: 0.5, anger: 0.5 };
const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
const sitsOf = (seed: number, n: number): Situation[] => { const r = makeRng(seed); return Array.from({ length: n }, () => ({ pressure: r(), gain: r(), insult: r(), risk: r() })); };
function withWant(d: Dispositions, s: Situation, want: number): Act {
  const terms: Record<string, number[]> = {
    refuse: [s.pressure * (1 - d.patience) * 1.2, s.insult * (0.4 + d.anger), d.pride * 0.4 * s.pressure],
    ask: [s.pressure * (d.patience + want) * 1.4, s.risk * 0.3],
    agree: [(s.gain + want) * (0.3 + d.greed), (1 - s.pressure) * 0.3, (s.forWhom ?? 0) * (0.3 + d.loyalty)],
    plead: [s.risk * (0.4 + d.fear), s.pressure * d.fear * 0.5],
    warn: [s.insult * (0.3 + d.anger) * (0.5 + d.pride), (s.forWhom ?? 0) * d.loyalty * 0.6],
  };
  let b: Act = 'agree', w = -1;
  for (const k of Object.keys(terms)) { const v = terms[k].reduce((a, x) => a + x, 0) / terms[k].length; if (v > w) { w = v; b = k as Act; } }
  return b;
}
const tallyOf = (a: Act[]) => a.reduce((m: Record<string, number>, k) => ((m[k] = (m[k] ?? 0) + 1), m), {});
const mind = (id: number) => ({ id, traits: { ambition: 0.3, generosity: 0.2, honesty: 0.5, piety: 0.6, sociability: 0.5 }, wealth: 300, standing: 0.2, age: 32 } as any);
const landDream = { kind: 'land' as const, target: 500, since: 100, progress: 0.1 };
const tradeDream = { kind: 'trade' as const, target: 900, since: 100, progress: 0.1 };
const agenda = agendaOf(landDream, 100);
const landP = fitOf(landDream, agenda, 'land'), tradeP = fitOf(tradeDream, agenda, 'land');
for (const n of [2000, 10000]) {
  const sits = sitsOf(777, n);
  const plain = sits.map((s) => decide(d, s));
  console.log(`n=${n} plain`, JSON.stringify(tallyOf(plain)));
  for (const scale of [0.15]) {
    const wantOf = (p: any) => scale * clamp01(clamp01(p.dreamStrength) * clamp01(p.dreamFit) * 0.6 + clamp01(p.taskFit) * 0.4);
    const wl = wantOf(landP), wt = wantOf(tradeP);
    const land = sits.map((s) => withWant(d, s, wl)), trade = sits.map((s) => withWant(d, s, wt));
    let ch = 0, chT = 0, diff = 0, up = 0, down = 0;
    for (let i = 0; i < n; i++) { if (land[i] !== plain[i]) { ch++; if (land[i] === 'agree' || land[i] === 'ask') up++; else down++; } if (trade[i] !== plain[i]) chT++; if (land[i] !== trade[i]) diff++; }
    console.log(`  want=${wl.toFixed(3)} land: changed ${ch} (towards agree/ask ${up}, away ${down})`, JSON.stringify(tallyOf(land)), '| other dream', chT, '| dreams differ', diff);
  }
}
