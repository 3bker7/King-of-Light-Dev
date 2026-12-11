// V3.59 — owner: still freezes, slow at the start after V3.58.
// Cause: first terrain+horizon build (46,946 vertices) was exempted
// synchronous, and each neighbour kingdom (3 passes x 12,769
// vertices) built in ONE secondary slice. Both chunk now.
import { readFileSync } from 'node:fs';
let pass = 0, fail = 0;
const check = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'}  ${n} ${c ? '' : d}`); };
const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const eng = read('src/world3d/WorldEngine.ts');
check('no synchronous first terrain build', !eng.includes('terrainBuiltOnce') && !eng.includes('first build: complete now'));
check('terrain rebuild always chunk-scheduled', eng.includes("enqueue('terrain:rebuild'"));
check('neighbour build is a chunked generator', eng.includes('buildNeighbourKingdomGen') && eng.includes('neighbourBuildGen'));
check('neighbour slices use runChunkSlice budget', /runChunkSlice\(this\.neighbourBuildGen\)|runChunkSlice\(gen\)/.test(eng));
check('neighbour vertex passes yield', (eng.match(/posAttr\.count; i\+\+\) \{[^}]*yield|i % 1024 === 1023\) yield/g) ?? []).length >= 5);
check('PMREM environment deferred off constructor path', eng.includes("enqueue('env:pmrem'"));
check('version is V3.59 or later', /V3\.(59|[6-9][0-9])/.test(read('src/game/updateGuard.ts')));
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
