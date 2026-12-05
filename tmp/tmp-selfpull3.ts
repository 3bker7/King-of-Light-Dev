import { decide, fitOf, agendaOf, dispositionsOf, type Dispositions, type Situation, type Act } from './src/ai/noor-brain/Self';
const makeRng = (seed: number) => { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; };
const base: Dispositions = { fear: 0.5, greed: 0.5, loyalty: 0.5, pride: 0.5, patience: 0.5, anger: 0.5 };
const rng = makeRng(777);
const sits: Situation[] = Array.from({ length: 2000 }, () => ({ pressure: rng(), gain: rng(), insult: rng(), risk: rng() }));
const mind = (id: number) => ({ id, traits: { ambition: 0.3, generosity: 0.2, honesty: 0.5, piety: 0.6, sociability: 0.5 }, wealth: 300, standing: 0.2, age: 32 } as any);
const d = dispositionsOf(mind(1), 99);
const landDream = { kind: 'land' as const, target: 500, since: 100, progress: 0.1 };
const tradeDream = { kind: 'trade' as const, target: 900, since: 100, progress: 0.1 };
const agenda = agendaOf(landDream, 100);
const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
const plain = sits.map((s) => decide(d, s));
const tallyOf = (a: Act[]) => a.reduce((m: Record<string, number>, k) => ((m[k] = (m[k] ?? 0) + 1), m), {});
console.log('plain                ', JSON.stringify(tallyOf(plain)));
for (const scale of [0.15, 0.3, 0.5]) {
  const landP = fitOf(landDream, agenda, 'land'), tradeP = fitOf(tradeDream, agenda, 'land');
  const wantOf = (p: any) => scale * clamp01(clamp01(p.dreamStrength) * clamp01(p.dreamFit) * 0.6 + clamp01(p.taskFit) * 0.4);
  const run = (p: any) => { const w = wantOf(p); return sits.map((s) => decide({ ...d, patience: clamp01(d.patience + w) }, { ...s, gain: clamp01(s.gain + w) })); };
  const land = run(landP), trade = run(tradeP);
  let ch = 0, chT = 0, diff = 0;
  for (let i = 0; i < sits.length; i++) { if (land[i] !== plain[i]) ch++; if (trade[i] !== plain[i]) chT++; if (land[i] !== trade[i]) diff++; }
  console.log(`want<=${scale} (land)  `, 'changed', String(ch).padStart(4), JSON.stringify(tallyOf(land)), '| other dream changed', chT, '| two dreams differ', diff);
}
