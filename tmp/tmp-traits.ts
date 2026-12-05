import { decide, type Dispositions, type Situation } from '/tmp/kol/src/ai/noor-brain/Self';
const makeRng = (seed: number) => { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; };
const traits: (keyof Dispositions)[] = ['fear', 'greed', 'loyalty', 'pride', 'patience', 'anger'];
const base: Dispositions = { fear: 0.5, greed: 0.5, loyalty: 0.5, pride: 0.5, patience: 0.5, anger: 0.5 };
const rng = makeRng(20261205);
const situations: Situation[] = Array.from({ length: 2000 }, () => ({ pressure: rng(), gain: rng(), insult: rng(), risk: rng() }));
const tally: Record<string, number> = {};
for (const s of situations) tally[decide(base, s)] = (tally[decide(base, s)] ?? 0) + 1;
console.log('decisions at the neutral man:', JSON.stringify(tally));
for (const t of traits) {
  let changed = 0;
  const to: Record<string, number> = {};
  for (const s of situations) {
    const lo = { ...base, [t]: 0.2 }, hi = { ...base, [t]: 0.8 };
    const a = decide(lo, s), b = decide(hi, s);
    if (a !== b) { changed++; to[`${a}->${b}`] = (to[`${a}->${b}`] ?? 0) + 1; }
  }
  console.log(`${t}: ${changed} of ${situations.length} decisions change between 0.2 and 0.8`, JSON.stringify(Object.entries(to).sort((x, y) => y[1] - x[1]).slice(0, 3)));
}
// loyalty: silent when nobody he has taken on is in the situation, loud when someone is
{
  const withAlly: Situation[] = Array.from({ length: 2000 }, () => ({ pressure: rng(), gain: rng(), insult: rng(), risk: rng(), forWhom: 0.6 + rng() * 0.4 }));
  let changed = 0; const to: Record<string, number> = {};
  for (const s of withAlly) { const a = decide({ ...base, loyalty: 0.2 }, s), b = decide({ ...base, loyalty: 0.8 }, s); if (a !== b) { changed++; to[`${a}->${b}`] = (to[`${a}->${b}`] ?? 0) + 1; } }
  console.log(`loyalty with an ally in it (forWhom 0.6-1.0): ${changed} of 2000 change between 0.2 and 0.8`, JSON.stringify(Object.entries(to).sort((x, y) => y[1] - x[1]).slice(0, 3)));
  let ch2 = 0; for (const s of situations) if (decide({ ...base, loyalty: 0.2 }, { ...s, forWhom: 0 }) !== decide({ ...base, loyalty: 0.8 }, { ...s, forWhom: 0 })) ch2++;
  console.log(`loyalty with nobody he holds in it (forWhom 0): ${ch2} of 2000 change`);
}
// and loyalty, which decide() never reads: check it honestly
const l0 = decide({ ...base, loyalty: 0 }, situations[0]), l1 = decide({ ...base, loyalty: 1 }, situations[0]);
console.log('loyalty is read by decide():', traits.includes('loyalty') && Object.keys(base).includes('loyalty') ? 'in the record' : 'no', '| same decision at 0 and 1:', l0 === l1);
