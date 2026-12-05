/**
 * NumpyRandom.ts - the reference layer's random numbers, reproduced exactly in TypeScript. NEW FILE.
 *
 * Why this file exists: the economy reference (economy/kingdom_economy/, Python) draws every random choice from
 * numpy.random.default_rng(seed), which is numpy's PCG64 generator. "The port must reproduce the reference's numbers
 * for the same seed and settings" is only possible if the port draws the same numbers in the same order. So this file
 * is a line-by-line transcription of the parts of numpy 2.2.6 the reference engine actually uses.
 *
 * Sources, one per function, from the numpy 2.2.6 release source:
 *   - PCG64 XSL-RR 128/64 state step and output: numpy/random/src/pcg64/pcg64.h, pcg64.c
 *   - seeding: numpy/random/bit_generator.pyx (SeedSequence.mix_entropy, hashmix, mix, generate_state),
 *     with pcg64_set_seed from pcg64.c
 *   - next_double: numpy/random/_common.pxd, (rnd >> 11) * (1.0 / 9007199254740992.0)
 *   - standard normal: numpy/random/src/distributions/distributions.c, random_standard_normal (ziggurat, tables in
 *     NumpyZiggurat.ts)
 *   - poisson: same file, random_poisson / random_poisson_mult / random_poisson_ptrs (Hoermann's transformed rejection),
 *     and random_loggam for the tail
 *   - bounded integers: same file, random_bounded_uint64 with Lemire's algorithm (arXiv 1805.10941)
 *   - random_interval: same file, random_interval (masked rejection)
 *   - shuffle, permutation and choice(replace=False): numpy/random/_generator.pyx. Note that Generator.shuffle uses
 *     random_interval while the internal _shuffle_int used by choice uses random_bounded_uint64; both are here, because
 *     they give different permutations from the same state.
 *
 * How it was checked: tests/noor-brain-economy-rng-test.ts replays tests/fixtures/numpy-rng-vectors.json, which was
 * written by numpy 2.2.6 itself (six seeds, every method below). Every value must match exactly, not approximately.
 *
 * 128-bit arithmetic is done with BigInt, so it is exact. The state is a BigInt pair (state, inc) exactly as numpy
 * stores it. Nothing here is tuned or approximated: a different constant would be a different generator.
 */

import {
  ZIGGURAT_KI, ZIGGURAT_WI, ZIGGURAT_FI, ZIGGURAT_NOR_R, ZIGGURAT_NOR_INV_R,
} from './NumpyZiggurat';

const M32 = 0xffffffffn;
const M64 = (1n << 64n) - 1n;
const M128 = (1n << 128n) - 1n;
/** PCG_DEFAULT_MULTIPLIER_128 */
const PCG_MULT = 0x2360ed051fc65da44385df649fccf645n;

/** SeedSequence constants, bit_generator.pyx */
const INIT_A = 0x43b0d7e5;
const MULT_A = 0x931e8875;
const INIT_B = 0x8b51f9dd;
const MULT_B = 0x58f38ded;
const MIX_MULT_L = 0xca01f9dd;
const MIX_MULT_R = 0x4973f715;
const XSHIFT = 16;
const POOL_SIZE = 4;

/** 32-bit unsigned multiply, exact: Math.imul keeps the low 32 bits. */
const mul32 = (a: number, b: number): number => Math.imul(a, b) >>> 0;

/** bit_generator.pyx hashmix: the multiplier walks as it goes, so hash_const is input-output. */
function hashmix(value: number, hashConst: { v: number }): number {
  let v = (value ^ hashConst.v) >>> 0;
  hashConst.v = mul32(hashConst.v, MULT_A);
  v = mul32(v, hashConst.v);
  return (v ^ (v >>> XSHIFT)) >>> 0;
}

/** bit_generator.pyx mix */
function mix(x: number, y: number): number {
  const r = (Math.imul(MIX_MULT_L, x | 0) - Math.imul(MIX_MULT_R, y | 0)) >>> 0;
  return (r ^ (r >>> XSHIFT)) >>> 0;
}

