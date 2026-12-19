// V3.1203 — no invalid/unknown jargon or raw keys in storage refusals.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const read = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8');
const all = read('../src/game/capacityLedger.ts') + read('../src/game/storageDistribution.ts') + read('../src/game/materialChains.ts');
const face = all.split('\n').filter(l => /[؀-ۿ]/.test(l) && /['`]/.test(l)).join('\n');

ok('no invalid jargon', !/غير صالح/.test(face));
ok('no unknown jargon', !/مجهول/.test(face));
ok('no raw good key', !/[؀-ۿ][^'\n]*\$\{(String\(args[^}]*good|good)\}/.test(face));
ok('no raw qty string', !/[؀-ۿ][^'\n]*\$\{String\(args[^}]*qty\)\}/.test(face));
ok('plain good kept', /سلعة مش معروفة عندنا/.test(all));
ok('plain qty kept', /كمية مش مظبوطة/.test(all));

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1203, GAME_VERSION);
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31203 ok ${pass}/${pass}`);
if (fail) process.exit(1);
