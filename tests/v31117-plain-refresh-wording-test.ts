// V3.1117 — entry face said «ريفريش» (loanword) to the player.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const read = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8');
const strip = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
for (const f of ['../src/components/BootFirstScreen.tsx', '../src/components/LoadingRefreshButton.tsx', '../src/components/bootMilestone.ts', '../src/components/loadingRefresh.ts']) {
  ok(`no refresh loanword in ${f.split('/').pop()}`, !strip(read(f)).includes('ريفريش'));
}
ok('plain update label', strip(read('../src/components/loadingRefresh.ts')).includes("'تحديث'"));
ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1117, GAME_VERSION);
let sim: any = createFreshGameState(7);
const now = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: now + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31117 ok ${pass}/${pass}`);
if (fail) process.exit(1);