/** SeedSequence(entropy).generate_state(nWords) for a single non-negative integer entropy, as the reference seeds it. */
export function seedSequenceWords(entropy: number | bigint, nWords: number): number[] {
  const ent: number[] = [];
  let e = BigInt(entropy);
  if (e < 0n) throw new Error('numpy SeedSequence: entropy must not be negative');
  while (e > 0n) { ent.push(Number(e & M32)); e >>= 32n; }
  if (ent.length === 0) ent.push(0);
  const pool = new Array<number>(POOL_SIZE).fill(0);
  const hc = { v: INIT_A };
  for (let i = 0; i < POOL_SIZE; i++) pool[i] = hashmix(i < ent.length ? ent[i] : 0, hc);
  for (let src = 0; src < POOL_SIZE; src++) {
    for (let dst = 0; dst < POOL_SIZE; dst++) {
      if (src !== dst) pool[dst] = mix(pool[dst], hashmix(pool[src], hc));
    }
  }
  for (let src = POOL_SIZE; src < ent.length; src++) {
    for (let dst = 0; dst < POOL_SIZE; dst++) pool[dst] = mix(pool[dst], hashmix(ent[src], hc));
  }
  const out: number[] = [];
  let hc2 = INIT_B;
  for (let i = 0; i < nWords; i++) {
    let v = pool[i % POOL_SIZE];
    v = (v ^ hc2) >>> 0;
    hc2 = mul32(hc2, MULT_B);
    v = mul32(v, hc2);
    out.push((v ^ (v >>> XSHIFT)) >>> 0);
  }
  return out;
}

/** The generator state, in the same shape numpy's bit_generator.state exposes. */
export interface Pcg64State {
  state: bigint;
  inc: bigint;
  hasUint32: boolean;
  uinteger: number;
}

/**
 * numpy's PCG64: a 128-bit linear congruential generator with an XSL-RR output function.
 * Same seeding, same step, same output as numpy 2.2.6, so the draws are identical.
 */
export class Pcg64 {
  private st: bigint;
  private inc: bigint;
  private hasUint32 = false;
  private uinteger = 0;

  constructor(seed: number | bigint) {
    const w = seedSequenceWords(seed, 8); // generate_state(4, uint64) is 8 uint32 words, paired little-endian
    const u64: bigint[] = [];
    for (let i = 0; i < 8; i += 2) u64.push(BigInt(w[i]) | (BigInt(w[i + 1]) << 32n));
    const initstate = (u64[0] << 64n) | u64[1];
    const initseq = (u64[2] << 64n) | u64[3];
    // pcg64_set_seed -> pcg_setseq_128_srandom_r
    this.st = 0n;
    this.inc = ((initseq << 1n) | 1n) & M128;
    this.step();
    this.st = (this.st + initstate) & M128;
    this.step();
  }

  private step(): void {
    this.st = (this.st * PCG_MULT + this.inc) & M128;
  }

  /** pcg64_next64: step first, then XSL-RR on the new state. */
  nextUint64(): bigint {
    this.step();
    const hi = this.st >> 64n;
    const lo = this.st & M64;
    const x = hi ^ lo;
    const rot = Number(hi >> 58n);
    return ((x >> BigInt(rot)) | (x << BigInt((64 - rot) & 63))) & M64;
  }

  /** pcg64_next32: one 64-bit draw serves two 32-bit results, high half buffered. */
  nextUint32(): number {
    if (this.hasUint32) { this.hasUint32 = false; return this.uinteger; }
    const n = this.nextUint64();
    this.hasUint32 = true;
    this.uinteger = Number((n >> 32n) & M32);
    return Number(n & M32);
  }

  /** next_double: the top 53 bits, scaled. */
  nextDouble(): number {
    return Number(this.nextUint64() >> 11n) * (1.0 / 9007199254740992.0);
  }

  /** Generator.random() */
  random(): number { return this.nextDouble(); }

