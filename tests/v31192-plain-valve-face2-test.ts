// V3.1192 — remaining valve jargon off the player face.
// Land card, inspector, istisna toast and mizan advice still
// said «صمام»; players just read «قصر الشعب».
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const read = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8');

for (const [name, path] of [
  ['inspector', '../src/components/Inspector.tsx'],
  ['land view', '../src/game/landView.ts'],
  ['mizan advice', '../src/game/mizanDetectors.ts'],
] as const) {
  ok(`no valve word in ${name}`, !/صمام/.test(read(path)));
}
ok('no valve word in istisna toast', !/الخزينة والصمام/.test(read('../src/game/gameState.ts')));
ok('plain palace kept on land card', /قصر الشعب بيكمل/.test(read('../src/game/landView.ts')));

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1192, GAME_VERSION);
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31192 ok ${pass}/${pass}`);
if (fail) process.exit(1);
