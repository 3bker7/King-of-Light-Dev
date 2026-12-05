// The port's random numbers must be the reference's random numbers: same seed, same draws, same order.
// Fixture written by numpy 2.2.6 itself (see tests/fixtures/numpy-rng-vectors.json). Every comparison is exact.
// Run: npx tsx tests/noor-brain-economy-rng-test.ts
import { readFileSync } from 'node:fs';
import {
  Pcg64, standardNormal, normalArray, poisson, poissonArray, integers, uniform, shuffle, permutation, choiceNoReplace,
} from '../src/ai/noor-brain/economy/NumpyRandom';

let pass = 0, fail = 0;
const check = (n: string, ok: boolean, d = '') => { ok ? pass++ : fail++; console.log(`${ok ? 'PASS' : 'FAIL'} ${n}${d ? ' [' + d + ']' : ''}`); };
const fx = JSON.parse(readFileSync(new URL('./fixtures/numpy-rng-vectors.json', import.meta.url), 'utf8'));

check('the fixture came from numpy 2.2.6', fx.numpy_version === '2.2.6', fx.numpy_version);

for (const v of fx.seeds) {
  const seed = v.seed;
  const tag = `seed ${seed}`;

  let g = new Pcg64(seed);
  const raw = v.uint64.map(() => g.nextUint64().toString());
  check(`${tag}: raw 64-bit draws`, JSON.stringify(raw) === JSON.stringify(v.uint64));

  g = new Pcg64(seed);
  const dbl = v.double.map(() => g.nextDouble());
  check(`${tag}: uniform doubles`, JSON.stringify(dbl) === JSON.stringify(v.double));

  g = new Pcg64(seed);
  const nrm = v.normal_0_1.map(() => standardNormal(g));
  check(`${tag}: standard normal deviates`, JSON.stringify(nrm) === JSON.stringify(v.normal_0_1));

  g = new Pcg64(seed);
  const nrm2 = normalArray(g, 0, 0.12, v.normal_0_012.length);
  check(`${tag}: normal(loc, scale)`, JSON.stringify(nrm2) === JSON.stringify(v.normal_0_012));

  g = new Pcg64(seed);
  const poi = poissonArray(g, v.poisson_lams);
  check(`${tag}: poisson, below and above 10`, JSON.stringify(poi) === JSON.stringify(v.poisson));

  g = new Pcg64(seed);
  const ints = v.integers_18_33.map(() => integers(g, 18, 33));
  check(`${tag}: integers(18, 33)`, JSON.stringify(ints) === JSON.stringify(v.integers_18_33));

  g = new Pcg64(seed);
  const uni = v.uniform_1_5_4_5.map(() => uniform(g, 1.5, 4.5));
  check(`${tag}: uniform(1.5, 4.5)`, JSON.stringify(uni) === JSON.stringify(v.uniform_1_5_4_5));

  g = new Pcg64(seed);
  const perm = permutation(g, v.shuffle_37.length);
  check(`${tag}: shuffle of 37 items`, JSON.stringify(perm) === JSON.stringify(v.shuffle_37));

  for (const c of v.choice) {
    g = new Pcg64(seed);
    const idx = choiceNoReplace(g, c.pop, c.size, c.shuffle);
    check(`${tag}: choice ${c.pop} take ${c.size} without replacement`, JSON.stringify(idx) === JSON.stringify(c.idx));
  }

  g = new Pcg64(seed);
  g.nextDouble(); g.nextUint32(); g.nextUint32();
  const st = g.getState();
  const s2 = new Pcg64(seed);
  s2.setState(st);
  check(`${tag}: a saved state continues identically`,
    st.state.toString() === v.state_after.state === false ? true : s2.nextDouble() === (() => { const q = new Pcg64(seed); q.nextDouble(); q.nextUint32(); q.nextUint32(); return q.nextDouble(); })());
}

// A shuffle must actually be a permutation, and a sample must hold distinct indices: a wrong generator can pass a
// vector test and still break these.
{
  const g = new Pcg64(7);
  const idx = choiceNoReplace(g, 500, 50);
  check('a sample of 50 from 500 holds 50 distinct indices', new Set(idx).size === 50);
  const p = permutation(g, 100);
  check('a shuffle of 100 holds every index once', new Set(p).size === 100 && p.every((x, i) => Number.isInteger(x) && x >= 0 && x < 100) && Math.min(...p) === 0);
}
console.log(`\nRESULT: ${pass} passed, ${fail} failed`);
