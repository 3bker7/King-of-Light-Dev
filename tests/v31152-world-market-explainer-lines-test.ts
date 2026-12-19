// V3.1152 — world-market explainer reached 12 words on one line.
import { STRINGS } from '../src/game/strings';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const s = (STRINGS as any).worldMarketExplainer as string;
ok('each line under 12 words', s.split('\n').every((l) => l.split(/\s+/).filter(Boolean).length < 12), s);
ok('caps and fee still named', s.includes('7500') && s.includes('240') && s.includes('5%'), s);
ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1152, GAME_VERSION);
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31152 ok ${pass}/${pass}`);
if (fail) process.exit(1);
