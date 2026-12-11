// V3.58 — owner: screen freezes seconds several times. Measured:
// own terrain+horizon rebuild = 21,025+25,921 vertices, each with
// height+landform+sea fields (~550ms on fast desktop CPU, seconds
// on Redmi) in ONE synchronous call; neighbour rebuild built every
// neighbour (12,769-vertex patch each) in one call too. Fix: chunk
// both across frames with a time budget, same final quality.
import { readFileSync } from 'node:fs';
let pass = 0, fail = 0;
const check = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'}  ${n} ${c ? '' : d}`); };
const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

const { runChunkSlice } = await import('../src/game/frameChunk.ts').catch(() => ({} as any));
check('chunk slice runner exists', typeof runChunkSlice === 'function');
if (runChunkSlice) {
  // Fake clock: each work unit costs 1ms; budget 6ms per slice.
  let now = 0, units = 0;
  function* work() { for (let i = 0; i < 100; i++) { units++; now += 1; if (i % 8 === 7) yield; } }
  const gen = work();
  let slices = 0, maxSlice = 0, done = false;
  while (!done && slices < 100) {
    const t0 = now;
    done = runChunkSlice(gen, 6, () => now);
    maxSlice = Math.max(maxSlice, now - t0);
    slices++;
  }
  check('all work eventually done, nothing dropped', done && units === 100, `units=${units}`);
  check('no slice blocks beyond budget+one chunk', maxSlice <= 14, `maxSlice=${maxSlice}ms slices=${slices}`);
  check('work actually spread across slices', slices > 5, `slices=${slices}`);
}
const eng = read('src/world3d/WorldEngine.ts');
check('terrain rebuild is a chunked generator', /function\*|Generator</.test(eng) && eng.includes('terrainRebuildGen'));
check('terrain slices scheduled via secondary work', eng.includes("enqueue('terrain:rebuild'"));
check('first terrain build stays synchronous (entry gate)', eng.includes('terrainBuiltOnce'));
check('neighbour rebuild one kingdom per slice', eng.includes('neighbourBuildQueue'));
check('wilderness sync deferred off the sync path', eng.includes("enqueue('terrain:wilderness'"));
check('version is V3.58 or later', /V3\.(5[8-9]|[6-9][0-9])/.test(read('src/game/updateGuard.ts')));
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
