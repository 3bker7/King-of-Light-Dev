/**
 * Probabilities audit (فريق الاحتمالات, 2026-12-05) — visual-layer ownership gate.
 *
 * The audit found 35 draws in the visual layer (peopleAgents.ts timers
 * and the child play-spot roll; WorldEngine.ts particles and animal
 * wander) running on bare Math.random with NO declared law and no
 * owner — the only unowned randoms in the game. Every other stochastic
 * mechanism in the game either takes an `rng` parameter under the
 * rng.ts contract or is declared deterministic.
 *
 * This test is the failing-first measurement for the fix:
 *  1. OWNERSHIP: neither visual file may contain a bare `Math.random`
 *     — all visual draws must flow through src/world3d/visualRng.ts.
 *  2. DECLARED LAW: the child play-spot probability must exist as the
 *     named constant CHILD_GARDEN_PLAY_CHANCE = 0.55 in visualRng.ts.
 *  3. DISTRIBUTION: the owned stream (mulberry32 via createVisualRng)
 *     must measure uniform on [0, 1) — chi-square, 50 bins, n=100,000.
 */
import { readFileSync } from 'node:fs';

let pass = 0;
let fail = 0;
const failures: string[] = [];
function check(name: string, cond: boolean, detail = '') {
  if (cond) {
    pass++;
    console.log(`PASS  ${name}`);
  } else {
    fail++;
    failures.push(name);
    console.log(`FAIL  ${name} ${detail}`);
  }
}

// 1. Ownership scan (no import of the new module needed — fails on the old tree).
for (const rel of ['src/world3d/peopleAgents.ts', 'src/world3d/WorldEngine.ts']) {
  const text = readFileSync(new URL(`../repo/${rel}`, import.meta.url), 'utf8');
  const hits = (text.match(/Math\.random/g) ?? []).length;
  check(`ownership: ${rel} has no bare Math.random`, hits === 0, `found ${hits}`);
}

// 2 + 3. Declared law + distribution of the owned stream.
let mod: typeof import('../repo/src/world3d/visualRng') | null = null;
try {
  mod = await import('../repo/src/world3d/visualRng');
} catch {
  mod = null;
}
check('visualRng module exists', mod !== null);
if (mod) {
  check(
    'declared law: CHILD_GARDEN_PLAY_CHANCE === 0.55',
    mod.CHILD_GARDEN_PLAY_CHANCE === 0.55,
    `got ${mod.CHILD_GARDEN_PLAY_CHANCE}`
  );
  const rng = mod.createVisualRng(12345);
  const BINS = 50;
  const bins = new Array(BINS).fill(0);
  const N = 100000;
  for (let i = 0; i < N; i++) {
    const v = rng();
    bins[Math.min(BINS - 1, Math.floor(v * BINS))]++;
  }
  let chi2 = 0;
  const e = N / BINS;
  for (const o of bins) chi2 += (o - e) ** 2 / e;
  // df=49; chi2 must stay below the 0.1% critical value (~85.4).
  check('owned stream measures uniform [0,1)', chi2 < 85.4, `chi2=${chi2.toFixed(1)}`);
  // Determinism of the owned stream: same seed, same sequence.
  const a = mod.createVisualRng(777);
  const b = mod.createVisualRng(777);
  let same = true;
  for (let i = 0; i < 1000; i++) if (a() !== b()) same = false;
  check('owned stream is seed-deterministic', same);
}

console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) {
  console.log(`FAILURES: ${failures.join(' | ')}`);
  process.exit(1);
}
