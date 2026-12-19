// V3.1190 — no proof jargon on the player face.
// Satisfaction details and bourse/material lines said «إثبات/مثبت»;
// players get plain meaning instead, each line under 12 words.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const read = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8');

const hud = read('../src/game/hudDetails.ts');
const bourse = read('../src/game/bourseView.ts');
const mat = read('../src/game/materialRequirements.ts');
ok('no proof word in satisfaction details', !/إثبات/.test(hud));
ok('plain meaning kept', /مش معناه إن كل أسرة راضية/.test(hud));
ok('no proven word in bourse lines', !/مثبت/.test(bourse));
ok('no proven word in material lines', !/مثبت/.test(mat));

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1190, GAME_VERSION);
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31190 ok ${pass}/${pass}`);
if (fail) process.exit(1);