  /** Generator.random(n) */
  randomArray(n: number): number[] {
    const out = new Array<number>(n);
    for (let i = 0; i < n; i++) out[i] = this.nextDouble();
    return out;
  }

  getState(): Pcg64State {
    return { state: this.st, inc: this.inc, hasUint32: this.hasUint32, uinteger: this.uinteger };
  }

  /** Restores a state this class produced (or numpy wrote), for save and load. */
  setState(s: Pcg64State): void {
    this.st = s.state & M128;
    this.inc = s.inc & M128;
    this.hasUint32 = s.hasUint32;
    this.uinteger = s.uinteger >>> 0;
  }
}

/** distributions.c gen_mask: smallest mask of the form 2^k-1 that covers max. */
export function genMask(max: number | bigint): bigint {
  let m = BigInt(max);
  m |= m >> 1n; m |= m >> 2n; m |= m >> 4n; m |= m >> 8n; m |= m >> 16n; m |= m >> 32n;
  return m & M64;
}

/** distributions.c random_interval: masked rejection in [0, max], 32-bit draw when max fits in 32 bits. */
export function randomInterval(g: Pcg64, max: number): number {
  if (max === 0) return 0;
  const mask = genMask(max);
  if (max <= 0xffffffff) {
    const m = Number(mask);
    for (;;) { const v = (g.nextUint32() & m) >>> 0; if (v <= max) return v; }
  }
  const mm = mask;
  for (;;) { const v = g.nextUint64() & mm; if (v <= BigInt(max)) return Number(v); }
}

/** distributions.c buffered_bounded_lemire_uint32 */
function boundedLemireUint32(g: Pcg64, rng: number): number {
  const rngExcl = BigInt(rng) + 1n;
  let m = BigInt(g.nextUint32()) * rngExcl;
  let leftover = Number(m & M32);
  if (leftover < Number(rngExcl)) {
    const threshold = (0xffffffff - rng) % Number(rngExcl);
    while (leftover < threshold) {
      m = BigInt(g.nextUint32()) * rngExcl;
      leftover = Number(m & M32);
    }
  }
  return Number((m >> 32n) & M32);
}

/** distributions.c bounded_lemire_uint64 */
function boundedLemireUint64(g: Pcg64, rng: bigint): bigint {
  const rngExcl = rng + 1n;
  let m = g.nextUint64() * rngExcl;
  let leftover = m & M64;
  if (leftover < rngExcl) {
    const threshold = (M64 - rng) % rngExcl;
    while (leftover < threshold) {
      m = g.nextUint64() * rngExcl;
      leftover = m & M64;
    }
  }
  return m >> 64n;
}

/** distributions.c random_bounded_uint64: an integer in [off, off + rng], Lemire or masked rejection. */
export function randomBoundedUint64(g: Pcg64, off: number, rng: number, useMasked = false): number {
  if (rng === 0) return off;
  if (rng <= 0xffffffff) {
    if (rng === 0xffffffff) return off + g.nextUint32();
    if (useMasked) {
      const mask = Number(genMask(rng));
      for (;;) { const v = (g.nextUint32() & mask) >>> 0; if (v <= rng) return off + v; }
    }
    return off + boundedLemireUint32(g, rng);
  }
  if (rng === Number(M64)) return off + Number(g.nextUint64());
  if (useMasked) {
    const mask = genMask(rng);
    for (;;) { const v = g.nextUint64() & mask; if (v <= BigInt(rng)) return off + Number(v); }
  }
  return off + Number(boundedLemireUint64(g, BigInt(rng)));
}

