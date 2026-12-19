// V3.1085 — embassies as a game home: game-panel, hero, 40px icons.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const e = readFileSync(new URL('../src/components/EmbassyOverlay.tsx', import.meta.url), 'utf8');
ok('embassy panel game-panel', /data-ui="embassy-panel"/.test(e) && /game-panel/.test(e));
ok('embassy hero header', /data-ui="embassy-hero"/.test(e) && /game-hero/.test(e));
ok('icon buttons 40px', (e.match(/w-10 h-10 rounded-full/g) ?? []).length >= 2);
ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1085, GAME_VERSION);
let sim: any = createFreshGameState(7);
const t = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31085 ok ${pass}/${pass}`);
process.exit(fail ? 1 : 0);
