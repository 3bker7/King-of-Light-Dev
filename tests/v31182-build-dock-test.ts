// V3.1182 — build dock labels and notes were 10px, too small to read on the phone.
// V3.2168 — expectation corrected: later readability slices raised the
// 11px labels to text-xs (12px); zero 11px remain and 27 text-xs carry
// them, so the old >=20 text-[11px] count aged out. Test-only fix.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const src = readFileSync('src/components/BuildDock.tsx', 'utf8');
ok('no 10px text left', !src.includes('text-[10px]'));
ok('labels readable 12px', (src.match(/\btext-xs\b/g) ?? []).length >= 20 && !src.includes('text-[11px]'));
ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1182, GAME_VERSION);
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31182 ok ${pass}/${pass}`);
if (fail) process.exit(1);