/** distributions.c random_standard_normal: the 256-layer ziggurat, then the tail. */
export function standardNormal(g: Pcg64): number {
  for (;;) {
    let r = g.nextUint64();
    const idx = Number(r & 0xffn);
    r >>= 8n;
    const sign = Number(r & 1n);
    const rabs = Number((r >> 1n) & 0x000fffffffffffffn);
    let x = rabs * ZIGGURAT_WI[idx];
    if (sign) x = -x;
    if (rabs < ZIGGURAT_KI[idx]) return x;
    if (idx === 0) {
      for (;;) {
        // 1.0 - U, so log never sees zero (numpy GH 13361)
        const xx = -ZIGGURAT_NOR_INV_R * Math.log1p(-g.nextDouble());
        const yy = -Math.log1p(-g.nextDouble());
        if (yy + yy > xx * xx) return ((rabs >> 8) & 1) ? -(ZIGGURAT_NOR_R + xx) : ZIGGURAT_NOR_R + xx;
      }
    } else if (((ZIGGURAT_FI[idx - 1] - ZIGGURAT_FI[idx]) * g.nextDouble() + ZIGGURAT_FI[idx]) < Math.exp(-0.5 * x * x)) {
      return x;
    }
  }
}

/** Generator.normal(loc, scale): loc + scale * ziggurat deviate. */
export function normal(g: Pcg64, loc: number, scale: number): number {
  return loc + scale * standardNormal(g);
}

/** Generator.normal(loc, scale, n), drawn in order, one at a time, as numpy fills the array. */
export function normalArray(g: Pcg64, loc: number, scale: number, n: number): number[] {
  const out = new Array<number>(n);
  for (let i = 0; i < n; i++) out[i] = loc + scale * standardNormal(g);
  return out;
}

/** distributions.c random_loggam, used only by the poisson tail. */
const LOGGAM_A = [
  8.333333333333333e-02, -2.777777777777778e-03, 7.936507936507937e-04,
  -5.952380952380952e-04, 8.417508417508418e-04, -1.917526917526918e-03,
  6.410256410256410e-03, -2.955065359477124e-02, 1.796443723688307e-01,
  -1.39243221690590e+00,
];
const LOG_2PI_HALF = 0.5 * Math.log(2 * Math.PI);
function randomLoggam(x: number): number {
  if (x === 1.0 || x === 2.0) return 0.0;
  if (x <= 7.0) {
    const n = Math.trunc(7 - x);
    const x0 = x + n;
    const x2 = (1.0 / x0) * (1.0 / x0);
    let gl0 = LOGGAM_A[9];
    for (let k = 8; k >= 0; k--) gl0 = gl0 * x2 + LOGGAM_A[k];
    const gl = gl0 / x0 + LOG_2PI_HALF + (x0 - 0.5) * Math.log(x0) - x0;
    if (x <= 1.0) return gl - Math.log(x);
    return gl - Math.log(x) - Math.log(x - 1.0);
  }
  if (x <= 2.7182818284590452353602874713526625) return 0.0;
  const x2 = 1.0 / (x * x);
  let gl0 = LOGGAM_A[9];
  for (let k = 8; k >= 0; k--) gl0 = gl0 * x2 + LOGGAM_A[k];
  return gl0 / x + LOG_2PI_HALF + (x - 0.5) * Math.log(x) - x;
}

/** distributions.c random_poisson_mult: multiply uniforms down until they cross exp(-lam). */
function poissonMult(g: Pcg64, lam: number): number {
  const enlam = Math.exp(-lam);
  let X = 0;
  let prod = 1.0;
  for (;;) {
    prod *= g.nextDouble();
    if (prod > enlam) X += 1;
    else return X;
  }
}

/** distributions.c random_poisson_ptrs: Hoermann's transformed rejection (Insurance: Math. and Econ. 12, 39-45, 1993). */
function poissonPtrs(g: Pcg64, lam: number): number {
  const slam = Math.sqrt(lam);
  const loglam = Math.log(lam);
  const b = 0.931 + 2.53 * slam;
  const a = -0.059 + 0.02483 * b;
  const invalpha = 1.1239 + 1.1328 / (b - 3.4);
  const vr = 0.9277 - 3.6224 / (b - 2);
  for (;;) {
    const U = g.nextDouble() - 0.5;
    const V = g.nextDouble();
    const us = 0.5 - Math.abs(U);
    const k = Math.floor((2 * a / us + b) * U + lam + 0.43);
    if (us >= 0.07 && V <= vr) return k;
    if (k < 0 || (us < 0.013 && V > us)) continue;
    if ((Math.log(V) + Math.log(invalpha) - Math.log(a / (us * us) + b)) <= (-lam + k * loglam - randomLoggam(k + 1))) return k;
  }
}

