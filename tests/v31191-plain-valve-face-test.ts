// V3.1191 — no valve jargon on the player face.
// Build menu, maintenance remedy and funding lines said
// «صمام قصر الشعب»; players just read «قصر الشعب».
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const read = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8');

for (const [name, path] of [
  ['build menu', '../src/game/buildMenu.ts'],
  ['building alerts', '../src/game/buildingAlerts.ts'],
  ['construction funding', '../src/game/construction.ts'],
] as const) {
  ok(`no valve word in ${name}`, !/صمام/.test(read(path)));
}
ok('plain palace funding kept', /قصر الشعب موّل/.test(read('../src/game/construction.ts')));

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1191, GAME_VERSION);
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31191 ok ${pass}/${pass}`);
if (fail) process.exit(1);
