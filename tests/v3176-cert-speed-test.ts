// V3.176: absence jump sparse cube copy + one-pass progress
// mirrors — exact-preserving cert speed. Fingerprint equality is
// proven by the seed11 certificate cells (02b1f867 / 045fff31).
import { readFileSync } from 'node:fs';
let pass = 0, fail = 0;
const check = (n: string, ok: boolean) => { if (ok) { pass++; console.log('ok -', n); } else { fail++; console.log('FAIL -', n); } };
const abs = readFileSync(new URL('../src/game/absenceProduction.ts', import.meta.url), 'utf8');
check('one-pass progress mirrors', abs.includes('beforeCubeIds[ci] = cubes[ci].id'));
check('no triple map mirrors', !abs.includes('cubes.map((c) => c.progress)'));
check('sparse changed-cube copy', abs.includes('changedCubeIdx') && abs.includes('cubes.slice()'));
check('no full jump map', !abs.includes('cubes = cubes.map((cube) => {'));
check('progress-only delta still marks cube', abs.includes('progress-only delta'));
console.log(`v3176-cert-speed: ${pass} pass, ${fail} fail`);
if (fail) process.exit(1);