/** distributions.c random_poisson: exact for lam below 10, Hoermann's method from 10 up. */
export function poisson(g: Pcg64, lam: number): number {
  if (lam >= 10) return poissonPtrs(g, lam);
  if (lam === 0) return 0;
  return poissonMult(g, lam);
}

/** Generator.poisson(lam, n): one draw per element, in order. */
export function poissonArray(g: Pcg64, lams: readonly number[]): number[] {
  const out = new Array<number>(lams.length);
  for (let i = 0; i < lams.length; i++) out[i] = poisson(g, lams[i]);
  return out;
}

/** Generator.integers(low, high): a bounded integer in [low, high). */
export function integers(g: Pcg64, low: number, high: number): number {
  return randomBoundedUint64(g, low, high - low - 1, false);
}

/** Generator.uniform(low, high). */
export function uniform(g: Pcg64, low: number, high: number): number {
  return low + (high - low) * g.nextDouble();
}

/** _generator.pyx _shuffle_int: the shuffle choice() uses. Note it uses random_bounded_uint64, not random_interval. */
export function shuffleInt(g: Pcg64, data: number[], n: number, first: number): void {
  for (let i = n - 1; i >= first; i--) {
    const j = randomBoundedUint64(g, 0, i, false);
    const t = data[i]; data[i] = data[j]; data[j] = t;
  }
}

/** Generator.shuffle: Fisher-Yates with random_interval (the public shuffle, unlike the internal one). */
export function shuffle(g: Pcg64, data: number[]): void {
  for (let i = data.length - 1; i >= 1; i--) {
    const j = randomInterval(g, i);
    const t = data[i]; data[i] = data[j]; data[j] = t;
  }
}

/** Generator.permutation(n) */
export function permutation(g: Pcg64, n: number): number[] {
  const idx = new Array<number>(n);
  for (let i = 0; i < n; i++) idx[i] = i;
  shuffle(g, idx);
  return idx;
}

/**
 * Generator.choice(pop, size, replace=False), returning indices. Two paths, as numpy has them:
 * a tail shuffle when the population is large and the sample is a big share of it, Floyd's algorithm otherwise.
 * The hash set is a Map here rather than numpy's uint64 array; the entries it holds are the same values in the
 * same slots, so the walk is the same.
 */
export function choiceNoReplace(g: Pcg64, popSize: number, size: number, doShuffle = true): number[] {
  if (popSize > 10000 && size > Math.floor(popSize / (doShuffle ? 50 : 20))) {
    const idx = new Array<number>(popSize);
    for (let i = 0; i < popSize; i++) idx[i] = i;
    shuffleInt(g, idx, popSize, Math.max(popSize - size, 1));
    return idx.slice(popSize - size);
  }
  const idx = new Array<number>(size).fill(0);
  const setSize = Math.trunc(1.2 * size);
  const mask = Number(genMask(setSize));
  const hashSet = new Map<number, number>();
  for (let j = popSize - size; j < popSize; j++) {
    const val = randomBoundedUint64(g, 0, j, false);
    let loc = val & mask;
    while (hashSet.has(loc) && hashSet.get(loc) !== val) loc = (loc + 1) & mask;
    if (!hashSet.has(loc)) {
      hashSet.set(loc, val);
      idx[j - popSize + size] = val;
    } else {
      let l2 = j & mask;
      while (hashSet.has(l2)) l2 = (l2 + 1) & mask;
      hashSet.set(l2, j);
      idx[j - popSize + size] = j;
    }
  }
  if (doShuffle) shuffleInt(g, idx, size, 1);
  return idx;
}

/** One generator per seed, the way the reference makes one per kingdom. */
export function makeGenerator(seed: number): Pcg64 {
  return new Pcg64(seed);
}
